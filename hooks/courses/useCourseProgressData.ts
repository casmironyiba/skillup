import { useAuth } from "@/context/AuthContext";
import { IChapter, IChapterProgress, ISection, ISectionProgress } from "@/types/user";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {useGetCourseQuery} from "./useGetCourseQuery";

interface IUserProgress {
  chapters: IChapterProgress[];
  courseId?: string;
  userId?: string;
  lastUpdated?: string;
  totalTimeSpent?: number;
}

export default function useCourseProgressData() {
  const { courseId, chapterId, sectionId } = useParams<{
    courseId: string;
    chapterId: string;
    sectionId: string;
  }>();
  const router = useRouter();
  const pathname = usePathname();

  const { user, loading: authLoading } = useAuth();

  const [hasMarkedComplete, setHasMarkedComplete] = useState(false);
  const [userProgress, setUserProgress] = useState<IUserProgress | null>(null);
  const [progressLoading, setProgressLoading] = useState(false);
  const [updateLoading, setUpdateLoading] = useState(false);

  const {
    data: course,
    isLoading: courseLoading,
    error: courseError,
  } = useGetCourseQuery(courseId as string);

  const isLoading = authLoading || courseLoading || progressLoading;
  const isSignedIn = Boolean(user);

  // Fetch user progress (the server identifies the user from the session cookie)
  const fetchUserProgress = useCallback(async () => {
    if (!isSignedIn || !courseId) return;

    setProgressLoading(true);
    try {
      const res = await fetch(`/api/courses/${courseId}/progress`, { cache: "no-store" });
      if (!res.ok) throw new Error(`Progress request failed (${res.status})`);
      const { progress } = await res.json();
      setUserProgress(progress || { chapters: [] });
    } catch (error) {
      console.error("Failed to fetch user progress", error);
      setUserProgress({ chapters: [] });
    } finally {
      setProgressLoading(false);
    }
  }, [isSignedIn, courseId]);

  useEffect(() => {
    fetchUserProgress();
  }, [fetchUserProgress]);

  // Find current chapter - handle both structures
  const currentChapter = useMemo(() => {
    if (!course) return null;

    if (course.chapters && course.chapters.length > 0) {
      return course.chapters.find((chapter: IChapter) => chapter.id === chapterId);
    }

    if (course.sections && course.sections.length > 0 && chapterId) {
      return {
        id: chapterId,
        title: `Chapter ${chapterId}`,
        description: course.description,
        sections: course.sections,
        order: 1,
      } as IChapter;
    }

    return null;
  }, [course, chapterId]);

  const currentSection = useMemo(() => {
    if (!currentChapter?.sections) return null;
    return currentChapter.sections.find((section: ISection) => section.id === sectionId);
  }, [currentChapter?.sections, sectionId]);

  const currentMaterial = useMemo(() => {
    if (!currentSection?.learningMaterials?.length) return null;
    return (
      currentSection.learningMaterials.find((m: any) => m.type === "video") ||
      currentSection.learningMaterials[0]
    );
  }, [currentSection?.learningMaterials]);

  const isSectionCompleted = useCallback(() => {
    if (!currentChapter || !currentSection || !userProgress?.chapters) return false;

    const chapterProgress = userProgress.chapters.find(
      (ch: IChapterProgress) => ch.chapterId === currentChapter.id
    );
    if (!chapterProgress?.sections) return false;

    const sectionProgress = chapterProgress.sections.find(
      (s: ISectionProgress) => s.sectionId === currentSection.id
    );
    return sectionProgress?.completed ?? false;
  }, [currentChapter, currentSection, userProgress?.chapters]);

  const updateSectionProgress = useCallback(
    async (chapterId: string, sectionId: string, completed: boolean) => {
      if (!isSignedIn || !courseId || updateLoading) return;

      setUpdateLoading(true);
      try {
        const currentChapters = userProgress?.chapters || [];
        const updatedChapters = [...currentChapters];

        const chapterIndex = updatedChapters.findIndex((ch) => ch.chapterId === chapterId);

        if (chapterIndex !== -1) {
          const existingChapter = updatedChapters[chapterIndex];
          const updatedSections = [...(existingChapter.sections || [])];

          const sectionIndex = updatedSections.findIndex((s) => s.sectionId === sectionId);

          if (sectionIndex !== -1) {
            updatedSections[sectionIndex] = {
              ...updatedSections[sectionIndex],
              completed,
              completedAt: completed ? new Date().toISOString() : undefined,
            };
          } else {
            updatedSections.push({
              sectionId,
              completed,
              completedAt: completed ? new Date().toISOString() : undefined,
            });
          }

          const chapter = currentChapter;
          const allSectionsCompleted =
            chapter?.sections.every((section) => {
              const sectionProgress = updatedSections.find((s) => s.sectionId === section.id);
              return sectionProgress?.completed;
            }) ?? false;

          updatedChapters[chapterIndex] = {
            ...existingChapter,
            sections: updatedSections,
            completed: allSectionsCompleted,
            completedAt: allSectionsCompleted ? new Date().toISOString() : undefined,
          };
        } else {
          updatedChapters.push({
            chapterId,
            completed: false,
            sections: [
              {
                sectionId,
                completed,
                completedAt: completed ? new Date().toISOString() : undefined,
              },
            ],
          });
        }

        const res = await fetch(`/api/courses/${courseId}/progress`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chapters: updatedChapters }),
        });
        if (!res.ok) throw new Error(`Progress update failed (${res.status})`);

        setUserProgress({ chapters: updatedChapters });
        if (completed) setHasMarkedComplete(true);
      } catch (error) {
        console.error("Failed to update progress", error);
      } finally {
        setUpdateLoading(false);
      }
    },
    [isSignedIn, courseId, userProgress?.chapters, currentChapter, updateLoading]
  );

  const allSections = useMemo(() => {
    if (!course) return [];

    if (course.chapters && course.chapters.length > 0) {
      return course.chapters.flatMap((chapter: IChapter) =>
        chapter.sections.map((section: ISection) => ({
          ...section,
          chapterId: chapter.id,
          chapterTitle: chapter.title,
        }))
      );
    }

    if (course.sections && course.sections.length > 0) {
      return course.sections.map((section: ISection) => ({
        ...section,
        chapterId: "main",
        chapterTitle: course.title,
      }));
    }

    return [];
  }, [course]);

  const currentSectionIndex = useMemo(() => {
    return allSections.findIndex(
      (section: any) =>
        section.id === sectionId &&
        (section.chapterId === chapterId || section.chapterId === "main")
    );
  }, [allSections, sectionId, chapterId]);

  const canNavigatePrevious = currentSectionIndex > 0;
  const canNavigateNext = currentSectionIndex < allSections.length - 1;

  // Route-agnostic navigation: swap the current ids in the URL segments for the target ids.
  const goToSection = useCallback(
    (target: { chapterId: string; id: string }) => {
      const segments = pathname.split("/").map((seg) => {
        if (seg === sectionId) return target.id;
        if (seg === chapterId) return target.chapterId;
        return seg;
      });
      router.push(segments.join("/"));
    },
    [pathname, router, chapterId, sectionId]
  );

  const navigateToPreviousSection = useCallback(() => {
    if (!canNavigatePrevious) return;
    goToSection(allSections[currentSectionIndex - 1]);
  }, [canNavigatePrevious, allSections, currentSectionIndex, goToSection]);

  const navigateToNextSection = useCallback(() => {
    if (!canNavigateNext) return;
    goToSection(allSections[currentSectionIndex + 1]);
  }, [canNavigateNext, allSections, currentSectionIndex, goToSection]);

  const courseProgress = useMemo(() => {
    if (!allSections.length || !userProgress?.chapters) return 0;

    const totalSections = allSections.length;
    const completedSections = userProgress.chapters.reduce((count, chapter) => {
      return count + (chapter.sections?.filter((s) => s.completed).length || 0);
    }, 0);

    return totalSections > 0 ? Math.round((completedSections / totalSections) * 100) : 0;
  }, [allSections.length, userProgress?.chapters]);

  return {
    user,
    courseId,
    chapterId,
    sectionId,
    course,
    userProgress,

    currentChapter,
    currentSection,
    currentMaterial,

    isLoading,
    updateLoading,

    isSectionCompleted,
    updateSectionProgress,

    hasMarkedComplete,
    setHasMarkedComplete,

    navigateToNextSection,
    navigateToPreviousSection,
    canNavigateNext,
    canNavigatePrevious,
    currentSectionIndex,
    allSections,

    courseProgress,

    error: courseError,
    refetch: fetchUserProgress,
  };
}
