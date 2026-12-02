import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import type {
  IChapter,
  IChapterProgress,
  ICourse,
  ILearningMaterial,
  ISection,
  ISectionProgress,
  IUserProgress,
} from "@/types/user";
import { useGetCourseQuery } from "./useGetCourseQuery";

// Older courses stored one flat `sections` list instead of chapters
type CourseWithLegacy = ICourse & { sections?: ISection[] };

type FlatSection = ISection & { chapterId: string; chapterTitle: string };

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
    data,
    isLoading: courseLoading,
    error: courseError,
  } = useGetCourseQuery(courseId as string);
  const course = (data ?? undefined) as CourseWithLegacy | undefined;

  const isLoading = authLoading || courseLoading || progressLoading;
  const isSignedIn = Boolean(user);

  // Each section starts "not yet completed by watching" again
  useEffect(() => {
    setHasMarkedComplete(false);
  }, [sectionId]);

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

  // One list of chapters, whichever way the course was stored
  const isLegacy = !course?.chapters?.length && !!course?.sections?.length;

  const chapters = useMemo<IChapter[]>(() => {
    if (!course) return [];
    if (course.chapters?.length) return course.chapters;
    if (course.sections?.length) {
      return [
        {
          id: chapterId ?? "main",
          title: course.title,
          description: course.description,
          isPublished: true,
          sections: course.sections,
          order: 1,
        },
      ];
    }
    return [];
  }, [course, chapterId]);

  const currentChapter = useMemo<IChapter | null>(() => {
    if (isLegacy) return chapters[0] ?? null;
    return chapters.find((chapter) => chapter.id === chapterId) ?? null;
  }, [isLegacy, chapters, chapterId]);

  const currentSection = useMemo<ISection | null>(() => {
    return currentChapter?.sections?.find((section) => section.id === sectionId) ?? null;
  }, [currentChapter, sectionId]);

  const currentMaterial = useMemo<ILearningMaterial | null>(() => {
    const materials = currentSection?.learningMaterials;
    if (!materials?.length) return null;
    return materials.find((m) => m.type === "video") ?? materials[0];
  }, [currentSection]);

  const isSectionCompleted = useCallback(() => {
    if (!currentChapter || !currentSection || !userProgress?.chapters) return false;

    const chapterProgress = userProgress.chapters.find((ch) => ch.chapterId === currentChapter.id);
    const sectionProgress = chapterProgress?.sections?.find((s) => s.sectionId === currentSection.id);
    return sectionProgress?.completed ?? false;
  }, [currentChapter, currentSection, userProgress]);

  const updateSectionProgress = useCallback(
    async (targetChapterId: string, targetSectionId: string, completed: boolean) => {
      if (!isSignedIn || !courseId || updateLoading) return;

      setUpdateLoading(true);
      try {
        const now = new Date().toISOString();
        const currentChapters = userProgress?.chapters ?? [];
        const existing = currentChapters.find((ch) => ch.chapterId === targetChapterId);

        // The section entry: keep what is already stored (time spent...) and change the completion
        const previousSection = existing?.sections?.find((s) => s.sectionId === targetSectionId);
        const nextSection: ISectionProgress = {
          ...previousSection,
          sectionId: targetSectionId,
          completed,
          completedAt: completed ? now : undefined,
        };
        const sections: ISectionProgress[] = previousSection
          ? (existing?.sections ?? []).map((s) => (s.sectionId === targetSectionId ? nextSection : s))
          : [...(existing?.sections ?? []), nextSection];

        // Completion is judged against the chapter being changed, which is not always the one on screen
        const chapter = chapters.find((c) => c.id === targetChapterId);
        const totalInChapter = chapter?.sections?.length ?? 0;
        const doneInChapter = chapter
          ? chapter.sections.filter((sec) => sections.some((s) => s.sectionId === sec.id && s.completed)).length
          : sections.filter((s) => s.completed).length;
        const chapterCompleted = totalInChapter > 0 && doneInChapter === totalInChapter;

        const nextChapter: IChapterProgress = {
          ...existing,
          chapterId: targetChapterId,
          sections,
          completed: chapterCompleted,
          progress: totalInChapter ? Math.round((doneInChapter / totalInChapter) * 100) : 0,
          completedAt: chapterCompleted ? existing?.completedAt ?? now : undefined,
        };

        const updatedChapters = existing
          ? currentChapters.map((ch) => (ch.chapterId === targetChapterId ? nextChapter : ch))
          : [...currentChapters, nextChapter];

        const res = await fetch(`/api/courses/${courseId}/progress`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chapters: updatedChapters }),
        });
        if (!res.ok) throw new Error(`Progress update failed (${res.status})`);

        setUserProgress((prev) => ({ ...prev, chapters: updatedChapters }));
        if (completed) setHasMarkedComplete(true);
      } catch (error) {
        console.error("Failed to update progress", error);
      } finally {
        setUpdateLoading(false);
      }
    },
    [isSignedIn, courseId, userProgress, chapters, updateLoading]
  );

  const allSections = useMemo<FlatSection[]>(
    () =>
      chapters.flatMap((chapter) =>
        (chapter.sections ?? []).map((section) => ({
          ...section,
          chapterId: chapter.id,
          chapterTitle: chapter.title,
        }))
      ),
    [chapters]
  );

  const currentSectionIndex = useMemo(
    () =>
      allSections.findIndex(
        (section) => section.id === sectionId && (isLegacy || section.chapterId === chapterId)
      ),
    [allSections, sectionId, chapterId, isLegacy]
  );

  const canNavigatePrevious = currentSectionIndex > 0;
  const canNavigateNext = currentSectionIndex >= 0 && currentSectionIndex < allSections.length - 1;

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

  // Counts only sections that still exist in the course, so deleted ones can't push it past 100%
  const courseProgress = useMemo(() => {
    if (!allSections.length || !userProgress?.chapters) return 0;

    const existing = new Set(allSections.map((s) => s.id));
    const completed = new Set<string>();
    userProgress.chapters.forEach((chapter) =>
      chapter.sections?.forEach((s) => {
        if (s.completed && existing.has(s.sectionId)) completed.add(s.sectionId);
      })
    );

    return Math.min(100, Math.round((completed.size / allSections.length) * 100));
  }, [allSections, userProgress]);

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
