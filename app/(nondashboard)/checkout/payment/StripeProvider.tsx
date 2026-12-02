"use client";

import React, { useEffect, useState } from "react";
import { Elements } from "@stripe/react-stripe-js";
import { Appearance, loadStripe, StripeElementsOptions } from "@stripe/stripe-js";
import useCurrentCourse from "@/hooks/courses/useCurrentCourse";
import Loading from "@/components/Loading";
import { Button } from "@/components/ui/button";

if (!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
  throw new Error("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is not set");
}

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);

const appearance: Appearance = {
  theme: "stripe",
  variables: {
    colorPrimary: "#0570de",
    colorBackground: "#18181b",
    colorText: "#d2d2d2",
    colorDanger: "#df1b41",
    colorTextPlaceholder: "#6e6e6e",
    fontFamily: "Inter, system-ui, sans-serif",
    spacingUnit: "3px",
    borderRadius: "10px",
    fontSizeBase: "14px",
  },
};

const StripeProvider = ({ children }: { children: React.ReactNode }) => {
  const [clientSecret, setClientSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { courseId, course } = useCurrentCourse();
  const hasCourse = Boolean(course);

  useEffect(() => {
    if (!courseId || !hasCourse) return;

    const controller = new AbortController();
    setError(null);

    (async () => {
      try {
        // Only the course id is sent. The server looks up the price.
        const res = await fetch("/api/payments/intent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId }),
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.clientSecret) {
          console.error("Payment intent request failed:", res.status, data);
          throw new Error(data.error || `Failed to start payment (${res.status})`);
        }
        setClientSecret(data.clientSecret);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        console.error("Failed to create payment intent:", err);
        setError(err instanceof Error ? err.message : "Failed to start payment");
      }
    })();

    return () => controller.abort();
    // Depend on the id, not the course object, so the intent isn't recreated on every refetch.
  }, [courseId, hasCourse, attempt]);

  if (error) {
    return (
      <div role="alert" className="flex min-h-[40vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-sm text-muted-foreground">{error}</p>
        <Button type="button" variant="outline" onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </Button>
      </div>
    );
  }

  if (!clientSecret) return <Loading />;

  const options: StripeElementsOptions = { clientSecret, appearance };

  return (
    <Elements stripe={stripePromise} options={options} key={clientSecret}>
      {children}
    </Elements>
  );
};

export default StripeProvider;


