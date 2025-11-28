"use client";

import React from "react";
import StripeProvider from "./StripeProvider";
import { PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { useCheckoutNavigation } from "@/hooks/useCheckoutNavigation";
import useCurrentCourse from "@/hooks/courses/useCurrentCourse";
import CoursePreview from "@/components/CoursePreview";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { createTransactionMutation } from "@/actions/stripe-actions";
import { useAuth } from "@/context/AuthContext";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase-services/firebaseConfig";
import enrollStudentInCourse from "@/actions/courses/enrollStudentInCourse";
import { useEnrolledCourseStudents } from "@/hooks/courses/useEnrolledCourseStudents";
import {useRouter} from 'next/navigation'

const PaymentPageContent = () => {
  const stripe = useStripe();
  const elements = useElements();
  const { navigateToStep } = useCheckoutNavigation();
  const { course, courseId } = useCurrentCourse();
  const { user, userData: studentData } = useAuth();
  const { students } = useEnrolledCourseStudents(course?.id)

  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      toast.error("Stripe service is not available");
      return;
    }

    if (!courseId) {
      toast.error("Course ID is missing");
      return;
    }

    // Check if user is already enrolled to prevent duplicate payments
    const isAlreadyEnrolled = students.some(student => student.userId === user?.uid);
    if (isAlreadyEnrolled) {
      router.push('/student/courses')
      toast.error("You are already enrolled in this course");
      // navigateToStep(3); // Navigate to success page
      return;
    }

    const getBaseUrl = () => {
      if (typeof window !== 'undefined') {
        return window.location.origin;
      }

      if (process.env.NEXT_PUBLIC_VERCEL_URL) {
        return `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`;
      }

      if (process.env.NEXT_PUBLIC_LOCAL_URL) {
        const localUrl = process.env.NEXT_PUBLIC_LOCAL_URL.startsWith('http')
          ? process.env.NEXT_PUBLIC_LOCAL_URL
          : `http://${process.env.NEXT_PUBLIC_LOCAL_URL}`;
        return localUrl;
      }

      return 'http://localhost:3000';
    };

    const baseUrl = getBaseUrl();
    const returnUrl = `${baseUrl}/checkout?step=3&id=${courseId}`;

    console.log('Base URL:', baseUrl);
    console.log('Return URL:', returnUrl);

    try {
      // Confirm payment with Stripe
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: returnUrl,
        },
        redirect: "if_required",
      });

      if (result.error) {
        toast.error(result.error.message || "Payment failed");
        return;
      }

      if (result.paymentIntent?.status === "succeeded") {
        try {
          // Validate required data before processing
          if (!user?.uid) {
            throw new Error("User ID is missing");
          }
          if (!courseId) {
            throw new Error("Course ID is missing");
          }
          if (!course?.price || course.price <= 0) {
            throw new Error("Invalid course price");
          }
          if (!studentData) {
            throw new Error("Student data is missing");
          }

          // Step 1: Enroll student in course
          console.log("Enrolling student in course...");
          await enrollStudentInCourse(courseId, {
            userId: user.uid,
            courseId: course.id as string,
            studentEmail: user.email as string || studentData.email as string,
            studentName: studentData.displayName as string || studentData.name as string,
            enrolledAt: new Date().toISOString(),
            progress: 0,
            completedLessons: 0,
            lastAccessedAt: '',
            status: 'active'
            // Add any other required fields for enrollment
          });

          // Step 2: Create transaction record
          const transactionData = {
            transactionId: result.paymentIntent.id,
            userId: user.uid,
            courseId: courseId,
            paymentProvider: "stripe",
            amount: course.price,
          };

          console.log("Creating transaction record:", transactionData);
          await createTransactionMutation(transactionData);

          toast.success("Payment successful! You are now enrolled in the course.");
          navigateToStep(3);

        } catch (error) {
          console.error("Post-payment processing error:", error);

          const errorMessage = error instanceof Error
            ? error.message
            : "Post-payment processing failed";

          toast.error(`Payment succeeded but ${errorMessage}. Please contact support with transaction ID: ${result.paymentIntent.id}`);

          // Still navigate since payment succeeded - important to not charge again
          navigateToStep(3);
        }
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast.error("Payment processing failed");
    }
  };

  const handleSignOutAndNavigate = async () => {
    try {
      await signOut(auth);
      navigateToStep(1);
    } catch (error) {
      console.error('Sign out error:', error);
      toast.error("Sign out failed");
    }
  };

  if (!course) {
    return <div className="p-4">Course not found</div>;
  }

  return (
    <div className="payment">
      <div className="payment__container">
        {/* Order Summary */}
        <div className="payment__preview">
          <CoursePreview course={course} />
        </div>

        {/* Payment Form */}
        <div className="payment__form-container">
          <form id="payment-form" onSubmit={handleSubmit} className="payment__form">
            <div className="payment__content">
              <h1 className="payment__title">Checkout</h1>
              <p className="payment__subtitle">
                Fill out the payment details below to complete your purchase.
              </p>

              <div className="payment__method">
                <h3 className="payment__method-title">Payment Method</h3>

                <div className="payment__card-container">
                  <div className="payment__card-header">
                    <CreditCard size={24} />
                    <span>Credit/Debit Card</span>
                  </div>
                  <div className="payment__card-element">
                    <PaymentElement />
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="payment__actions">
        <Button
          className="hover:bg-white-50/10"
          onClick={handleSignOutAndNavigate}
          variant="outline"
          type="button"
        >
          Switch Account
        </Button>

        <Button
          form="payment-form"
          type="submit"
          className="payment__submit"
          disabled={!stripe || !elements}
        >
          Pay with Credit Card
        </Button>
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

