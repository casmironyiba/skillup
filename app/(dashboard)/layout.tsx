'use client'

import React, { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { usePathname, useRouter } from 'next/navigation'
import {PageLoader} from '@/components/ui/loader'
import { cn } from "@/lib/utils";
import AppSidebar from '@/components/AppSidebar'
import { SidebarProvider } from '@/components/ui/sidebar'
import ChaptersSidebar from "./student/courses/[courseId]/ChaptersSidebar";
import Navbar from '@/components/navbar/Navbar'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isVerified, loading,userType } = useAuth()
  // console.log(user.email)
  const router = useRouter()

  const pathname = usePathname();
  const [courseId, setCourseId] = useState<string | null>(null);
  const isCoursePage = /^\/student\/courses\/[^\/]+(?:\/chapters\/[^\/]+)?$/.test(
    pathname
  );

  useEffect(() => {
    if (isCoursePage) {
      const match = pathname.match(/\/student\/courses\/([^\/]+)/);
      setCourseId(match ? match[1] : null);
    } else {
      setCourseId(null);
    }
  }, [isCoursePage, pathname]);
  //
  useEffect(() => {
    const handleRedirect = async () => {
      if (loading) return <PageLoader />

      if (!user) {
        router.replace('/signin/email')
        return
      }

      if (!isVerified) {
        router.replace('/emailverify')
      }
    }
    handleRedirect()
  }, [user, isVerified, loading, router])

  if (loading || !user || !isVerified) {
    return <PageLoader />
  }

  return (
    <SidebarProvider>
      <div className="dashboard">
        <AppSidebar />
        <div className="dashboard__content">
          {courseId && <ChaptersSidebar />}
          <div
            className={cn(
              "dashboard__main",
              isCoursePage && "dashboard__main--not-course"
            )}
            style={{ height: "100vh" }}
          >
            <Navbar isCoursePage={isCoursePage} />
            <main className="dashboard__body">{children}</main>
          </div>
        </div>
      </div>
    </SidebarProvider >
  )
}
