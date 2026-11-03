'use client'

import { FC, useEffect, useRef, useState } from 'react'
import { MoveDown, MoveUp, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ILearningMaterial, ISection } from '@/types/user'
import { uploadToCloudinary } from '@/lib/uploadToCloudinary'
import ChapterItem, { IChapterForm } from './ChapterItem'

interface EditorSectionItemProps {
  section: ISection
  index: number
  // Receives an updater so concurrent changes (typing + upload progress) never overwrite each other
  onChange: (updater: (prev: ISection) => ISection) => void
  courseId?: string // used for the Cloudinary folder name
  onRemove?: () => void
  onMoveUp?: () => void
  onMoveDown?: () => void
  canMoveUp?: boolean
  canMoveDown?: boolean
}

// ChapterItem edits a lesson in its own form shape; these map it to/from ILearningMaterial
const TYPE_TO_FORM: Record<ILearningMaterial['type'], IChapterForm['type']> = {
  video: 'Video',
  quiz: 'Quiz',
  document: 'Text',
  assignment: 'Text',
}
const FORM_TO_TYPE: Record<IChapterForm['type'], ILearningMaterial['type']> = {
  Video: 'video',
  Quiz: 'quiz',
  Text: 'document',
}

const toForm = (m: ILearningMaterial): IChapterForm => ({
  chapterId: m.id,
  title: m.title,
  type: TYPE_TO_FORM[m.type],
  content: m.content,
  video: m.type === 'video' ? m.url : undefined,
  duration: m.duration,
  preview: m.preview,
})

const fromForm = (form: IChapterForm, original: ILearningMaterial): Partial<ILearningMaterial> => ({
  title: form.title,
  // keep 'assignment' vs 'document' unless the instructor really changed the kind
  type: TYPE_TO_FORM[original.type] === form.type ? original.type : FORM_TO_TYPE[form.type],
  content: form.content,
  url: typeof form.video === 'string' ? form.video : original.url,
  duration: form.duration,
  preview: form.preview,
})

const renumber = (items: ILearningMaterial[]) => items.map((m, i) => ({ ...m, order: i + 1 }))

type UploadState = { progress: number; error?: string }

const EditorSectionItem: FC<EditorSectionItemProps> = ({
  section,
  index,
  onChange,
  courseId,
  onRemove,
  onMoveUp,
  onMoveDown,
  canMoveUp = true,
  canMoveDown = true,
}) => {
  const materials = section.learningMaterials ?? []

  const [uploads, setUploads] = useState<Record<string, UploadState>>({})
  const controllers = useRef<Map<string, AbortController>>(new Map())

  // Cancel running uploads when this section goes away (removed, or its chapter removed)
  useEffect(() => {
    const map = controllers.current
    return () => {
      map.forEach((controller) => controller.abort())
      map.clear()
    }
  }, [])

  const clearUpload = (id: string) =>
    setUploads((prev) => {
      const { [id]: _removed, ...rest } = prev
      return rest
    })

  const patchMaterials = (fn: (items: ILearningMaterial[]) => ILearningMaterial[]) =>
    onChange((prev) => ({ ...prev, learningMaterials: renumber(fn(prev.learningMaterials ?? [])) }))

  const updateMaterial = (id: string, patch: Partial<ILearningMaterial>) =>
    patchMaterials((items) => items.map((m) => (m.id === id ? { ...m, ...patch } : m)))

  const addMaterial = () =>
    patchMaterials((items) => [
      ...items,
      { id: crypto.randomUUID(), title: '', type: 'document', content: '', order: items.length + 1 },
    ])

  const removeMaterial = (id: string) => {
    controllers.current.get(id)?.abort()
    clearUpload(id)
    patchMaterials((items) => items.filter((m) => m.id !== id))
  }

  const moveMaterial = (i: number, direction: 'up' | 'down') =>
    patchMaterials((items) => {
      const j = direction === 'up' ? i - 1 : i + 1
      if (j < 0 || j >= items.length) return items
      const next = [...items]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })

  const startUpload = async (materialId: string, file: File) => {
    controllers.current.get(materialId)?.abort()
    const controller = new AbortController()
    controllers.current.set(materialId, controller)
    setUploads((prev) => ({ ...prev, [materialId]: { progress: 0 } }))

    try {
      const url = await uploadToCloudinary(
        file,
        `courses/${courseId ?? 'new'}/materials`,
        (loaded) =>
          setUploads((prev) => ({
            ...prev,
            [materialId]: { progress: Math.min(100, (loaded / file.size) * 100) },
          })),
        controller.signal
      )
      updateMaterial(materialId, { url, fileName: file.name, fileSize: file.size, fileType: file.type })
      clearUpload(materialId)
    } catch (err: any) {
      if (err?.name === 'AbortError') clearUpload(materialId)
      else setUploads((prev) => ({ ...prev, [materialId]: { progress: 0, error: err?.message ?? 'Upload failed' } }))
    } finally {
      if (controllers.current.get(materialId) === controller) controllers.current.delete(materialId)
    }
  }

  const handleFormChange = (material: ILearningMaterial, form: IChapterForm) => {
    // A newly picked video arrives as a File: upload it now and store only the URL
    if (form.video instanceof File) startUpload(material.id, form.video)
    updateMaterial(material.id, fromForm(form, material))
  }

  return (
    <div className="mb-6 rounded-lg border p-4">
      {/* Section header */}
      <div className="mb-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-md font-semibold">Section {index + 1}</h3>
          <div className="flex items-center gap-2">
            {onMoveUp && (
              <Button type="button" size="sm" variant="ghost" onClick={onMoveUp} disabled={!canMoveUp} aria-label="Move section up">
                <MoveUp className="w-4 h-4" />
              </Button>
            )}
            {onMoveDown && (
              <Button type="button" size="sm" variant="ghost" onClick={onMoveDown} disabled={!canMoveDown} aria-label="Move section down">
                <MoveDown className="w-4 h-4" />
              </Button>
            )}
            {onRemove && (
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => {
                  if (confirm('Delete this section and all its lessons?')) onRemove()
                }}
                aria-label="Remove section"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>

        <Input
          value={section.title}
          onChange={(e) => {
            const title = e.target.value
            onChange((prev) => ({ ...prev, title }))
          }}
          placeholder="Section title"
          required
        />
        <Textarea
          value={section.description ?? ''}
          onChange={(e) => {
            const description = e.target.value
            onChange((prev) => ({ ...prev, description }))
          }}
          placeholder="Section description (optional)"
          className="resize-none"
        />
      </div>

      {/* Lessons */}
      {materials.map((material, i) => {
        const upload = uploads[material.id]
        return (
          <div key={material.id}>
            <ChapterItem
              chapter={toForm(material)}
              chapterIndex={i}
              moveUp={() => moveMaterial(i, 'up')}
              moveDown={() => moveMaterial(i, 'down')}
              canMoveUp={i > 0}
              canMoveDown={i < materials.length - 1}
              onChange={(form) => handleFormChange(material, form)}
              onRemove={() => removeMaterial(material.id)}
            />
            {upload && (
              <div className="-mt-2 mb-4 text-xs">
                {upload.error ? (
                  <p className="text-red-600">Upload failed: {upload.error}</p>
                ) : (
                  <p className="text-gray-600">
                    Uploading video… {Math.round(upload.progress)}%{' '}
                    <button
                      type="button"
                      className="ml-2 text-red-600 hover:underline"
                      onClick={() => {
                        controllers.current.get(material.id)?.abort()
                        clearUpload(material.id)
                      }}
                    >
                      Cancel
                    </button>
                  </p>
                )}
              </div>
            )}
          </div>
        )
      })}

      <Button type="button" onClick={addMaterial} variant="outline" className="mt-2">
        Add Lesson
      </Button>
    </div>
  )
}

export default EditorSectionItem

// 'use client'
// import { FC } from 'react'
// import ChapterItem from './ChapterItem'
// import { useCourseEditor } from '@/hooks/useCourseEditor'
// import { Button } from '@/components/ui/button'
// import { IChapter, ISection } from '@/types/user'
// // import type { ISection, IChapter } from '@/hooks/useCourseEditor'
//
// interface EditorSectionItemProps {
//   section: ISection
//   index: number
// }
//
// const EditorSectionItem: FC<EditorSectionItemProps> = ({ section, index }) => {
//   const {
//     addChapter,
//     removeChapter,
//     moveChapterUp,
//     moveChapterDown,
//     updateChapter
//   } = useCourseEditor()
//
//   const handleAddChapter = () => {
//     addChapter(section.id)
//   }
//
//   const handleChapterChange = (
//     chapterIndex: number,
//     updatedChapter: IChapter
//   ) => {
//     updateChapter(section.id, chapterIndex, updatedChapter)
//   }
//
//   const handleRemoveChapter = (chapterIndex: number) => {
//     removeChapter(section.id, chapterIndex)
//   }
//
//   return (
//     <div className="mb-8">
//       <div className="mb-4">
//         <h2 className="text-lg font-semibold mb-2">Section {index + 1}: {section.title}</h2>
//         {section.description && (
//           <p className="text-sm text-gray-600 mb-3">{section.description}</p>
//         )}
//       </div>
//       {section.chapters.map((chapter, chapterIndex) => (
//         <ChapterItem
//           key={chapter.chapterId}
//           chapter={chapter}
//           chapterIndex={chapterIndex}
//           sectionId={section.sectionId}
//           moveUp={() => moveChapterUp(section.sectionId, chapterIndex)}
//           moveDown={() => moveChapterDown(section.sectionId, chapterIndex)}
//           onChange={(updatedChapter) =>
//             handleChapterChange(chapterIndex, updatedChapter)
//           }
//           onRemove={() => handleRemoveChapter(chapterIndex)}
//         />
//       ))}
//       <Button type="button" onClick={handleAddChapter} className="mt-4">
//         Add Chapter
//       </Button>
//     </div>
//   )
// }
//
// export default EditorSectionItem
//
