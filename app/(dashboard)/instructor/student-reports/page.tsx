import CourseStudentReportDashboard from './CourseStudentReport'

export default async function StudentReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string }>
}) {
  const { course } = await searchParams
  return <CourseStudentReportDashboard initialCourseId={course} />
}
