'use client'
import { FC, ChangeEvent, useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { MoveUp, MoveDown, Trash2 } from 'lucide-react'
import Checkbox from '@/components/ui/checkbox'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select'

export interface IChapterForm {
  chapterId?: string
  title: string
  type: 'Text' | 'Video' | 'Quiz'
  content?: string
  video?: File | string // File = just picked, string = already uploaded URL
  duration?: number
  preview?: string
}

interface ChapterItemProps {
  chapter: IChapterForm
  chapterIndex: number
  moveUp: () => void
  moveDown: () => void
  onChange: (updatedChapter: IChapterForm) => void
  onRemove: () => void
  canMoveUp?: boolean
  canMoveDown?: boolean
}

const ChapterItem: FC<ChapterItemProps> = ({
  chapter,
  chapterIndex,
  moveUp,
  moveDown,
  onChange,
  onRemove,
  canMoveUp = true,
  canMoveDown = true,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [fileError, setFileError] = useState('')

  // Preview a newly picked file, or show the saved URL
  useEffect(() => {
    if (chapter.video instanceof File) {
      const url = URL.createObjectURL(chapter.video)
      setPreviewUrl(url)
      return () => URL.revokeObjectURL(url)
    }
    setPreviewUrl(typeof chapter.video === 'string' ? chapter.video : null)
  }, [chapter.video])

  const handleInputChange = <K extends keyof IChapterForm>(field: K, value: IChapterForm[K]) => {
    onChange({ ...chapter, [field]: value })
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('video/')) {
      setFileError('Please choose a video file.')
      return
    }
    setFileError('')
    handleInputChange('video', file)
  }

  const checkboxId = `free-preview-${chapter.chapterId ?? chapterIndex}`

  return (
    <div className="border rounded p-4 mb-4 space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-md font-medium">Chapter {chapterIndex + 1}</h3>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={moveUp} disabled={!canMoveUp} aria-label="Move chapter up">
            <MoveUp className="w-4 h-4" />
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={moveDown} disabled={!canMoveDown} aria-label="Move chapter down">
            <MoveDown className="w-4 h-4" />
          </Button>
          <Button type="button" size="sm" variant="destructive" onClick={onRemove} aria-label="Remove chapter">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Input
        value={chapter.title}
        onChange={(e) => handleInputChange('title', e.target.value)}
        placeholder="Chapter Title"
        required
      />

      <Select
        value={chapter.type}
        onValueChange={(value: 'Text' | 'Video' | 'Quiz') => handleInputChange('type', value)}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select Chapter Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="Text">Text</SelectItem>
          <SelectItem value="Video">Video</SelectItem>
          <SelectItem value="Quiz">Quiz</SelectItem>
        </SelectContent>
      </Select>

      {(chapter.type === 'Text' || chapter.type === 'Quiz') && (
        <Textarea
          value={chapter.content ?? ''}
          onChange={(e) => handleInputChange('content', e.target.value)}
          placeholder={chapter.type === 'Quiz' ? 'Enter quiz instructions...' : 'Content...'}
          className="resize-none"
          required
        />
      )}

      {chapter.type === 'Video' && (
        <div className="space-y-2">
          <Input type="file" accept="video/*" onChange={handleFileChange} />
          {fileError && <p className="text-sm text-red-600">{fileError}</p>}
          {chapter.video instanceof File && (
            <p className="text-xs text-gray-500">
              Selected: {chapter.video.name} ({(chapter.video.size / 1024 / 1024).toFixed(1)} MB)
            </p>
          )}
          {previewUrl && (
            <video key={previewUrl} controls src={previewUrl} className="w-full max-h-60 rounded" />
          )}
        </div>
      )}

      <Input
        type="number"
        value={chapter.duration ?? ''}
        onChange={(e) =>
          handleInputChange(
            'duration',
            e.target.value === '' ? undefined : Math.max(0, Number(e.target.value))
          )
        }
        placeholder="Duration (in minutes)"
        min="0"
      />

      <div className="flex items-center space-x-2">
        <Checkbox
          checked={chapter.freePreview ?? false}
          onCheckedChange={(checked: any) => handleInputChange('freePreview', Boolean(checked))}
          id={checkboxId}
        />
        <label htmlFor={checkboxId} className="text-sm cursor-pointer">
          Enable free preview
        </label>
      </div>
    </div>
  )
}

export default ChapterItem
