'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export interface LearnMaterial {
  id: string
  title: string
  type: string
  url: string
  content: string
  fileName: string
  fileSize: number
}
export interface LearnSection {
  id: string
  title: string
  duration: number
  isCompleted: boolean
  watchTime: number
  learningMaterials: LearnMaterial[]
}
export interface LearnChapter {
  id: string
  title: string
  sections: LearnSection[]
}
export interface LearnCourse {
  id: string
  title: string
  description: string
  instructorName: string
  rating: number | null
  students: number
  level: string
  duration: number
  chapters: LearnChapter[]
}

const withCompletion = (course: LearnCourse, sectionId: string, completed: boolean): LearnCourse => ({
  ...course,
  chapters: course.chapters.map(ch => ({
    ...ch,
    sections: ch.sections.map(s => (s.id === sectionId ? { ...s, isCompleted: completed } : s)),
  })),
})

export default function useCourseLearning(courseId?: string) {
  const [course, setCourse] = useState<LearnCourse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [unauthorized, setUnauthorized] = useState(false)
  const [currentSectionId, setCurrentSectionId] = useState<string | null>(null)
  const [hasMarkedComplete, setHasMarkedComplete] = useState(false)
  const watchTimes = useRef<Record<string, number>>({})

  useEffect(() => {
    if (!courseId) {
      setIsLoading(false)
      return
    }
    const controller = new AbortController()
    setIsLoading(true)
    setError(null)
    setUnauthorized(false)

    ;(async () => {
      try {
        const res = await fetch(`/api/courses/${courseId}/learn`, { signal: controller.signal })
        const data = await res.json().catch(() => null)
        if (res.status === 401) {
          setUnauthorized(true)
          return
        }
        if (!res.ok || !data?.course) throw new Error(data?.error ?? 'Failed to load course')

        const loaded: LearnCourse = data.course
        const ids = loaded.chapters.flatMap(ch => ch.sections.map(s => s.id))
        const last: string | null = data.progress?.lastSectionId ?? null
        setCourse(loaded)
        setCurrentSectionId(last && ids.includes(last) ? last : ids[0] ?? null)
      } catch (e: any) {
        if (e?.name !== 'AbortError') setError(e?.message ?? 'Failed to load course')
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    })()

    return () => controller.abort()
  }, [courseId])

  const allSections = useMemo(() => course?.chapters.flatMap(ch => ch.sections) ?? [], [course])
  const currentSectionIndex = allSections.findIndex(s => s.id === currentSectionId)
  const currentSection = currentSectionIndex >= 0 ? allSections[currentSectionIndex] : undefined
  const currentChapter = course?.chapters.find(ch => ch.sections.some(s => s.id === currentSectionId))
  const currentMaterial = currentSection?.learningMaterials.find(m => m.type === 'video')

  const totalCount = allSections.length
  const completedCount = allSections.filter(s => s.isCompleted).length
  const courseProgress = totalCount ? Math.round((completedCount / totalCount) * 100) : 0

  const canNavigateNext = currentSectionIndex >= 0 && currentSectionIndex < totalCount - 1
  const canNavigatePrevious = currentSectionIndex > 0

  const persist = useCallback(
    async (sectionId: string, body: Record<string, unknown> = {}) => {
      if (!courseId) return false
      try {
        const res = await fetch(`/api/courses/${courseId}/progress`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sectionId, ...body }),
        })
        return res.ok
      } catch {
        return false
      }
    },
    [courseId]
  )

  const updateSectionProgress = useCallback(
    async (_chapterId: string, sectionId: string, completed: boolean) => {
      setCourse(prev => (prev ? withCompletion(prev, sectionId, completed) : prev)) // optimistic
      const ok = await persist(sectionId, { completed })
      if (!ok) setCourse(prev => (prev ? withCompletion(prev, sectionId, !completed) : prev))
    },
    [persist]
  )

  const navigateToSection = useCallback(
    (sectionId: string) => {
      if (!allSections.some(s => s.id === sectionId)) return
      setCurrentSectionId(sectionId)
      setHasMarkedComplete(false)
      void persist(sectionId) // remembers where the student left off
    },
    [allSections, persist]
  )

  const navigateToNextSection = useCallback(() => {
    if (canNavigateNext) navigateToSection(allSections[currentSectionIndex + 1].id)
  }, [canNavigateNext, allSections, currentSectionIndex, navigateToSection])

  const navigateToPreviousSection = useCallback(() => {
    if (canNavigatePrevious) navigateToSection(allSections[currentSectionIndex - 1].id)
  }, [canNavigatePrevious, allSections, currentSectionIndex, navigateToSection])

  const isSectionCompleted = useCallback(() => !!currentSection?.isCompleted, [currentSection])

  // The player reports saved positions here so coming back to a section in the same visit resumes correctly
  const recordWatchTime = useCallback((sectionId: string, seconds: number) => {
    watchTimes.current[sectionId] = seconds
  }, [])
  const getResumeTime = useCallback(
    (sectionId: string) =>
      watchTimes.current[sectionId] ?? allSections.find(s => s.id === sectionId)?.watchTime ?? 0,
    [allSections]
  )

  return {
    course,
    allSections,
    currentChapter,
    currentSection,
    currentSectionIndex,
    currentMaterial,
    isLoading,
    error,
    unauthorized,
    isSectionCompleted,
    updateSectionProgress,
    hasMarkedComplete,
    setHasMarkedComplete,
    navigateToNextSection,
    navigateToPreviousSection,
    navigateToSection,
    canNavigateNext,
    canNavigatePrevious,
    courseProgress,
    completedCount,
    totalCount,
    getResumeTime,
    recordWatchTime,
  }
}
