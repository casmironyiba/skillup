"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ICourse } from "@/types/user";

const useCurrentCourse = () => {
  const searchParams = useSearchParams();
  const courseId = searchParams.get("id") ?? "";

  const [course, setCourse] = useState<ICourse | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(courseId));
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!courseId) {
      setCourse(null);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    (async () => {
      try {
        const res = await fetch(`/api/courses/${courseId}`, {
          signal: controller.signal,
        });
        if (res.status === 400 || res.status === 404) {
          setCourse(null);
          return;
        }
        if (!res.ok) throw new Error(`Failed to load course (${res.status})`);
        const data = await res.json();
        setCourse((data.course as ICourse) ?? null);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(err as Error);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    })();

    return () => controller.abort();
  }, [courseId]);

  return { course, courseId, isLoading, error };
};

export default useCurrentCourse;

