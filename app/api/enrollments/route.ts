import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import connectDB from "@/lib/connectDB";
import Course from "@/models/Course";
import Transaction from "@/models/Transaction";
import { getSessionUser } from "@/lib/auth";
import { stripe } from "@/lib/stripe";

// POST /api/enrollments  { courseId, paymentIntentId }
// Verifies the payment with Stripe on the server, then enrolls the signed-in user.
export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ error: "Please sign in to continue" }, { status: 401 });
    }

    const { courseId, paymentIntentId } = await req.json();
    if (!isValidObjectId(courseId) || typeof paymentIntentId !== "string") {
      return NextResponse.json({ error: "Invalid input data" }, { status: 400 });
    }

    await connectDB();

    const course: any = await Course.findById(courseId).select("-chapters").lean();
    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    // Never trust the browser: confirm the payment ourselves.
    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (intent.status !== "succeeded") {
      return NextResponse.json({ error: "Payment has not completed" }, { status: 402 });
    }
    // Assumes course.price is in major units (dollars). Remove * 100 if you store cents.
    if (intent.amount !== Math.round(course.price * 100)) {
      return NextResponse.json({ error: "Payment amount does not match the course price" }, { status: 400 });
    }
    // /api/payments/intent stamps these on every PaymentIntent it creates.
    if (intent.metadata?.courseId !== String(courseId)) {
      return NextResponse.json({ error: "Payment belongs to a different course" }, { status: 400 });
    }
    if (intent.metadata?.userId !== user.id) {
      return NextResponse.json({ error: "Payment belongs to a different user" }, { status: 403 });
    }

    // Enroll once. The $ne filter makes repeated calls harmless.
    await Course.updateOne(
      { _id: courseId, "enrolledStudents.userId": { $ne: user.id } },
      {
        $push: {
          enrolledStudents: {
            userId: user.id,
            courseId: String(courseId),
            studentEmail: user.email,
            studentName: user.name,
            enrolledAt: new Date().toISOString(),
            progress: 0,
            completedLessons: 0,
            lastAccessedAt: "",
            status: "active",
          },
        },
        $inc: { enrollmentCount: 1 },
      }
    );

    // One transaction per PaymentIntent, even if the client retries.
    await Transaction.updateOne(
      { paymentIntentId: intent.id },
      {
        $setOnInsert: {
          paymentIntentId: intent.id,
          userId: user.id,
          userType: "student",
          type: "purchase",
          status: "success",
          amount: course.price,
          currency: intent.currency,
          courseId: String(courseId),
          courseName: course.title,
          instructor: String(course.instructorId ?? ""),
          paymentMethod: intent.payment_method_types?.[0],
          paymentProvider: "stripe",
          gateway: "stripe",
          description: `Purchase of ${course.title}`,
        },
      },
      { upsert: true }
    );

    return NextResponse.json({ message: "Enrolled successfully" }, { status: 201 });
  } catch (error) {
    console.error("Error enrolling student:", error);
    return NextResponse.json({ error: "Failed to enroll" }, { status: 500 });
  }
}

