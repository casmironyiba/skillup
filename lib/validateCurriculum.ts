import { IChapter } from '@/types/user'

// Returns the first problem found, or null if the curriculum is complete.
// Your Mongoose schema requires every chapter, section and lesson to have a title,
// so these are the errors that would otherwise come back after the files uploaded.
export function validateCurriculum(chapters: IChapter[]): string | null {
  for (const [ci, chapter] of chapters.entries()) {
    const c = `Chapter ${ci + 1}`
    if (!chapter.title?.trim()) return `${c} needs a title`

    for (const [si, section] of (chapter.sections ?? []).entries()) {
      const s = `${c}, Section ${si + 1}`
      if (!section.title?.trim()) return `${s} needs a title`

      for (const [li, m] of (section.learningMaterials ?? []).entries()) {
        const l = `${s}, Lesson ${li + 1}`
        if (!m.title?.trim()) return `${l} needs a title`
        if ((m.type === 'video' || m.type === 'document') && !m.url) {
          return `${l} needs an uploaded file`
        }
        if ((m.type === 'quiz' || m.type === 'assignment') && !m.content?.trim() && !m.url) {
          return `${l} needs content or a link`
        }
      }
    }
  }
  return null
}
