import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import connectDB from "@/lib/connectDB";
import Course from "@/models/Course";
import { getSessionUser } from "@/lib/auth";
import { stripe } from "@/lib/stripe";

// POST /api/payments/intent  { courseId }  ->  { clientSecret }
// The price comes from the database, never from the browser.
export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ error: "Please sign in to continue" }, { status: 401 });
    }

    const { courseId } = await req.json().catch(() => ({}));
    if (!isValidObjectId(courseId)) {
      return NextResponse.json({ error: "Invalid course id" }, { status: 400 });
    }

    await connectDB();

    const course: any = await Course.findById(courseId).select("-chapters").lean();
    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    if (course.enrolledStudents?.some((s: any) => s.userId === user.id)) {
      return NextResponse.json({ error: "You’re already enrolled in this course" }, { status: 409 });
    }

    // course.price is in dollars; Stripe wants cents. Stripe's minimum charge is 50 cents.
    // Free courses need their own enroll path, not a payment.
    const amount = Math.round(Number(course.price) * 100);
    if (!Number.isFinite(amount) || amount < 50) {
      return NextResponse.json({ error: "This course can’t be paid for online" }, { status: 400 });
    }

    const intent = await stripe.paymentIntents.create({
      amount,
      currency: "usd",
      automatic_payment_methods: { enabled: true, allow_redirects: "never" },
      // /api/enrollments checks these before it enrolls anyone.
      metadata: { courseId: String(courseId), userId: user.id },
    });

    return NextResponse.json({ clientSecret: intent.client_secret });
  } catch (error) {
    console.error("Error creating payment intent:", error);
    return NextResponse.json(
      {
        error: "Failed to start payment",
        // Only outside production, so internals never reach real users.
        ...(process.env.NODE_ENV !== "production" && {
          detail: error instanceof Error ? error.message : String(error),
        }),
      },
      { status: 500 }
    );
  }
}

