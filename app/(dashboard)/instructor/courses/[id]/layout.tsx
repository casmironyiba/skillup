import { CourseEditorProvider } from '@/context/CourseEditorContext'

export default function Layout({ children }: { children: React.ReactNode }) {
  return <CourseEditorProvider>{children}</CourseEditorProvider>
}

