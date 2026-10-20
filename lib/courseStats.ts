import { ICourse } from '@/types/user'

/** Chapter, section and total-duration (seconds) counts for a course. */
export function getCourseStats(course: Pick<ICourse, 'chapters'>) {
  const chapters = course.chapters ?? []
  let sections = 0
  let seconds = 0
  for (const chapter of chapters) {
    for (const section of chapter.sections ?? []) {
      sections += 1
      seconds += section.duration || 0
    }
  }
  return { chapters: chapters.length, sections, seconds }
}

export function formatDuration(seconds: number) {
  if (!seconds || seconds <= 0) return '0m'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 0) return `${hours}h ${minutes}m`
  return minutes > 0 ? `${minutes}m` : '<1m'
}

/** Enrollment records have been matched by userId in some places and by email in others. */
export function isUserEnrolled(
  course: Pick<ICourse, 'enrolledStudents'>,
  user?: { uid?: string; email?: string | null } | null
) {
  if (!user) return false
  return (course.enrolledStudents ?? []).some(
    (s: any) => (!!user.uid && s.userId === user.uid) || (!!user.email && s.studentEmail === user.email)
  )
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
