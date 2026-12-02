import { ICourse } from "@/types/user";
import { useEffect, useState } from "react";

export default function useUserCourses(userId?: string) {
  const [courses, setCourses] = useState<ICourse[]>([]);
  const [loading, setLoading] = useState(Boolean(userId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setCourses([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchUserCourses = async () => {
      setLoading(true);
      setError(null);
      try {
        // The server identifies the instructor from the session cookie
        const res = await fetch("/api/instructor/courses", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Failed to fetch courses (${res.status})`);
        const { courses } = await res.json();
        setCourses(courses as ICourse[]);
      } catch (err: any) {
        if (err.name === "AbortError") return;
        console.error(err);
        setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchUserCourses();
    return () => controller.abort();
  }, [userId]);

  return { courses, loading, error };
}
