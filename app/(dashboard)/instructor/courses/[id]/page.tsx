// pages/courses/edit/[id].tsx (Next.js App Router: app/courses/edit/[id]/page.tsx)
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase-services/firebaseConfig';
import { useAuth } from '@/context/AuthContext';
import EditCourse from '@/components/EditCourseForm';
import { ICourse } from '@/types/course';

// Define ICourse interface (adjust according to your actual structure)
const EditCoursePage = () => {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  
  // More robust courseId extraction with debugging
  const courseId = params?.courseId as string || params?.id as string;

  const [course, setCourse] = useState<ICourse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Debug logging to identify the issue
  useEffect(() => {
    console.log('Route params:', params);
    console.log('Extracted courseId:', courseId);
    console.log('Current pathname:', window.location.pathname);
  }, [params, courseId]);

  // Fetch course data
  useEffect(() => {
    const fetchCourse = async () => {
      if (!courseId || courseId === 'undefined') {
        setError('Invalid course ID. Please check the URL.');
        setLoading(false);
        return;
      }
      
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        
        console.log('Fetching course with ID:', courseId);
        const courseRef = doc(db, 'courses', courseId);
        const courseSnap = await getDoc(courseRef);

        if (!courseSnap.exists()) {
          setError(`Course with ID "${courseId}" not found`);
          return;
        }

        const courseData = { id: courseSnap.id, ...courseSnap.data() } as ICourse;
        console.log('Fetched course data:', courseData);

        // Check if user is authorized to edit this course
        if (courseData.instructorId !== user.uid) {
          setError('You are not authorized to edit this course');
          return;
        }

        setCourse(courseData);
      } catch (err) {
        console.error('Error fetching course:', err);
        setError('Failed to load course data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading) {
      fetchCourse();
    }
  }, [courseId, user, authLoading]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      const redirectUrl = `/auth/login?redirect=${encodeURIComponent(window.location.pathname)}`;
      router.push(redirectUrl);
    }
  }, [user, authLoading, router]);

  // Handle successful course update
  const handleSave = (updatedCourse: ICourse) => {
    setCourse(updatedCourse);
    router.push('/instructor/courses');
  };

  // Handle cancel - go back to courses list
  const handleCancel = () => {
    router.push('/instructor/courses');
  };

  // Loading states
  if (authLoading || loading) {
    return <LoadingSpinner />;
  }

  // Error states
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-8 max-w-md mx-auto text-center">
          <svg className="w-16 h-16 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h2 className="text-xl font-semibold text-red-300 mb-2">Error</h2>
          <p className="text-red-200 mb-4">{error}</p>
          <div className="space-y-2">
            <p className="text-sm text-red-300">Course ID: {courseId || 'undefined'}</p>
            <p className="text-sm text-red-300">URL: {window.location.pathname}</p>
          </div>
          <div className="mt-4 space-x-2">
            <button
              onClick={() => router.push('/instructor/courses')}
              className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
            >
              Back to Courses
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-slate-600 hover:bg-slate-700 text-white rounded-lg transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-8 max-w-md mx-auto text-center">
          <h2 className="text-xl font-semibold text-white mb-4">Authentication Required</h2>
          <p className="text-slate-400 mb-4">Please log in to edit courses.</p>
        </div>
      </div>
    );
  }

  // Course not found
  if (!course) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-8 max-w-md mx-auto text-center">
          <h2 className="text-xl font-semibold text-white mb-4">Course Not Found</h2>
          <p className="text-slate-400 mb-4">The course you're looking for doesn't exist.</p>
          <button
            onClick={() => router.push('/instructor/courses')}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            Back to Courses
          </button>
        </div>
      </div>
    );
  }

  // Render the EditCourse component
  return (
    <EditCourse
      course={course}
      onSave={handleSave}
      onCancel={handleCancel}
    />
  );
};

export default EditCoursePage;

// Loading Spinner Component
const LoadingSpinner = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
      <div className="text-center">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-slate-700 border-t-blue-500 rounded-full animate-spin mx-auto"></div>
          <div className="absolute inset-0 w-16 h-16 border-4 border-transparent border-r-purple-500 rounded-full animate-spin mx-auto" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
        </div>
        <p className="text-slate-400 mt-4 font-medium">Loading course data...</p>
        <div className="flex justify-center mt-2">
          <div className="flex space-x-1">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce delay-75"></div>
            <div className="w-2 h-2 bg-pink-500 rounded-full animate-bounce delay-150"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 'use client';
//
// import { useState, useEffect } from 'react';
// import { useRouter, useParams } from 'next/navigation';
// import { doc, getDoc } from 'firebase/firestore';
// import { db } from '@/lib/firebaseConfig';
// import { useAuth } from '@/context/AuthContext';
// import EditCourse from '@/components/EditCourseForm';
// // import {Loading} from '@/components/ui/loader';
//
// // Define your ICourse interface (should match your existing interface)
//
// const EditCoursePage = () => {
//   const { user, loading: authLoading } = useAuth();
//   const router = useRouter();
//   const params = useParams();
//   const courseId = params?.id as string;
//
//   const [course, setCourse] = useState<ICourse | null>(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//
//   // Fetch course data
//   useEffect(() => {
//     const fetchCourse = async () => {
//       if (!courseId || !user) return;
//
//       try {
//         const courseRef = doc(db, 'courses', courseId);
//         const courseSnap = await getDoc(courseRef);
//
//         if (!courseSnap.exists()) {
//           setError('Course not found');
//           return;
//         }
//
//         const courseData = { id: courseSnap.id, ...courseSnap.data() } as ICourse;
//
//         // Check if user is authorized to edit this course
//         if (courseData.instructorId !== user.uid) {
//           setError('You are not authorized to edit this course');
//           return;
//         }
//
//         setCourse(courseData);
//       } catch (err) {
//         console.error('Error fetching course:', err);
//         setError('Failed to load course data');
//       } finally {
//         setLoading(false);
//       }
//     };
//
//     if (!authLoading) {
//       fetchCourse();
//     }
//   }, [courseId, user, authLoading]);
//
//   // Redirect if not authenticated
//   useEffect(() => {
//     if (!authLoading && !user) {
//       router.push('/auth/login?redirect=/courses/edit/' + courseId);
//     }
//   }, [user, authLoading, router, courseId]);
//
//   // Handle successful course update
//   const handleSave = (updatedCourse: ICourse) => {
//     setCourse(updatedCourse);
//     // Redirect to instructor dashboard or course list after successful update
//     router.push('/instructor/courses');
//   };
//
//   // Handle cancel - go back to courses list
//   const handleCancel = () => {
//     router.back(); // or router.push('/instructor/courses');
//   };
//
//   // Loading states
//   if (authLoading || loading) {
//     return <LoadingSpinner />;
//   }
//
//   // Error states
//   if (error) {
//     return (
//       <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
//         <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-8 max-w-md mx-auto text-center">
//           <svg className="w-16 h-16 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
//           </svg>
//           <h2 className="text-xl font-semibold text-red-300 mb-2">Error</h2>
//           <p className="text-red-200 mb-4">{error}</p>
//           <button
//             onClick={() => router.push('/instructor/courses')}
//             className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
//           >
//             Back to Courses
//           </button>
//         </div>
//       </div>
//     );
//   }
//
//   // Not authenticated
//   if (!user) {
//     return (
//       <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
//         <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-8 max-w-md mx-auto text-center">
//           <h2 className="text-xl font-semibold text-white mb-4">Authentication Required</h2>
//           <p className="text-slate-400 mb-4">Please log in to edit courses.</p>
//         </div>
//       </div>
//     );
//   }
//
//   // Course not found
//   if (!course) {
//     return (
//       <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
//         <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-8 max-w-md mx-auto text-center">
//           <h2 className="text-xl font-semibold text-white mb-4">Course Not Found</h2>
//           <p className="text-slate-400 mb-4">The course you're looking for doesn't exist.</p>
//           <button
//             onClick={() => router.push('/instructor/courses')}
//             className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
//           >
//             Back to Courses
//           </button>
//         </div>
//       </div>
//     );
//   }
//
//   // Render the EditCourse component
//   return (
//     <EditCourse
//       course={course}
//       onSave={handleSave}
//       onCancel={handleCancel}
//     />
//   );
// };
//
// export default EditCoursePage;
//
// // -----------------------------
// // Loading Spinner Component (if you don't have one)
// // components/ui/LoadingSpinner.tsx
// // -----------------------------
//
// const LoadingSpinner = () => {
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
//       <div className="text-center">
//         <div className="relative">
//           <div className="w-16 h-16 border-4 border-slate-700 border-t-blue-500 rounded-full animate-spin mx-auto"></div>
//           <div className="absolute inset-0 w-16 h-16 border-4 border-transparent border-r-purple-500 rounded-full animate-spin mx-auto" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
//         </div>
//         <p className="text-slate-400 mt-4 font-medium">Loading course data...</p>
//         <div className="flex justify-center mt-2">
//           <div className="flex space-x-1">
//             <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
//             <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce delay-75"></div>
//             <div className="w-2 h-2 bg-pink-500 rounded-full animate-bounce delay-150"></div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };
//
