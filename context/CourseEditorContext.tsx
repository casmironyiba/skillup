'use client'

import { isLeapYear } from 'date-fns'
import React, { createContext, useContext, useState } from 'react'

export const CourseEditorContext = createContext<ICourseEditorContextType | undefined>(undefined)

export const CourseEditorProvider = ({ children }: { children: React.ReactNode }) => {
  const [sections, setSectionsState] = useState<ISection[]>([])
  const [isChapterModalOpen, setIsChapterModalOpen] = useState(false)
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false)
  const [selectedSectionIndex, setSelectedSectionIndex] = useState<number | null>(null)
  const [selectedChapterIndex, setSelectedChapterIndex] = useState<number | null>(null)

  const setSections = (newSections: ISection[]) => setSectionsState(newSections)

  const openChapterModal = (sectionIndex: number | null, chapterIndex: number | null) => {
    setIsChapterModalOpen(true)
    setSelectedSectionIndex(sectionIndex)
    setSelectedChapterIndex(chapterIndex)
  }

  const closeChapterModal = () => {
    setIsChapterModalOpen(false)
    setSelectedSectionIndex(null)
    setSelectedChapterIndex(null)
  }

  const openSectionModal = (sectionIndex: number | null) => {
    setIsSectionModalOpen(true)
    setSelectedSectionIndex(sectionIndex)
  }

  const closeSectionModal = () => {
    setIsSectionModalOpen(false)
    setSelectedSectionIndex(null)
  }

  const addSection = (section: ISection) => {
    setSectionsState(prev => [...prev, section])
  }

  const editSection = (index: number, section: ISection) => {
    setSectionsState(prev => {
      const updated = [...prev]
      updated[index] = section
      return updated
    })
  }

  const deleteSection = (index: number) => {
    setSectionsState(prev => prev.filter((_, i) => i !== index))
  }

  const removeSection = (sectionId: string) => {
    setSectionsState(prev => prev.filter(section => section.id !== sectionId))
  }

  // Generate a unique chapter ID
  const generateChapterId = () => {
    return `chapter_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  const addChapter = (sectionId: string) => {
    setSectionsState(prev => {
      const updated = [...prev]
      const sectionIndex = updated.findIndex(s => s.id === sectionId)
      if (sectionIndex !== -1) {
        const newChapter: IChapter = {
          id: generateChapterId(),
          title: '',
          content: '',
          type: 'Text',
          duration: 0,
          freePreview: false,
          materials:[],
          isPublished:false,
          order: updated[sectionIndex].chapters.length + 1
        }
        updated[sectionIndex].chapters.push(newChapter)
      }
      return updated
    })
  }

  const editChapter = (sectionIndex: number, chapterIndex: number, chapter: IChapter) => {
    setSectionsState(prev => {
      const updated = [...prev]
      updated[sectionIndex].chapters[chapterIndex] = chapter
      return updated
    })
  }

  const updateChapter = (sectionId: string, chapterIndex: number, chapter: IChapter) => {
    setSectionsState(prev => {
      const updated = [...prev]
      const sectionIndex = updated.findIndex(s => s.id === sectionId)
      if (sectionIndex !== -1) {
        updated[sectionIndex].chapters[chapterIndex] = chapter
      }
      return updated
    })
  }

  const deleteChapter = (sectionIndex: number, chapterIndex: number) => {
    setSectionsState(prev => {
      const updated = [...prev]
      updated[sectionIndex].chapters.splice(chapterIndex, 1)
      return updated
    })
  }

  const removeChapter = (sectionId: string, chapterIndex: number) => {
    setSectionsState(prev => {
      const updated = [...prev]
      const sectionIndex = updated.findIndex(s => s.id === sectionId)
      if (sectionIndex !== -1) {
        updated[sectionIndex].chapters.splice(chapterIndex, 1)
      }
      return updated
    })
  }

  const moveChapterUp = (sectionId: string, chapterIndex: number) => {
    setSectionsState(prev => {
      const updated = [...prev]
      const sectionIndex = updated.findIndex(s => s.id === sectionId)
      if (sectionIndex !== -1 && chapterIndex > 0) {
        const chapters = [...updated[sectionIndex].chapters]
        const temp = chapters[chapterIndex - 1]
        chapters[chapterIndex - 1] = chapters[chapterIndex]
        chapters[chapterIndex] = temp
        updated[sectionIndex].chapters = chapters
      }
      return updated
    })
  }

  const moveChapterDown = (sectionId: string, chapterIndex: number) => {
    setSectionsState(prev => {
      const updated = [...prev]
      const sectionIndex = updated.findIndex(s => s.id === sectionId)
      if (sectionIndex !== -1) {
        const chapters = [...updated[sectionIndex].chapters]
        if (chapterIndex < chapters.length - 1) {
          const temp = chapters[chapterIndex + 1]
          chapters[chapterIndex + 1] = chapters[chapterIndex]
          chapters[chapterIndex] = temp
          updated[sectionIndex].chapters = chapters
        }
      }
      return updated
    })
  }

  return (
    <CourseEditorContext.Provider
      value={{
        sections,
        setSections,
        openChapterModal,
        closeChapterModal,
        openSectionModal,
        closeSectionModal,
        addSection,
        editSection,
        deleteSection,
        removeSection,
        addChapter,
        editChapter,
        deleteChapter,
        removeChapter,
        updateChapter,
        moveChapterUp,
        moveChapterDown,
        isChapterModalOpen,
        isSectionModalOpen,
        selectedSectionIndex,
        selectedChapterIndex,
      }}
    >
      {children}
    </CourseEditorContext.Provider>
  )
}

export const useCourseEditor = () => {
  const context = useContext(CourseEditorContext)
  if (!context) {
    throw new Error('useCourseEditor must be used within CourseEditorProvider')
  }
  return context
}

// Export types for use in other components
export type { ISection, IChapter }

