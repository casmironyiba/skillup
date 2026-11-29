// app/api/billing/checkout/route.ts
// Starts a Stripe Checkout for one course. Used by the "Buy" button and by "Pay again" on the billing page.
// The price always comes from the database, never from the browser.
import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import Transaction from '@/models/Transaction'
import User from '@/models/User'
import { getSessionUserId } from '@/lib/auth/session'
import { stripe, toMinorUnits } from '@/lib/stripe'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Where Stripe sends the student afterwards. These are your course success and cancelled pages.
const successPath = (courseId: string) => `/courses/${courseId}/success`
const cancelPath = (courseId: string) => `/courses/${courseId}/cancelled`
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(req: NextRequest) {
  try {
    await connectDB()
    const me = await getSessionUserId()
    if (!me) return NextResponse.json({ message: 'Please sign in to continue' }, { status: 401 })

    const { courseId } = await req.json().catch(() => ({}))
    if (!mongoose.isValidObjectId(courseId)) return NextResponse.json({ message: 'Invalid course' }, { status: 400 })

    const course = await Course.findOne({ _id: courseId, status: 'Published' }).select('title image price currency instructorId').lean<any>()
    if (!course) return NextResponse.json({ message: 'This course isn’t available' }, { status: 404 })
    if (String(course.instructorId) === String(me)) return NextResponse.json({ message: 'You can’t buy your own course' }, { status: 400 })

    const price = Number(course.price) || 0
    if (price <= 0) return NextResponse.json({ message: 'This course is free. Enroll instead of paying.' }, { status: 400 })

    const owned = await Transaction.exists({ userId: me, courseId, type: 'purchase', status: 'success' })
    if (owned) return NextResponse.json({ message: 'You already own this course' }, { status: 409 })

    const [buyer, instructor] = await Promise.all([
      User.findById(me).select('email').lean<any>(),
      User.findById(course.instructorId).select('name username').lean<any>(),
    ])
    const currency = String(course.currency || process.env.STRIPE_CURRENCY || 'USD').toUpperCase()

    // One open attempt per course: reuse the unfinished transaction and close its old session,
    // so a student can never pay twice for the same course by clicking around.
    let tx = await Transaction.findOne({ userId: me, courseId, type: 'purchase', status: { $in: ['pending', 'failed'] } }).sort({ createdAt: -1 })
    if (tx?.checkoutSessionId?.startsWith('cs_')) {
      try {
        await stripe.checkout.sessions.expire(tx.checkoutSessionId)
      } catch {
        // already expired, completed or unknown: fine
      }
    }
    if (!tx) tx = new Transaction({ userId: me, userType: 'student', type: 'purchase', courseId, paymentProvider: 'stripe' })
    tx.set({
      status: 'pending',
      amount: price,
      currency,
      courseName: course.title,
      instructor: instructor?.name || instructor?.username,
      description: `Course: ${course.title}`,
      gateway: 'stripe',
      paymentProvider: 'stripe',
    })
    await tx.save()

    const base = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      client_reference_id: String(tx._id),
      ...(buyer?.email && EMAIL_RE.test(buyer.email) ? { customer_email: buyer.email } : {}),
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: currency.toLowerCase(),
            unit_amount: toMinorUnits(price, currency),
            product_data: {
              name: course.title,
              ...(typeof course.image === 'string' && course.image.startsWith('https://') ? { images: [course.image] } : {}),
            },
          },
        },
      ],
      metadata: { transactionId: String(tx._id), userId: String(me), courseId: String(courseId) },
      payment_intent_data: {
        metadata: { transactionId: String(tx._id), userId: String(me), courseId: String(courseId) },
        ...(buyer?.email && EMAIL_RE.test(buyer.email) ? { receipt_email: buyer.email } : {}),
      },
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60, // Stripe's minimum is 30 minutes
      success_url: `${base}${successPath(String(courseId))}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}${cancelPath(String(courseId))}`,
    })

    tx.checkoutSessionId = session.id
    await tx.save()

    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('[billing/checkout POST]', err)
    return NextResponse.json({ message: 'We couldn’t start the payment. Try again.' }, { status: 500 })
  }
}

