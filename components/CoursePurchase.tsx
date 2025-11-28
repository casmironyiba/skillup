'use client';
import React from 'react'
import { useState, useEffect } from 'react';
import { useStripePayment } from '@/hooks/useStripePayment';
import { hasUserPurchasedCourse } from '@/lib/firebase-services/courses';
// import { Course } from '@/types/stripe';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase-services/firebaseConfig';
import { ICourse } from '@/types/course';

interface CoursePurchaseProps {
  course: ICourse;
}

export function CoursePurchase({ course }: CoursePurchaseProps) {
  const [user, loading, error] = useAuthState(auth);
  const { processPayment, loading: paymentLoading, error: paymentError } = useStripePayment();
  const [hasPurchased, setHasPurchased] = useState(false);
  const [checkingPurchase, setCheckingPurchase] = useState(true);

  useEffect(() => {
    const checkPurchaseStatus = async () => {
      if (user) {
        const purchased = await hasUserPurchasedCourse(user.uid, course.id);
        setHasPurchased(purchased);
      }
      setCheckingPurchase(false);
    };

    checkPurchaseStatus();
  }, [user, course.id]);

  const handlePurchase = async () => {
    if (!user) {
      alert('Please sign in to purchase this course');
      return;
    }

    await processPayment({
      courseId: course.id,
      userId: user.uid,
      successUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/courses/${course.id}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/courses/${course.id}`,
    });
  };

  if (loading || checkingPurchase) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-4"></div>
          <div className="h-8 bg-gray-200 rounded mb-4"></div>
          <div className="h-12 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-xl font-semibold mb-2">{course.title}</h3>
        <p className="text-2xl font-bold text-green-600 mb-4">
          ${course.price}
        </p>
        <p className="text-gray-600 mb-4">Please sign in to purchase this course</p>
        <button
          onClick={() => window.location.href = '/login'}
          className="w-full py-3 px-4 rounded-md font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors"
        >
          Sign In to Purchase
        </button>
      </div>
    );
  }

  if (hasPurchased) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-xl font-semibold mb-2">{course.title}</h3>
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
          You have already purchased this course!
        </div>
        <button
          onClick={() => window.location.href = `/courses/${course.id}/learn`}
          className="w-full py-3 px-4 rounded-md font-semibold text-white bg-green-600 hover:bg-green-700 transition-colors"
        >
          Continue Learning
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-xl font-semibold mb-2">{course.title}</h3>
      <p className="text-gray-600 mb-4">{course.description}</p>
      <p className="text-2xl font-bold text-green-600 mb-4">
        ${course.price}
      </p>
      
      {paymentError && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {paymentError}
        </div>
      )}

      <button
        onClick={handlePurchase}
        disabled={paymentLoading}
        className={`w-full py-3 px-4 rounded-md font-semibold text-white transition-colors ${
          paymentLoading
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700'
        }`}
      >
        {paymentLoading ? 'Processing...' : 'Purchase Course'}
      </button>
    </div>
  );
}
