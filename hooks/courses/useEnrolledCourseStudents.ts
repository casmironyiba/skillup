import { IEnrollment } from '@/types/user';
import { useState, useEffect } from 'react';

// Hook to get enrolled students for a specific course
function useEnrolledCourseStudents(courseId?: string) {
  const [students, setStudents] = useState<IEnrollment[]>([]);
  const [loading, setLoading] = useState(Boolean(courseId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!courseId) {
      setStudents([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchEnrolledStudents = async () => {
      try {
        setLoading(true);
        setError(null);

        // The server checks that the signed-in user is this course's instructor
        const res = await fetch(`/api/instructor/courses/${courseId}/students`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Failed to fetch enrolled students (${res.status})`);

        const { students } = await res.json();
        setStudents(students as IEnrollment[]);
      } catch (err: any) {
        if (err.name === 'AbortError') return;
        console.error('Error fetching enrolled students:', err);
        setError('Failed to fetch enrolled students');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchEnrolledStudents();
    return () => controller.abort();
  }, [courseId]);

  return { students, loading, error };
}

export { useEnrolledCourseStudents };
