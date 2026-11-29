import Course from './CourseLearninView'

export default async function ChapterPage({
  params,
}: {
  params: Promise<{ courseId: string; chapterId: string }>
}) {
  const { courseId } = await params
  return <Course courseId={courseId} />
}
