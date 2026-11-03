import { NextResponse } from 'next/server'
import connectDB from '@/lib/connectDB'
import Course from '@/models/Course'
import CourseProgress from '@/models/CourseProgress' // adjust to your model
import { getSessionUserId } from '@/lib/auth/session' // adjust to your file name

const sid = (x: any) => String(x?.id ?? x?._id)
const isPlayableVideo = (m: any) => m?.type === 'video' && m?.url

export async function GET() {
  const userId = await getSessionUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    await connectDB()

    const progressDocs = await CourseProgress.find({ userId }).lean<any[]>()
    if (progressDocs.length === 0) return NextResponse.json({ courses: [] })

    const courses = await Course.find({
      _id: { $in: progressDocs.map((p) => p.courseId) },
    }).lean<any[]>()
    const byId = new Map(courses.map((c) => [String(c._id), c]))

    const result = progressDocs
      .map((p) => {
        const course = byId.get(String(p.courseId))
        if (!course) return null // course was deleted

        let currentChapter: any = null
        let currentSection: any = null
        let currentVideo: any = null

        if (p.currentSection) {
          // Nested structure: chapters > sections
          for (const chapter of course.chapters ?? []) {
            const section = (chapter.sections ?? []).find(
              (s: any) => sid(s) === String(p.currentSection)
            )
            if (section) {
              currentChapter = chapter
              currentSection = section
              currentVideo = (section.learningMaterials ?? []).find(isPlayableVideo) ?? null
              break
            }
          }

          // Flat structure: sections at the top level
          if (!currentSection) {
            currentSection =
              (course.sections ?? []).find((s: any) => sid(s) === String(p.currentSection)) ?? null
            if (currentSection) {
              currentVideo = (currentSection.learningMaterials ?? []).find(isPlayableVideo) ?? null
            }
          }
        }

        const { _id, __v, ...courseData } = course
        return {
          id: String(_id),
          ...courseData,
          progress: p.totalProgress ?? 0,
          currentChapter,
          currentSection,
          currentVideo,
          progressData: {
            currentSection: p.currentSection,
            completedSections: p.completedSections ?? [],
            totalProgress: p.totalProgress ?? 0,
            lastWatchedAt: p.lastWatchedAt,
            currentVideoTime: p.currentVideoTime ?? 0,
            currentVideoUrl: p.currentVideoUrl,
            sectionProgress: p.sectionProgress ?? {},
          },
        }
      })
      .filter(Boolean)
      .sort(
        (a: any, b: any) =>
          new Date(b.progressData.lastWatchedAt ?? 0).getTime() -
          new Date(a.progressData.lastWatchedAt ?? 0).getTime()
      )

    return NextResponse.json({ courses: result })
  } catch (err) {
    console.error('GET /api/student/enrolled-courses failed:', err)
    return NextResponse.json({ error: 'Failed to load courses' }, { status: 500 })
  }
}
