"use client";

import { createTransactionMutation } from "@/actions/stripe-actions";
import enrollStudentInCourse from "@/actions/courses/enrollStudentInCourse";
import CoursePreview from "@/components/CoursePreview";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import useCurrentCourse from "@/hooks/courses/useCurrentCourse";
import { useEnrolledCourseStudents } from "@/hooks/courses/useEnrolledCourseStudents";
import { useCheckoutNavigation } from "@/hooks/useCheckoutNavigation";
import { auth } from "@/lib/firebase-services/firebaseConfig";
import {
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { signOut } from "firebase/auth";
import { Loader2, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { toast } from "sonner";
import StripeProvider from "./StripeProvider";

const getBaseUrl = () => {
  if (typeof window !== "undefined") return window.location.origin;
  if (process.env.NEXT_PUBLIC_VERCEL_URL) {
    return `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`;
  }
  if (process.env.NEXT_PUBLIC_LOCAL_URL) {
    const url = process.env.NEXT_PUBLIC_LOCAL_URL;
    return url.startsWith("http") ? url : `http://${url}`;
  }
  return "http://localhost:3000";
};

const PaymentPageContent = () => {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const { navigateToStep } = useCheckoutNavigation();
  const { course, courseId } = useCurrentCourse();
  const { user, userData: studentData } = useAuth();
  const { students } = useEnrolledCourseStudents(course?.id);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!stripe || !elements) {
      toast.error("Payment isn’t ready yet. Wait a moment and try again.");
      return;
    }

    if (!courseId) {
      toast.error("Course ID is missing");
      return;
    }

    // Prevent duplicate payments
    const isAlreadyEnrolled = students.some(
      (student) => student.userId === user?.uid
    );
    if (isAlreadyEnrolled) {
      toast.error("You’re already enrolled in this course");
      router.push("/student/courses");
      return;
    }

    const returnUrl = `${getBaseUrl()}/checkout?step=3&id=${courseId}`;
    setIsSubmitting(true);

    try {
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: { return_url: returnUrl },
        redirect: "if_required",
      });

      if (result.error) {
        toast.error(result.error.message || "Payment failed");
        return;
      }

      if (result.paymentIntent?.status === "succeeded") {
        try {
          if (!user?.uid) throw new Error("User ID is missing");
          if (!course?.price || course.price <= 0) {
            throw new Error("Invalid course price");
          }
          if (!studentData) throw new Error("Student data is missing");

          await enrollStudentInCourse(courseId, {
            userId: user.uid,
            courseId: course.id as string,
            studentEmail:
              (user.email as string) || (studentData.email as string),
            studentName:
              (studentData.displayName as string) ||
              (studentData.name as string),
            enrolledAt: new Date().toISOString(),
            progress: 0,
            completedLessons: 0,
            lastAccessedAt: "",
            status: "active",
          });

          await createTransactionMutation({
            transactionId: result.paymentIntent.id,
            userId: user.uid,
            courseId,
            paymentProvider: "stripe",
            amount: course.price,
          });

          toast.success("Payment successful. You’re now enrolled.");
          navigateToStep(3);
        } catch (error) {
          console.error("Post-payment processing error:", error);
          const message =
            error instanceof Error
              ? error.message
              : "Post-payment processing failed";
          toast.error(
            `Payment succeeded but ${message}. Contact support with transaction ID: ${result.paymentIntent.id}`
          );
          // Payment went through, so never send them back to pay again
          navigateToStep(3);
        }
      }
    } catch (error) {
      console.error("Payment error:", error);
      toast.error("Payment processing failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOutAndNavigate = async () => {
    try {
      await signOut(auth);
      navigateToStep(1);
    } catch (error) {
      console.error("Sign out error:", error);
      toast.error("Couldn’t sign out. Try again.");
    }
  };

  if (!course) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center px-4 text-sm text-muted-foreground">
        This course isn’t available.
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid gap-8 lg:grid-cols-5 lg:gap-12">
        <aside className="lg:order-2 lg:col-span-2">
          <div className="rounded-xl border bg-card p-4 sm:p-5 lg:sticky lg:top-8">
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">
              Your order
            </h2>
            <CoursePreview course={course} />
          </div>
        </aside>

        <section className="lg:order-1 lg:col-span-3">
          <form
            id="payment-form"
            onSubmit={handleSubmit}
            className="rounded-xl border bg-card p-6 sm:p-8"
          >
            <h1 className="text-xl font-semibold tracking-tight">Payment</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Enter your card details to complete your purchase.
            </p>

            <div className="mt-6">
              <PaymentElement />
            </div>

            <Button
              type="submit"
              className="mt-8 h-11 w-full"
              disabled={!stripe || !elements || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing payment
                </>
              ) : (
                "Pay now"
              )}
            </Button>

            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Payments are processed securely by Stripe.
            </p>
          </form>

          <div className="mt-4 text-center">
            <Button
              type="button"
              variant="link"
              className="text-muted-foreground"
              onClick={handleSignOutAndNavigate}
              disabled={isSubmitting}
            >
              Not you? Switch account
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
};

const PaymentPage = () => (
  <StripeProvider>
    <PaymentPageContent />
  </StripeProvider>
);

export default PaymentPage;
