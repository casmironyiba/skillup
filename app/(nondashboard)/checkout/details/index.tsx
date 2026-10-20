"use client";

import CoursePreview from "@/components/CoursePreview";
import { CustomFormField } from "@/components/CustomFormField";
import Loading from "@/components/Loading";
import SignInComponent from "@/components/auth/Signin";
import SignUpComponent from "@/components/auth/Signup";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useAuth } from "@/context/AuthContext";
import useCurrentCourse from "@/hooks/courses/useCurrentCourse";
import { useCheckoutNavigation } from "@/hooks/useCheckoutNavigation";
import { GuestFormData, guestSchema } from "@/lib/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect } from "react";
import { useForm } from "react-hook-form";

const Message = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-[40vh] items-center justify-center px-4 text-center text-sm text-muted-foreground">
    {children}
  </div>
);

const CheckoutDetailsPage = () => {
  const { course: selectedCourse, isLoading, error } = useCurrentCourse();
  const { navigateToStep, isValidCheckout } = useCheckoutNavigation();
  const { user, isSignedIn } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const showSignUp = searchParams.get("showSignUp") === "true";

  const methods = useForm<GuestFormData>({
    resolver: zodResolver(guestSchema),
    defaultValues: { email: "" },
  });

  // Send people without a course back to search
  useEffect(() => {
    if (!isValidCheckout) {
      router.push("/search");
    }
  }, [isValidCheckout, router]);

  // Signed-in users skip straight to payment
  useEffect(() => {
    if (isSignedIn && user && isValidCheckout) {
      navigateToStep(2);
    }
  }, [isSignedIn, user, navigateToStep, isValidCheckout]);

  const handleGuestCheckout = (data: GuestFormData) => {
    if (!isValidCheckout) return;
    localStorage.setItem("guestEmail", data.email);
    navigateToStep(2);
  };

  if (isLoading || !isValidCheckout) return <Loading />;
  if (error) return <Message>We couldn’t load this course. Refresh the page or try again later.</Message>;
  if (!selectedCourse) return <Message>This course isn’t available.</Message>;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid gap-8 lg:grid-cols-5 lg:gap-12">
        {/* Order summary: first on mobile, right column on desktop */}
        <aside className="lg:order-2 lg:col-span-2">
          <div className="rounded-xl border bg-card p-4 sm:p-5 lg:sticky lg:top-8">
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">
              Your order
            </h2>
            <CoursePreview course={selectedCourse} />
          </div>
        </aside>

        <div className="space-y-6 lg:order-1 lg:col-span-3">
          <section className="rounded-xl border bg-card p-6 sm:p-8">
            <h2 className="text-xl font-semibold tracking-tight">
              Continue as guest
            </h2>
            <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-muted-foreground">
              We’ll email your course access and order confirmation. You can
              create an account after you pay.
            </p>

            <Form {...methods}>
              <form
                onSubmit={methods.handleSubmit(handleGuestCheckout)}
                className="mt-6 space-y-4"
                noValidate
              >
                <CustomFormField
                  name="email"
                  label="Email address"
                  type="email"
                  className="w-full"
                  labelClassName="text-sm font-medium"
                  inputClassName="h-11"
                />
                <Button type="submit" className="h-11 w-full">
                  Continue to payment
                </Button>
              </form>
            </Form>
          </section>

          <div className="flex items-center gap-4" role="separator">
            <span className="h-px flex-1 bg-border" />
            <span className="text-sm text-muted-foreground">
              or {showSignUp ? "sign up" : "sign in"}
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <section className="rounded-xl border bg-card p-6 sm:p-8">
            {showSignUp ? <SignUpComponent /> : <SignInComponent />}
          </section>
        </div>
      </div>
    </div>
  );
};

export default CheckoutDetailsPage;
