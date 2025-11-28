'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getCourseById } from '@/lib/firebase-services/courses';
import { ICourse } from '@/types/course';

export default function CancelledPage() {
  const params = useParams();
  const [course, setCourse] = useState<ICourse | null>(null);
  const courseId = params.id as string;

  useEffect(() => {
    const loadCourse = async () => {
      if (courseId) {
        const courseData = await getCourseById(courseId);
        setCourse(courseData);
      }
    };
    loadCourse();
  }, [courseId]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-md p-8 max-w-md w-full">
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
            <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment Cancelled</h2>
          <p className="text-gray-600 mb-6">
            Your payment for <strong>{course?.title || 'the course'}</strong> was cancelled. 
            You can try again anytime.
          </p>
          <div className="space-y-3">
            <button
              onClick={() => window.location.href = `/courses/${courseId}`}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-md transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={() => window.location.href = '/courses'}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2 px-4 rounded-md transition-colors"
            >
              Browse Courses
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
