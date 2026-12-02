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
    const progressByCourse = new Map(progressDocs.map((p) => [String(p.courseId), p]))

    // Enrolled via the course, OR has progress (covers older records)
    const courses = await Course.find({
      $or: [
        { enrolledStudents: userId },
        { _id: { $in: progressDocs.map((p) => p.courseId) } },
      ],
    }).lean<any[]>()

    const result = courses
      .map((course) => {
        const p = progressByCourse.get(String(course._id)) ?? {}

        let currentChapter: any = null
        let currentSection: any = null
        let currentVideo: any = null

        if (p.currentSection) {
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


