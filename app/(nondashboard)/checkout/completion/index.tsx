"use client";

import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import Link from "next/link";
import React, { useEffect } from "react";

const CompletionPage = () => {
  // The guest email is only needed during checkout
  useEffect(() => {
    localStorage.removeItem("guestEmail");
  }, []);

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 ring-8 ring-emerald-500/5">
        <Check className="h-8 w-8 text-emerald-500" aria-hidden="true" />
      </div>

      <h1 className="mt-8 text-2xl font-semibold tracking-tight">
        Payment complete
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        You’re enrolled. We’ve emailed your order confirmation and course
        access details.
      </p>

      <Button asChild className="mt-8 h-11 w-full sm:w-auto sm:px-8">
        <Link href="/student/courses" scroll={false}>
          Go to my courses
        </Link>
      </Button>

      <p className="mt-6 text-sm text-muted-foreground">
        Need help?{" "}
        <a
          href="mailto:support@example.com"
          className="font-medium text-foreground underline underline-offset-4"
        >
          Contact support
        </a>
      </p>
    </div>
  );
};

export default CompletionPage;
