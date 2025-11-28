'use client'
import { FC } from 'react'
import ChapterItem from './ChapterItem'
import { useCourseEditor } from '@/hooks/useCourseEditor'
import { Button } from '@/components/ui/button'
// import type { ISection, IChapter } from '@/hooks/useCourseEditor'

interface EditorSectionItemProps {
  section: ISection
  index: number
}

const EditorSectionItem: FC<EditorSectionItemProps> = ({ section, index }) => {
  const {
    addChapter,
    removeChapter,
    moveChapterUp,
    moveChapterDown,
    updateChapter
  } = useCourseEditor()

  const handleAddChapter = () => {
    addChapter(section.sectionId)
  }

  const handleChapterChange = (
    chapterIndex: number,
    updatedChapter: IChapter
  ) => {
    updateChapter(section.sectionId, chapterIndex, updatedChapter)
  }

  const handleRemoveChapter = (chapterIndex: number) => {
    removeChapter(section.sectionId, chapterIndex)
  }

  return (
    <div className="mb-8">
      <div className="mb-4">
        <h2 className="text-lg font-semibold mb-2">Section {index + 1}: {section.sectionTitle}</h2>
        {section.sectionDescription && (
          <p className="text-sm text-gray-600 mb-3">{section.sectionDescription}</p>
        )}
      </div>
      {section.chapters.map((chapter, chapterIndex) => (
        <ChapterItem
          key={chapter.chapterId}
          chapter={chapter}
          chapterIndex={chapterIndex}
          sectionId={section.sectionId}
          moveUp={() => moveChapterUp(section.sectionId, chapterIndex)}
          moveDown={() => moveChapterDown(section.sectionId, chapterIndex)}
          onChange={(updatedChapter) =>
            handleChapterChange(chapterIndex, updatedChapter)
          }
          onRemove={() => handleRemoveChapter(chapterIndex)}
        />
      ))}
      <Button type="button" onClick={handleAddChapter} className="mt-4">
        Add Chapter
      </Button>
    </div>
  )
}

export default EditorSectionItem

