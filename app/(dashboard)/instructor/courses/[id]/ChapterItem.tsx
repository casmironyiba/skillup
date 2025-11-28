'use client'
import { FC, ChangeEvent } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { MoveUp, MoveDown, Trash2 } from 'lucide-react'
import  Checkbox  from '@/components/ui/checkbox'
import { Select } from '@/components/ui/select'
import {
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue
} from '@/components/ui/select'
// import type { IChapter } from '@/hooks/useCourseEditor'

interface ChapterItemProps {
  chapter: IChapter
  chapterIndex: number
  sectionId: string
  moveUp: () => void
  moveDown: () => void
  onChange: (updatedChapter: IChapter) => void
  onRemove: () => void
}

const ChapterItem: FC<ChapterItemProps> = ({
  chapter,
  chapterIndex,
  moveUp,
  moveDown,
  onChange,
  onRemove
}) => {
  const handleInputChange = (field: keyof IChapter, value: any) => {
    onChange({ ...chapter, [field]: value })
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleInputChange('video', file)
    }
  }

  return (
    <div className="border rounded p-4 mb-4 space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-md font-medium">Chapter {chapterIndex + 1}</h3>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={moveUp}>
            <MoveUp className="w-4 h-4" />
          </Button>
          <Button size="sm" variant="ghost" onClick={moveDown}>
            <MoveDown className="w-4 h-4" />
          </Button>
          <Button size="sm" variant="destructive" onClick={onRemove}>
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
          value={chapter.content}
          onChange={(e) => handleInputChange('content', e.target.value)}
          placeholder={
            chapter.type === 'Quiz' ? 'Enter quiz instructions...' : 'Content...'
          }
          className="resize-none"
          required
        />
      )}

      {chapter.type === 'Video' && (
        <div className="space-y-2">
          <Input
            type="file"
            accept="video/*"
            onChange={handleFileChange}
          />
          {chapter.video && typeof chapter.video === 'string' && (
            <video controls className="w-full max-h-60 rounded">
              <source src={chapter.video} type="video/mp4" />
            </video>
          )}
        </div>
      )}

      <Input
        type="number"
        value={chapter.duration?.toString() || ''}
        onChange={(e) => handleInputChange('duration', Number(e.target.value) || 0)}
        placeholder="Duration (in minutes)"
        min="0"
      />

      <div className="flex items-center space-x-2">
        <Checkbox
          checked={chapter.freePreview ?? false}
          onCheckedChange={(checked:any) =>
            handleInputChange('freePreview', Boolean(checked))
          }
          id={`free-preview-${chapter.chapterId}`}
        />
        <label
          htmlFor={`free-preview-${chapter.chapterId}`}
          className="text-sm cursor-pointer"
        >
          Enable free preview
        </label>
      </div>
    </div>
  )
}

export default ChapterItem;
