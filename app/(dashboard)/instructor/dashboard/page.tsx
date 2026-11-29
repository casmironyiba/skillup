'use client'
import React, { useState } from 'react'
import { useAuth } from '@/context/AuthContext' // your auth hook
import { useInstructorDashboardData } from '@/hooks/useInstructor'
import {BookOpen, DollarSign, Plus, Star, TrendingUp, Users } from 'lucide-react'
import useUserCourses from '@/hooks/courses/useUserCourses'
import QuickAction from './QuickAction'
import CoursesTab from './CoursesTab'
import StudentsTab from './StudentsTab'
import OverviewsTab from './OverviewsTab'

const InstructorDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview')
  const { user } = useAuth()

  // Get real instructor data
  const {
    profile,
    metrics,
    weeklyStats,
    // topicPerformance,
    recentActivity,
    isLoading,
    error
  } = useInstructorDashboardData(user?.id || '')
  const { courses, loading } = useUserCourses(user?.id)
  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard data...</p>
        </div>
      </div>
    )
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error loading dashboard: {error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header with real data */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center text-white text-xl font-bold">
                {profile?.name?.charAt(0) || 'I'}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{profile?.name || 'Instructor'}</h1>
                <p className="text-gray-600">{profile?.title || 'Instructor'}</p>
                <div className="flex items-center gap-4 mt-2">
                  <div className="flex items-center gap-1">
                    <Star size={16} className="text-yellow-400 fill-current" />
                    <span className="font-medium">{profile?.rating || 0}</span>
                  </div>
                  <span className="text-gray-500">•</span>
                  <span className="text-sm text-gray-600">{metrics?.totalStudents?.toLocaleString() || 0} students</span>
                  <span className="text-gray-500">•</span>
                  <span className="text-sm text-gray-600">{metrics?.totalCourses || 0} courses</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <a href='/instructor/createcourse' className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center gap-2">
                <Plus size={16} />
                Create Course
              </a>
              <a href={`/instructor/profile`} className="border border-gray-300 px-4 py-2 rounded-lg font-medium hover:bg-gray-50 transition-colors">
                View Profile
              </a>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="flex border-b border-gray-200">
            {[
              { id: 'overview', label: 'Overview', icon: TrendingUp },
              { id: 'courses', label: 'My Courses', icon: BookOpen },
              { id: 'students', label: 'Students', icon: Users },
              { id: 'earnings', label: 'Earnings', icon: DollarSign }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${activeTab === tab.id
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
                  }`}
              >
                <tab.icon size={16} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Overview Tab with Real Data */}
        {activeTab === 'overview' && (
          <OverviewsTab courses={courses} weeklyStats={weeklyStats} recentActivity={recentActivity} />
                  )}

        {/* Other tabs remain the same */}
        {activeTab === 'courses' && (
          <CoursesTab courses={courses}/>
        )}
        
        {activeTab === 'students' && (
          <StudentsTab courses={courses}/>
        )}


        {/* Loading and Error States */}
        {isLoading && (
          <div className="flex justify-center items-center py-12">
            <div className="text-gray-500">Loading courses...</div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600">Error loading courses: {error}</p>
          </div>
        )}

        {/* Quick Actions */}
        <QuickAction courses={courses} loading={loading} />
      </div >
    </div >
  )
}

export default InstructorDashboard

