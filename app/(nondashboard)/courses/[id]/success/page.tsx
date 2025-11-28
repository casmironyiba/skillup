'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useParams } from 'next/navigation';
import { retrieveSession } from '@/actions/stripe-actions';
import { getCourseById } from '@/lib/firebase-services/courses';
import {ICourse} from '@/types/course';

export default function SuccessPage() {
  const searchParams = useSearchParams();
  const params = useParams();
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);
  const [course, setCourse] = useState<ICourse | null>(null);
  
  const sessionId = searchParams.get('session_id');
  const courseId = params.id as string;

  useEffect(() => {
    const loadData = async () => {
      try {
        if (sessionId) {
          const sessionData = await retrieveSession(sessionId);
          setSession(sessionData);
        }
        
        if (courseId) {
          const courseData = await getCourseById(courseId);
          setCourse(courseData);
        }
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [sessionId, courseId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-md p-8 max-w-md w-full">
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
            <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h2>
          <p className="text-gray-600 mb-4">
            Thank you for your purchase of <strong>{course?.title}</strong>. 
            You now have access to the course.
          </p>
          {session?.amountTotal && (
            <p className="text-sm text-gray-500 mb-6">
              Amount paid: ${(session.amountTotal / 100).toFixed(2)}
            </p>
          )}
          <div className="space-y-3">
            <button
              onClick={() => window.location.href = `/courses/${courseId}/learn`}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-md transition-colors"
            >
              Start Learning
            </button>
            <button
              onClick={() => window.location.href = '/dashboard'}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2 px-4 rounded-md transition-colors"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
