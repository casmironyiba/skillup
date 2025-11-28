'use client';

import { useEffect, useState, useCallback } from 'react';
import { getCourseQuery } from '@/actions/courses/getCoursesQuery';

export default function useGetCourseQuery(courseId: string) {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchCourse = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await getCourseQuery(courseId);
      setData(result);
    } catch (err: any) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    if (courseId) fetchCourse();
  }, [courseId, fetchCourse]);

  return { data, isLoading, error, refetch: fetchCourse };
}
