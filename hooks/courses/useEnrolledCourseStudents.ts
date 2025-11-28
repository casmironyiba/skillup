import { getEnrolledStudents } from '@/lib/firebase-services/createEnrollmentData';
import { IEnrollment } from '@/types/user';
import { useState, useEffect } from 'react';


// Hook to get enrolled students for a specific course
function useEnrolledCourseStudents(courseId?: string) {
  const [students, setStudents] = useState<IEnrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!courseId) {
      setLoading(false);
      return;
    }

    const fetchEnrolledStudents = async () => {
      try {
        setLoading(true);
        setError(null);

        const enrolledStudents = await getEnrolledStudents(courseId);
        setStudents(enrolledStudents);
        console.log("Fetched enrolled students:", enrolledStudents);
      } catch (err) {
        console.error("Error fetching enrolled students:", err);
        setError('Failed to fetch enrolled students');
      } finally {
        setLoading(false);
      }
    };

    fetchEnrolledStudents();
  }, [courseId]);

  return { students, loading, error };
}

export { useEnrolledCourseStudents };
