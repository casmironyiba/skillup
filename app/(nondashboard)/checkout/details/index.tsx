"use client";
import CoursePreview from "@/components/CoursePreview";
import { CustomFormField } from "@/components/CustomFormField";
import Loading from "@/components/Loading";
import { Button } from "@/components/ui/button";
import useCurrentCourse from "@/hooks/courses/useCurrentCourse";
import { GuestFormData, guestSchema } from "@/lib/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSearchParams, useRouter } from "next/navigation";
import React, { useEffect } from "react";
import { Form } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import SignUpComponent from "@/components/Signup";
import SignInComponent from "@/components/Signin";
import { useCheckoutNavigation } from "@/hooks/useCheckoutNavigation";
import { useAuth } from "@/context/AuthContext";

const CheckoutDetailsPage = () => {
  const { course: selectedCourse, isLoading, error } = useCurrentCourse();
  const { navigateToStep, courseId, isValidCheckout } = useCheckoutNavigation();
  const { user, isSignedIn } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const showSignUp = searchParams.get("showSignUp") === "true";

  const methods = useForm<GuestFormData>({
    resolver: zodResolver(guestSchema),
    defaultValues: {
      email: "",
    },
  });

  // Validate checkout context on mount
  useEffect(() => {
    if (!isValidCheckout) {
      console.error("Invalid checkout context - missing courseId");
      // Redirect to courses page
      router.push('/search');
      return;
    }
  }, [isValidCheckout, router]);

  // Auto-navigate to payment step when user is authenticated
  useEffect(() => {
    if (isSignedIn && user && isValidCheckout) {
      console.log("User authenticated, navigating to payment step");
      navigateToStep(2);
    }
  }, [isSignedIn, user, navigateToStep, isValidCheckout]);

  const handleGuestCheckout = (data: GuestFormData) => {
    console.log("Guest checkout data:", data);

    if (!isValidCheckout) {
      console.error("Cannot proceed - invalid checkout context");
      return;
    }

    // Store guest email in memory (since localStorage doesn't work in Claude artifacts)
    //In a real app, you could use
    localStorage.setItem("guestEmail", data.email);

    // Navigate to payment step
    navigateToStep(2);
  };

  // Show loading while validating
  if (isLoading) return <Loading />;
  if (error) return <div>Failed to fetch course data</div>;
  if (!selectedCourse) return <div>Course not found</div>;
  if (!isValidCheckout) return <Loading />; // Show loading while redirecting

  return (
    <div className="checkout-details">
      <div className="checkout-details__container">
        <div className="checkout-details__preview">
          <CoursePreview course={selectedCourse} />
        </div>

        <div className="checkout-details__options">
          <div className="checkout-details__guest">
            <h2 className="checkout-details__title">Guest Checkout</h2>
            <p className="checkout-details__subtitle">
              Enter email to receive course access details and order
              confirmation. You can create an account after purchase.
            </p>
            <Form {...methods}>
              <form
                onSubmit={methods.handleSubmit(handleGuestCheckout)}
                className="checkout-details__form"
              >
                <CustomFormField
                  name="email"
                  label="Email address"
                  type="email"
                  className="w-full rounded mt-4"
                  labelClassName="font-normal text-white-50"
                  inputClassName="py-3"
                />
                <Button type="submit" className="checkout-details__submit">
                  Continue as Guest
                </Button>
              </form>
            </Form>
          </div>

          <div className="checkout-details__divider">
            <hr className="checkout-details__divider-line" />
            <span className="checkout-details__divider-text">Or</span>
            <hr className="checkout-details__divider-line" />
          </div>

          <div className="checkout-details__auth">
            {showSignUp ? <SignUpComponent /> : <SignInComponent />}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutDetailsPage;
