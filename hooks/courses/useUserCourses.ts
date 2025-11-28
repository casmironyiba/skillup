import { getUserCoursesByQuery } from "@/actions/courses/getCoursesQuery";
import { ICourse } from "@/types/user";
import { useEffect, useState } from "react";

export default function useUserCourses(userId?: string) {
  const [courses, setCourses] = useState<ICourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    const fetchUserCourses = async () => {
      try {
        const fetched = await getUserCoursesByQuery(userId);
        setCourses(fetched); // No conversion needed since it's already done in getUserCoursesByQuery
        console.log("Fetched courses:", fetched);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchUserCourses();
  }, [userId]);

  return { courses, loading };
}
