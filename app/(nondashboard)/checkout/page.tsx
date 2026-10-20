"use client";

import WizardStepper from "@/components/WizardStepper";
import { useCheckoutNavigation } from "@/hooks/useCheckoutNavigation";
import React from "react";
import CompletionPage from "./completion";
import CheckoutDetailsPage from "./details";
import PaymentPage from "./payment";

const CheckoutWizard = () => {
  const { checkoutStep } = useCheckoutNavigation();

  const renderStep = () => {
    switch (checkoutStep) {
      case 2:
        return <PaymentPage />;
      case 3:
        return <CompletionPage />;
      default:
        return <CheckoutDetailsPage />;
    }
  };

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex w-full max-w-5xl justify-center px-4 pt-8 sm:px-6">
        <WizardStepper currentStep={checkoutStep} totalSteps={3} />
      </div>
      <main>{renderStep()}</main>
    </div>
  );
};

export default CheckoutWizard;
