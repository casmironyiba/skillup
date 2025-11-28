import { useCallback, useEffect, useState, useMemo } from 'react'
import {   ISection } from '@/types/user';
import   useUserEnrolledCourses  from '@/hooks/courses/useUserEnrolledCourses';
// import {  useCourseProgressData, useUserEnrolledCourses } from '@/hooks/course';
import { useAuth } from '@/context/AuthContext';

const useCourseProgressDatas = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [currentSectionIndex, setCurrentSectionIndex] = useState<number>(-1);
  
  // Mock user data
  const { user, username } = useAuth();
  console.log(username);
  
  const {
    data: courses,
    isLoading: coursesLoading,
    isError,
    error,
  } = useUserEnrolledCourses(user?.uid);
  //   const {
  //   user,
  //   courses,
  //   error,
  //   isLoading: coursesLoading,
  //   isError,
  //   // userProgress,
  //   currentMaterialId, // Assuming this replaces chapterId
  //   courseId,
  //   // isLoading,
  //   // updateSectionProgress,
  // } = useCourseProgressData();


  console.log(courses);

  // Flatten all sections across all courses and chapters - memoized for performance
  const allSections: ISection[] = useMemo(() => {
    return courses?.flatMap(course => 
      course?.chapters?.flatMap(chapter => chapter.sections) || []
    ) || [];
  }, [courses]);

  const [currentChapter] = useState({ id: 'chapter-1', title: 'Getting Started' });
  const [currentSection, setCurrentSection] = useState<ISection | undefined>();
  const [userProgress, setUserProgress] = useState({});
  const [hasMarkedComplete, setHasMarkedComplete] = useState(false);
  const [courseProgress, setCourseProgress] = useState(15);

  // Set initial current section when sections are loaded
  useEffect(() => {
    if (allSections.length > 0 && !currentSection) {
      setCurrentSection(allSections[0]);
      setCurrentSectionIndex(0);
    }
  }, [allSections, currentSection]);

  // Update current section index when current section changes
  useEffect(() => {
    if (currentSection && allSections.length > 0) {
      const index = allSections.findIndex(section => section.id === currentSection.id);
      setCurrentSectionIndex(index);
    }
  }, [currentSection, allSections]);

  // Mock current material (first video material from current section)
  const currentMaterial = currentSection?.learningMaterials.find((m) => m.type === 'video');

  // Boolean flags for navigation
  const canNavigateNext = currentSectionIndex !== -1 && currentSectionIndex < allSections.length - 1;
  const canNavigatePrevious = currentSectionIndex > 0;

  // Simulate loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const isSectionCompleted = useCallback(() => {
    return currentSection?.isCompleted || false;
  }, [currentSection]);

  const updateSectionProgress = useCallback((chapterId: string, sectionId: string, completed: boolean) => {
    setUserProgress(prev => ({
      ...prev,
      [`${chapterId}-${sectionId}`]: { completed, timestamp: new Date().toISOString() }
    }));

    // Update current section completion status
    if (currentSection?.id === sectionId) {
      setCurrentSection(prev => prev ? { ...prev, isCompleted: completed } : prev);
    }

    // Update overall course progress
    setCourseProgress(prev => Math.min(prev + 10, 100));
  }, [currentSection]);

  const navigateToNextSection = useCallback(() => {
    if (!courses || !currentSection || !canNavigateNext) return;

    const nextIndex = currentSectionIndex + 1;
    if (nextIndex < allSections.length) {
      setCurrentSection(allSections[nextIndex]);
      setCurrentSectionIndex(nextIndex);
      setHasMarkedComplete(false);
    }
  }, [currentSection, currentSectionIndex, canNavigateNext, allSections, courses]);

  const navigateToPreviousSection = useCallback(() => {
    if (!courses || !currentSection || !canNavigatePrevious) return;

    const prevIndex = currentSectionIndex - 1;
    if (prevIndex >= 0) {
      setCurrentSection(allSections[prevIndex]);
      setCurrentSectionIndex(prevIndex);
      setHasMarkedComplete(false);
    }
  }, [currentSection, currentSectionIndex, canNavigatePrevious, allSections, courses]);

  // Navigation functions (alternative approach)
  const goToPrevious = useCallback(() => {
    navigateToPreviousSection();
  }, [navigateToPreviousSection]);

  const goToNext = useCallback(() => {
    navigateToNextSection();
  }, [navigateToNextSection]);

  // Function to navigate to a specific section by ID
  const navigateToSection = useCallback((sectionId: string) => {
    const sectionIndex = allSections.findIndex(section => section.id === sectionId);
    if (sectionIndex !== -1) {
      setCurrentSection(allSections[sectionIndex]);
      setCurrentSectionIndex(sectionIndex);
      setHasMarkedComplete(false);
    }
  }, [allSections]);

  return {
    user,
    courses,
    allSections,
    userProgress,
    currentChapter,
    currentSection,
    currentSectionIndex,
    currentMaterial,
    isLoading: isLoading || coursesLoading,
    error,
    isSectionCompleted,
    updateSectionProgress,
    hasMarkedComplete,
    setHasMarkedComplete,
    navigateToNextSection,
    navigateToPreviousSection,
    navigateToSection,
    goToPrevious,
    goToNext,
    canNavigateNext,
    canNavigatePrevious,
    courseProgress
  };
};

export default useCourseProgressDatas;
