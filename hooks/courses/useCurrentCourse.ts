import { getCourseQuery } from "@/actions/courses/getCoursesQuery";
import { ICourse } from "@/types/user";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const useCurrentCourse = () => {
  const searchParams = useSearchParams();
  const courseId = searchParams.get("id") ?? "";

  const [course, setCourse] = useState<ICourse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!courseId) return;

    setIsLoading(true);
    setError(null);

    getCourseQuery(courseId)
      .then((data) => setCourse(data))
      .catch((err) => setError(err))
      .finally(() => setIsLoading(false));
  }, [courseId]);

  return { course, courseId, isLoading, error };
};

export default useCurrentCourse;


