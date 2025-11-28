"use client";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useCallback, useEffect } from "react";
import { useAuth } from '@/context/AuthContext'

export const useCheckoutNavigation = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loading, isSignedIn } = useAuth();
  
  const courseId = searchParams.get("id") ?? "";
  const checkoutStep = parseInt(searchParams.get("step") ?? "1", 10);

  const navigateToStep = useCallback(
    (step: number) => {
      // Validate step number
      const newStep = Math.min(Math.max(1, step), 3);
      
      // Validate courseId
      if (!courseId || courseId.trim() === "") {
        console.error("Missing courseId for checkout navigation");
        // Try to redirect to courses page or handle gracefully
        router.push('/search');
        return;
      }

      const showSignUp = isSignedIn ? "true" : "false";
      
      try {
        const url = `/checkout?step=${newStep}&id=${courseId}&showSignUp=${showSignUp}`;
        console.log("Navigating to:", url); // Debug log
        
        router.push(url, {
          scroll: false,
        });
      } catch (error) {
        console.error("Navigation error:", error);
        // Fallback navigation
        router.push(`/checkout?step=${newStep}&id=${courseId}`);
      }
    },
    [courseId, isSignedIn, router]
  );

  useEffect(() => {
    if (!loading && !isSignedIn && checkoutStep > 1) {
      navigateToStep(1);
    }
  }, [loading, isSignedIn, checkoutStep, navigateToStep]);

  return { 
    checkoutStep, 
    navigateToStep,
    courseId, // Export courseId for debugging
    isValidCheckout: courseId && courseId.trim() !== "" // Helper to check if checkout is valid
  };
};
// "use client";
//
// // import { useUser } from "@clerk/nextjs";
// import { useRouter, useSearchParams } from "next/navigation";
// import React, { useCallback, useEffect } from "react";
// import {useAuth} from '@/context/AuthContext'
// export const useCheckoutNavigation = () => {
//   const router = useRouter();
//   const searchParams = useSearchParams();
//   const { loading, isSignedIn } = useAuth();
//
//   const courseId = searchParams.get("id") ?? "";
//   const checkoutStep = parseInt(searchParams.get("step") ?? "1", 10);
//
//   const navigateToStep = useCallback(
//     (step: number) => {
//       const newStep = Math.min(Math.max(1, step), 3);
//       const showSignUp = isSignedIn ? "true" : "false";
//
//       router.push(
//         `/checkout?step=${newStep}&id=${courseId}&showSignUp=${showSignUp}`,
//         {
//           scroll: false,
//         }
//       );
//     },
//     [courseId, isSignedIn, router]
//   );
//
//   useEffect(() => {
//     if (!loading && !isSignedIn && checkoutStep > 1) {
//       navigateToStep(1);
//     }
//   }, [loading, isSignedIn, checkoutStep, navigateToStep]);
//
//   return { checkoutStep, navigateToStep };
// };
