'use client'

import React, { createContext, useContext, useState } from 'react'
import type { ILearningMaterial } from '@/types/user'

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/*                                                                            */
/*  This context keeps the OLD editor shape: a section holds chapters.        */
/*  (The current course model is the other way round: a chapter holds         */
/*  sections, see IChapter / ISection in '@/types/user'.) The types are       */
/*  declared here so the two shapes can't be mixed up by accident.            */
/* -------------------------------------------------------------------------- */

export interface IChapter {
  _id?: string
  id?: string
  title: string
  content?: string
  type: 'Text' | 'Video' | 'Quiz'
  duration?: number
  freePreview?: boolean
  materials: ILearningMaterial[]
  isPublished: boolean
  order: number
}

export interface ISection {
  _id?: string
  id?: string
  title: string
  description?: string
  chapters: IChapter[]
  order?: number
}

export interface ICourseEditorContextType {
  sections: ISection[]
  setSections: (sections: ISection[]) => void

  isChapterModalOpen: boolean
  isSectionModalOpen: boolean
  selectedSectionIndex: number | null
  selectedChapterIndex: number | null
  openChapterModal: (sectionIndex: number | null, chapterIndex: number | null) => void
  closeChapterModal: () => void
  openSectionModal: (sectionIndex: number | null) => void
  closeSectionModal: () => void

  addSection: (section: ISection) => void
  editSection: (index: number, section: ISection) => void
  deleteSection: (index: number) => void
  removeSection: (sectionId: string) => void

  addChapter: (sectionId: string) => void
  editChapter: (sectionIndex: number, chapterIndex: number, chapter: IChapter) => void
  updateChapter: (sectionId: string, chapterIndex: number, chapter: IChapter) => void
  deleteChapter: (sectionIndex: number, chapterIndex: number) => void
  removeChapter: (sectionId: string, chapterIndex: number) => void
  moveChapterUp: (sectionId: string, chapterIndex: number) => void
  moveChapterDown: (sectionId: string, chapterIndex: number) => void
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

// Sections coming from the database carry `_id`; ones made in the editor carry `id`
const sectionIdOf = (section: ISection) => section.id ?? section._id

const renumber = (chapters: IChapter[]): IChapter[] => chapters.map((c, i) => ({ ...c, order: i + 1 }))

const generateChapterId = () => `chapter_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`

// Replace the chapters of one section (found by id) without touching the previous state
const withChapters = (
  sections: ISection[],
  sectionId: string,
  fn: (chapters: IChapter[]) => IChapter[]
): ISection[] =>
  sections.map((section) =>
    sectionIdOf(section) === sectionId ? { ...section, chapters: fn(section.chapters ?? []) } : section
  )

const swap = (chapters: IChapter[], i: number, j: number): IChapter[] => {
  if (i < 0 || j < 0 || i >= chapters.length || j >= chapters.length) return chapters
  const next = [...chapters]
  ;[next[i], next[j]] = [next[j], next[i]]
  return renumber(next)
}

/* -------------------------------------------------------------------------- */
/*  Context                                                                   */
/* -------------------------------------------------------------------------- */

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

  /* ------------------------------- sections ------------------------------- */
  const addSection = (section: ISection) => {
    setSectionsState((prev) => [...prev, section])
  }

  const editSection = (index: number, section: ISection) => {
    setSectionsState((prev) => prev.map((s, i) => (i === index ? section : s)))
  }

  const deleteSection = (index: number) => {
    setSectionsState((prev) => prev.filter((_, i) => i !== index))
  }

  const removeSection = (sectionId: string) => {
    setSectionsState((prev) => prev.filter((section) => sectionIdOf(section) !== sectionId))
  }

  /* ------------------------------- chapters ------------------------------- */
  // Every update below builds new objects. Mutating the previous state in place (push, splice)
  // runs twice in React Strict Mode and would add or remove two chapters at once.
  const addChapter = (sectionId: string) => {
    setSectionsState((prev) =>
      withChapters(prev, sectionId, (chapters) => [
        ...chapters,
        {
          _id: generateChapterId(),
          title: '',
          content: '',
          type: 'Text',
          duration: 0,
          freePreview: false,
          materials: [],
          isPublished: false,
          order: chapters.length + 1,
        },
      ])
    )
  }

  const editChapter = (sectionIndex: number, chapterIndex: number, chapter: IChapter) => {
    setSectionsState((prev) =>
      prev.map((section, i) =>
        i !== sectionIndex
          ? section
          : { ...section, chapters: section.chapters.map((c, j) => (j === chapterIndex ? chapter : c)) }
      )
    )
  }

  const updateChapter = (sectionId: string, chapterIndex: number, chapter: IChapter) => {
    setSectionsState((prev) =>
      withChapters(prev, sectionId, (chapters) => chapters.map((c, j) => (j === chapterIndex ? chapter : c)))
    )
  }

  const deleteChapter = (sectionIndex: number, chapterIndex: number) => {
    setSectionsState((prev) =>
      prev.map((section, i) =>
        i !== sectionIndex
          ? section
          : { ...section, chapters: renumber(section.chapters.filter((_, j) => j !== chapterIndex)) }
      )
    )
  }

  const removeChapter = (sectionId: string, chapterIndex: number) => {
    setSectionsState((prev) =>
      withChapters(prev, sectionId, (chapters) => renumber(chapters.filter((_, j) => j !== chapterIndex)))
    )
  }

  const moveChapterUp = (sectionId: string, chapterIndex: number) => {
    setSectionsState((prev) =>
      withChapters(prev, sectionId, (chapters) => swap(chapters, chapterIndex, chapterIndex - 1))
    )
  }

  const moveChapterDown = (sectionId: string, chapterIndex: number) => {
    setSectionsState((prev) =>
      withChapters(prev, sectionId, (chapters) => swap(chapters, chapterIndex, chapterIndex + 1))
    )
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

