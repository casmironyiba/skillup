'use client'

import { createContext, useContext, type ReactNode } from 'react'
import useCourseLearning from '@/hooks/courses/useCourseLearning'

type CourseLearning = ReturnType<typeof useCourseLearning>

const CourseLearningCtx = createContext<CourseLearning | null>(null)

export function CourseLearningProvider({ courseId, children }: { courseId: string; children: ReactNode }) {
  const value = useCourseLearning(courseId)
  return <CourseLearningCtx.Provider value={value}>{children}</CourseLearningCtx.Provider>
}

export function useCourseLearningContext() {
  const value = useContext(CourseLearningCtx)
  if (!value) throw new Error('useCourseLearningContext must be used inside <CourseLearningProvider>')
  return value
}
