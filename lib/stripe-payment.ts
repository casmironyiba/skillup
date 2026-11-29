// lib/stripe-payments.ts
// Payment logic that builds on your existing client in lib/stripe.ts (the one with the pinned apiVersion).
import type Stripe from 'stripe'
import mongoose from 'mongoose'
import Transaction from '@/models/Transaction'
import Course from '@/models/Course'
import { stripe, toMinorUnits } from '@/lib/stripe'

/* -------------------------------------------------------------------------- */
/*  Access hooks: plug your enrollment logic in here                          */
/* -------------------------------------------------------------------------- */

async function grantAccess(tx: any) {
  if (!tx.courseId) return
  await Course.updateOne({ _id: tx.courseId }, { $inc: { enrolledCount: 1 } })
  // TODO: if you keep an enrollment record, create it here, for example:
  // await Enrollment.updateOne({ userId: tx.userId, courseId: tx.courseId }, { $setOnInsert: { status: 'active' } }, { upsert: true })
}

async function revokeAccess(tx: any) {
  if (!tx.courseId) return
  await Course.updateOne({ _id: tx.courseId, enrolledCount: { $gt: 0 } }, { $inc: { enrolledCount: -1 } })
  // TODO: and remove or deactivate the enrollment record here.
}

/* -------------------------------------------------------------------------- */
/*  Reconciling Stripe events with our Transaction records                    */
/* -------------------------------------------------------------------------- */

type Result = 'paid' | 'already' | 'unpaid' | 'mismatch' | 'ignored'

/**
 * Marks a purchase as paid. Safe to call many times (webhook retries, the return-page check):
 * only the first call that flips the status grants access.
 */
export async function finalizeCheckoutSession(session: Stripe.Checkout.Session): Promise<Result> {
  const txId = session.client_reference_id || session.metadata?.transactionId
  if (!txId || !mongoose.isValidObjectId(txId)) return 'ignored'

  // Cards are 'paid' straight away. Delayed methods stay 'unpaid' until Stripe sends async_payment_succeeded.
  if (session.payment_status !== 'paid') return 'unpaid'

  const tx = await Transaction.findById(txId).lean<any>()
  if (!tx) return 'ignored'

  // Never trust the redirect alone: the amount Stripe charged must match what we asked for.
  const expected = toMinorUnits(tx.amount, tx.currency)
  if (session.amount_total !== expected || String(session.currency).toUpperCase() !== String(tx.currency).toUpperCase()) {
    console.error('[stripe] amount mismatch, not granting access', { txId, expected, got: session.amount_total, currency: session.currency })
    return 'mismatch'
  }

  // Stripe hosts a receipt page for every successful charge. We keep its link so students can open it.
  const piId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id
  let receiptUrl: string | undefined
  let method: string | undefined
  if (piId) {
    try {
      const pi = await stripe.paymentIntents.retrieve(piId, { expand: ['latest_charge'] })
      const charge = pi.latest_charge as Stripe.Charge | null
      receiptUrl = charge?.receipt_url ?? undefined
      method = charge?.payment_method_details?.type
    } catch (e) {
      console.error('[stripe] could not load the charge for the receipt link', e)
    }
  }

  const before = await Transaction.findOneAndUpdate(
    { _id: txId, status: { $nin: ['success', 'refunded'] } },
    { $set: { status: 'success', gateway: 'stripe', ...(piId ? { paymentIntentId: piId } : {}), ...(receiptUrl ? { invoiceUrl: receiptUrl } : {}), ...(method ? { paymentMethod: method } : {}) } },
    { new: false }
  )
  if (!before) return 'already'

  await grantAccess(tx)
  return 'paid'
}

/** The customer abandoned checkout or a delayed payment failed. Only counts if this is still the transaction's current session. */
export async function failCheckoutSession(session: Stripe.Checkout.Session) {
  const txId = session.client_reference_id || session.metadata?.transactionId
  if (!txId || !mongoose.isValidObjectId(txId)) return
  await Transaction.updateOne({ _id: txId, status: 'pending', checkoutSessionId: session.id }, { $set: { status: 'failed' } })
}

/** A full refund. Partial refunds leave the purchase in place. */
export async function handleRefund(charge: Stripe.Charge) {
  if (!charge.refunded) return
  const piId = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id
  if (!piId) return
  const tx = await Transaction.findOneAndUpdate({ paymentIntentId: piId, status: 'success' }, { $set: { status: 'refunded' } }, { new: true }).lean<any>()
  if (tx) await revokeAccess(tx)
}
