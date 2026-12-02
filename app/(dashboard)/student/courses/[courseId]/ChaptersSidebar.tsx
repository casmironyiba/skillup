'use client'
import { useEffect, useState } from 'react'
import { CheckCircle, ChevronDown, ChevronUp, FileText, PlayCircle, Trophy } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { LearnChapter, LearnCourse, LearnSection } from '@/hooks/courses/useCourseLearning'

interface Props {
  course: LearnCourse
  currentSectionId?: string
  onSelectSection: (sectionId: string) => void
  onToggleSection: (chapterId: string, sectionId: string, completed: boolean) => void
}

export default function ChaptersSidebar({ course, currentSectionId, onSelectSection, onToggleSection }: Props) {
  const [expanded, setExpanded] = useState<string[]>([])

  // Keep the chapter that holds the current section open
  useEffect(() => {
    const ch = course.chapters.find(c => c.sections.some(s => s.id === currentSectionId))
    if (ch) setExpanded(prev => (prev.includes(ch.id) ? prev : [...prev, ch.id]))
  }, [course, currentSectionId])

  const toggleChapter = (id: string) =>
    setExpanded(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))

  return (
    <div className="chapters-sidebar">
      <div className="chapters-sidebar__header">
        <h2 className="chapters-sidebar__title">{course.title}</h2>
        <hr className="chapters-sidebar__divider" />
      </div>

      {course.chapters.map((chapter, chapterIndex) => (
        <ChapterBlock
          key={chapter.id}
          chapter={chapter}
          chapterIndex={chapterIndex}
          isOpen={expanded.includes(chapter.id)}
          currentSectionId={currentSectionId}
          onToggle={() => toggleChapter(chapter.id)}
          onSelectSection={onSelectSection}
          onToggleSection={onToggleSection}
        />
      ))}
    </div>
  )
}

function ChapterBlock({
  chapter, chapterIndex, isOpen, currentSectionId, onToggle, onSelectSection, onToggleSection,
}: {
  chapter: LearnChapter
  chapterIndex: number
  isOpen: boolean
  currentSectionId?: string
  onToggle: () => void
  onSelectSection: (sectionId: string) => void
  onToggleSection: (chapterId: string, sectionId: string, completed: boolean) => void
}) {
  const done = chapter.sections.filter(s => s.isCompleted).length

  return (
    <div className="chapters-sidebar__chapter-container">
      <div onClick={onToggle} className="chapters-sidebar__chapter-header">
        <div className="chapters-sidebar__chapter-title-wrapper">
          <p className="chapters-sidebar__chapter-number">Chapter {chapterIndex + 1}</p>
          {isOpen ? <ChevronUp className="chapters-sidebar__chevron" /> : <ChevronDown className="chapters-sidebar__chevron" />}
        </div>
        <h3 className="chapters-sidebar__chapter-title">{chapter.title}</h3>
        <p className="chapters-sidebar__progress-text">
          {done}/{chapter.sections.length} sections completed
        </p>
      </div>
      <hr className="chapters-sidebar__divider" />

      {isOpen && (
        <div className="chapters-sidebar__chapter-content">
          {chapter.sections.map((section, i) => (
            <SectionRow
              key={section.id}
              section={section}
              index={i}
              chapterId={chapter.id}
              isCurrent={section.id === currentSectionId}
              onSelect={onSelectSection}
              onToggle={onToggleSection}
            />
          ))}
        </div>
      )}
      <hr className="chapters-sidebar__divider" />
    </div>
  )
}

function SectionRow({
  section, index, chapterId, isCurrent, onSelect, onToggle,
}: {
  section: LearnSection
  index: number
  chapterId: string
  isCurrent: boolean
  onSelect: (sectionId: string) => void
  onToggle: (chapterId: string, sectionId: string, completed: boolean) => void
}) {
  return (
    <div className="chapters-sidebar__section">
      <div
        onClick={() => onSelect(section.id)}
        className={cn('chapters-sidebar__section-header', { 'chapters-sidebar__material--current': isCurrent })}
      >
        <div className="chapters-sidebar__section-title-wrapper">
          <p className="chapters-sidebar__section-number">Section {index + 1}</p>
          <div
            className="chapters-sidebar__material-check"
            title={section.isCompleted ? 'Mark as not completed' : 'Mark as completed'}
            onClick={e => {
              e.stopPropagation()
              onToggle(chapterId, section.id, !section.isCompleted)
            }}
          >
            {section.isCompleted ? (
              <CheckCircle className="chapters-sidebar__check-icon" />
            ) : (
              <Trophy className="chapters-sidebar__trophy-icon" />
            )}
          </div>
        </div>
        <h4 className="chapters-sidebar__section-title">{section.title}</h4>
      </div>

      {isCurrent && (
        <ul className="chapters-sidebar__materials">
          {section.learningMaterials.map(m => (
            <li key={m.id} className="chapters-sidebar__material">
              <span className="chapters-sidebar__material-title">{m.title}</span>
              {m.type === 'video' ? (
                <PlayCircle className="chapters-sidebar__material-icon" />
              ) : (
                <FileText className="chapters-sidebar__material-icon" />
              )}
            </li>
          ))}
        </ul>
      )}
      <hr className="chapters-sidebar__divider" />
    </div>
  )
}
