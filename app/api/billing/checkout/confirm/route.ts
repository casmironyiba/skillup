// app/api/billing/checkout/confirm/route.ts
// Called when Stripe sends the student back to the site. It checks the payment with Stripe directly,
// so the page is right even if the webhook is a few seconds late (or not set up yet in development).
import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Transaction from '@/models/Transaction'
import { getSessionUserId } from '@/lib/auth/session'
import { stripe } from '@/lib/stripe'
import { finalizeCheckoutSession } from '@/lib/stripe-payment'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    await connectDB()
    const me = await getSessionUserId()
    if (!me) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

    const sessionId = req.nextUrl.searchParams.get('session_id')
    if (!sessionId || !sessionId.startsWith('cs_')) return NextResponse.json({ message: 'Invalid session' }, { status: 400 })

    const session = await stripe.checkout.sessions.retrieve(sessionId)
    const txId = session.client_reference_id
    if (!txId || !mongoose.isValidObjectId(txId)) return NextResponse.json({ message: 'Unknown payment' }, { status: 404 })

    // Only the buyer can confirm their own payment
    const tx = await Transaction.findById(txId).select('userId courseId courseName amount currency').lean<any>()
    if (!tx || String(tx.userId) !== String(me)) return NextResponse.json({ message: 'Unknown payment' }, { status: 404 })

    const result = await finalizeCheckoutSession(session)
    return NextResponse.json({
      paid: result === 'paid' || result === 'already',
      result,
      amount: tx.amount,
      currency: String(tx.currency || 'usd').toUpperCase(),
      courseId: tx.courseId,
      courseTitle: tx.courseName,
    })
  } catch (err) {
    console.error('[billing/checkout/confirm GET]', err)
    return NextResponse.json({ message: 'Could not confirm the payment' }, { status: 500 })
  }
}

