import { useContext } from 'react'
import { CourseEditorContext } from '@/context/CourseEditorContext'

export const useCourseEditor = () => {
  const context = useContext(CourseEditorContext)

  if (!context) {
    throw new Error('useCourseEditor must be used within a CourseEditorProvider')
  }

  return context
}

