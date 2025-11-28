import { useAuth } from "@/context/AuthContext";
import { IChapter, IChapterProgress, ISection, ISectionProgress } from "@/types/user";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import useGetCourseQuery from "../useGetCourseQuery";
import { getUserCourseProgressQuery } from "@/actions/courses/getCoursesQuery";
import {  updateUserCourseProgressMutation } from "@/actions/courses/updateCourseMutation";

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

  // Mock useAuth hook - replace with your actual implementation
  const { user, loading: authLoading } = useAuth();

  const [hasMarkedComplete, setHasMarkedComplete] = useState(false);
  const [userProgress, setUserProgress] = useState<IUserProgress | null>(null);
  const [progressLoading, setProgressLoading] = useState(false);
  const [updateLoading, setUpdateLoading] = useState(false);

  // Use your actual query hook
  const {
    data: course,
    isLoading: courseLoading,
    error: courseError
  } = useGetCourseQuery(courseId as string);

  const isLoading = authLoading || courseLoading || progressLoading;

  // Fetch user progress
  const fetchUserProgress = useCallback(async () => {
    if (!user?.uid || !courseId) return;

    setProgressLoading(true);
    try {
      const progress = await getUserCourseProgressQuery(user.uid, courseId);
      setUserProgress(progress || { chapters: [] });
    } catch (error) {
      console.error("Failed to fetch user progress", error);
      setUserProgress({ chapters: [] });
    } finally {
      setProgressLoading(false);
    }
  }, [user?.uid, courseId]);

  useEffect(() => {
    fetchUserProgress();
  }, [fetchUserProgress]);

  // Find current chapter - handle both structures
  const currentChapter = useMemo(() => {
    if (!course) return null;

    // If course has chapters array (nested structure)
    if (course.chapters && course.chapters.length > 0) {
      return course.chapters.find((chapter: IChapter) => chapter.id === chapterId);
    }

    // If course has sections at top level (flat structure)
    if (course.sections && course.sections.length > 0 && chapterId) {
      // Create a virtual chapter from the course sections
      return {
        id: chapterId,
        title: `Chapter ${chapterId}`,
        description: course.description,
        sections: course.sections,
        order: 1
      } as IChapter;
    }

    return null;
  }, [course, chapterId]);

  // Find current section
  const currentSection = useMemo(() => {
    if (!currentChapter?.sections) return null;
    return currentChapter.sections.find((section: ISection) => section.id === sectionId);
  }, [currentChapter?.sections, sectionId]);

  // Get current material (prioritize video, fallback to first)
  const currentMaterial = useMemo(() => {
    if (!currentSection?.learningMaterials?.length) return null;

    return currentSection.learningMaterials.find((m:any) => m.type === 'video') ||
      currentSection.learningMaterials[0];
  }, [currentSection?.learningMaterials]);

  // Check if section is completed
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

  // Update section progress
  const updateSectionProgress = useCallback(async (
    chapterId: string,
    sectionId: string,
    completed: boolean
  ) => {
    if (!user?.uid || !courseId || updateLoading) return;

    setUpdateLoading(true);
    try {
      const currentChapters = userProgress?.chapters || [];
      const updatedChapters = [...currentChapters];

      const chapterIndex = updatedChapters.findIndex(
        (ch) => ch.chapterId === chapterId
      );

      if (chapterIndex !== -1) {
        // Update existing chapter
        const existingChapter = updatedChapters[chapterIndex];
        const updatedSections = [...(existingChapter.sections || [])];

        const sectionIndex = updatedSections.findIndex(
          (s) => s.sectionId === sectionId
        );

        if (sectionIndex !== -1) {
          // Update existing section
          updatedSections[sectionIndex] = {
            ...updatedSections[sectionIndex],
            completed,
            completedAt: completed ? new Date().toISOString() : undefined
          };
        } else {
          // Add new section
          updatedSections.push({
            sectionId,
            completed,
            completedAt: completed ? new Date().toISOString() : undefined
          });
        }

        // Check if all sections in chapter are completed
        const chapter = currentChapter;
        const allSectionsCompleted = chapter?.sections.every(section => {
          const sectionProgress = updatedSections.find(s => s.sectionId === section.id);
          return sectionProgress?.completed;
        }) ?? false;

        updatedChapters[chapterIndex] = {
          ...existingChapter,
          sections: updatedSections,
          completed: allSectionsCompleted,
          completedAt: allSectionsCompleted ? new Date().toISOString() : undefined
        };
      } else {
        // Create new chapter entry
        updatedChapters.push({
          chapterId,
          completed: false,
          sections: [{
            sectionId,
            completed,
            completedAt: completed ? new Date().toISOString() : undefined
          }]
        });
      }

      // Update progress in backend
      await updateUserCourseProgressMutation({
        userId: user.uid,
        courseId: courseId as string,
        progressData: { chapters: updatedChapters }
      });

      // Update local state
      setUserProgress({ chapters: updatedChapters });

      if (completed) {
        setHasMarkedComplete(true);
      }
    } catch (error) {
      console.error("Failed to update progress", error);
    } finally {
      setUpdateLoading(false);
    }
  }, [user?.uid, courseId, userProgress?.chapters, currentChapter, updateLoading]);

  // Get all sections for navigation (handle both structures)
  const allSections = useMemo(() => {
    if (!course) return [];

    // If course has chapters array (nested structure)
    if (course.chapters && course.chapters.length > 0) {
      return course.chapters.flatMap((chapter: IChapter) =>
        chapter.sections.map((section: ISection) => ({
          ...section,
          chapterId: chapter.id,
          chapterTitle: chapter.title
        }))
      );
    }

    // If course has sections at top level (flat structure)
    if (course.sections && course.sections.length > 0) {
      return course.sections.map((section: ISection) => ({
        ...section,
        chapterId: 'main', // Default chapter ID for flat structure
        chapterTitle: course.title
      }));
    }

    return [];
  }, [course]);

  const currentSectionIndex = useMemo(() => {
    return allSections.findIndex((section:any) =>
      section.id === sectionId &&
      (section.chapterId === chapterId || section.chapterId === 'main')
    );
  }, [allSections, sectionId, chapterId]);

  const canNavigatePrevious = currentSectionIndex > 0;
  const canNavigateNext = currentSectionIndex < allSections.length - 1;

  const navigateToPreviousSection = useCallback(() => {
    if (!canNavigatePrevious) return;
    const prevSection = allSections[currentSectionIndex - 1];
    console.log('Navigate to previous:', prevSection);
    // Implement your navigation logic here
    // navigate(`/course/${courseId}/chapter/${prevSection.chapterId}/section/${prevSection.id}`);
  }, [canNavigatePrevious, allSections, currentSectionIndex]);

  const navigateToNextSection = useCallback(() => {
    if (!canNavigateNext) return;
    const nextSection = allSections[currentSectionIndex + 1];
    console.log('Navigate to next:', nextSection);
    // Implement your navigation logic here
    // navigate(`/course/${courseId}/chapter/${nextSection.chapterId}/section/${nextSection.id}`);
  }, [canNavigateNext, allSections, currentSectionIndex]);

  // Calculate overall course progress
  const courseProgress = useMemo(() => {
    if (!allSections.length || !userProgress?.chapters) return 0;

    const totalSections = allSections.length;
    const completedSections = userProgress.chapters.reduce((count, chapter) => {
      return count + (chapter.sections?.filter(s => s.completed).length || 0);
    }, 0);

    return totalSections > 0 ? Math.round((completedSections / totalSections) * 100) : 0;
  }, [allSections.length, userProgress?.chapters]);

  return {
    // Core data
    user,
    courseId,
    chapterId,
    sectionId,
    course,
    userProgress,

    // Current items
    currentChapter,
    currentSection,
    currentMaterial,

    // Loading states
    isLoading,
    updateLoading,

    // Progress functions
    isSectionCompleted,
    updateSectionProgress,

    // UI state
    hasMarkedComplete,
    setHasMarkedComplete,

    // Navigation
    navigateToNextSection,
    navigateToPreviousSection,
    canNavigateNext,
    canNavigatePrevious,
    currentSectionIndex,
    allSections,

    // Progress stats
    courseProgress,

    // Error handling
    error: courseError,
    refetch: fetchUserProgress
  };
}
