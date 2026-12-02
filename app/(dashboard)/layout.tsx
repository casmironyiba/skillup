'use client'

import React, { useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { usePathname, useRouter } from 'next/navigation'
import { PageLoader } from '@/components/ui/loader'
import { cn } from '@/lib/utils'
import AppSidebar from '@/components/AppSidebar'
import { SidebarProvider } from '@/components/ui/sidebar'
import ChaptersSidebar from './student/courses/[courseId]/ChaptersSidebar'
import Navbar from '@/components/navbar/Navbar'
import { CourseLearningProvider, useCourseLearningContext } from '@/components/course/CourseLearningContext'

// Reads the shared course state and hands the sidebar what it needs
function CourseSidebarSlot() {
  const { course, currentSection, navigateToSection, updateSectionProgress } = useCourseLearningContext()
  if (!course) return null
  return (
    <ChaptersSidebar
      course={course}
      currentSectionId={currentSection?.id}
      onSelectSection={navigateToSection}
      onToggleSection={updateSectionProgress}
    />
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isVerified, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  // Derived from the URL: no state or effect needed
  const match = pathname.match(/^\/student\/courses\/([^/]+)(?:\/chapters\/[^/]+)?$/)
  const isCoursePage = !!match
  const courseId = match?.[1] ?? null

  useEffect(() => {
    if (loading) return
    if (!user) router.replace('/signin/email')
    else if (!isVerified) router.replace('/emailverify')
  }, [user, isVerified, loading, router])

  if (loading || !user || !isVerified) {
    return <PageLoader />
  }

  const content = (
    <div className="dashboard__content">
      {courseId && <CourseSidebarSlot />}
      <div
        className={cn('dashboard__main', isCoursePage && 'dashboard__main--not-course')}
        style={{ height: '100vh' }}
      >
        <Navbar isCoursePage={isCoursePage} />
        <main className="dashboard__body">{children}</main>
      </div>
    </div>
  )

  return (
    <SidebarProvider>
      <div className="dashboard">
        <AppSidebar />
        {courseId ? (
          // key resets the course state when the student opens a different course
          <CourseLearningProvider key={courseId} courseId={courseId}>
            {content}
          </CourseLearningProvider>
        ) : (
          content
        )}
      </div>
    </SidebarProvider>
  )
}

