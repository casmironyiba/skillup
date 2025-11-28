'use client'
import React, { useState } from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from 'recharts'
import {
  BookOpen,
  Clock,
  Award,
  TrendingUp,
  CheckCircle2,
  Calendar,
  Target,
  Zap,
  Search,
  Brain,
  Timer,
  Heart,
  MessageSquare,
  Trophy,
  Play
} from 'lucide-react'
import { RecommendationCard, StatCard } from './cards'
import CourseCard from "@/components/CourseCard";
import { useAuth } from '@/context/AuthContext'
import { useStudentDashboardData } from '@/hooks/useStudent'
import { useRouter } from 'next/navigation'
import { ICourse } from '@/types/user'
import CourseProgress from './CourseProgress'

const AchievementBadge = ({ achievement }: { achievement: any }) => (
  <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
    <div className="flex items-center gap-3">
      <div className="p-3 bg-yellow-100 rounded-full">
        <Trophy size={20} className="text-yellow-600" />
      </div>
      <div className="flex-1">
        <h4 className="font-semibold text-gray-900">{achievement.type}</h4>
        <p className="text-sm text-gray-600">{achievement.courseTitle}</p>
        <p className="text-xs text-gray-500 mt-1">{achievement.time}</p>
      </div>
    </div>
  </div>
)

const SkillProgressBar = ({ skill }: { skill: any }) => (
  <div className="space-y-2">
    <div className="flex justify-between items-center">
      <span className="font-medium text-gray-900">{skill.category}</span>
      <span className="text-sm font-medium text-gray-600">{skill.progress}%</span>
    </div>
    <div className="w-full bg-gray-200 rounded-full h-2">
      <div
        className="h-2 rounded-full transition-all duration-300 bg-blue-500"
        style={{ width: `${skill.progress}%` }}
      ></div>
    </div>
  </div>
)

const StudentDashboard = () => {
  const router = useRouter()
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const handleGoToCourse = (course: ICourse) => {
    if (
      course.chapters &&
      course.chapters.length > 0 &&
      course.chapters[0].sections.length > 0
    ) {
      const firstChapter = course.chapters[0];
      const firstSection = firstChapter.sections[0];
      router.push(
        `/student/courses/${course.id}/chapters/${firstChapter.id}`,
        {
          scroll: false,
        }
      );


      // router.push(
      //   `/student/courses/${course.id}/chapters/${firstChapter.id}/sections/${firstSection.id}`,
      //   { scroll: false }
      // );
    } else {
      router.push(`/student/courses/${course.id}`, { scroll: false });
    }
  };


  const {
    profile,
    metrics,
    enrolledCourses,
    weeklyProgress,
    courseProgress,
    recentActivity,
    isLoading,
    error
  } = useStudentDashboardData(user?.uid || '')

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">Error loading dashboard: {error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center text-white text-xl font-bold">
                {profile?.name?.charAt(0).toUpperCase() || 'S'}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{profile?.name || 'Student'}</h1>
                <p className="text-gray-600">{profile?.level || 'Beginner'} Level Student</p>
                <div className="flex items-center gap-4 mt-2">
                  <div className="flex items-center gap-1">
                    <Zap size={16} className="text-orange-400" />
                    <span className="font-medium">{metrics?.currentStreak || 0} day streak</span>
                  </div>
                  <span className="text-gray-500">•</span>
                  <span className="text-sm text-gray-600">{metrics?.coursesCompleted || 0} courses completed</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-gray-600">Total Learning</p>
                <p className="text-xl font-bold text-gray-900">{metrics?.totalLearningHours || 0}h</p>
                <p className="text-xs text-green-600">Keep it up!</p>
              </div>
              <button className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors">
                View Profile
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="flex border-b border-gray-200 overflow-x-auto">
            {[
              { id: 'overview', label: 'Overview', icon: TrendingUp },
              { id: 'courses', label: 'My Courses', icon: BookOpen },
              { id: 'progress', label: 'Progress', icon: Target },
              { id: 'achievements', label: 'Achievements', icon: Award },
              { id: 'calendar', label: 'Schedule', icon: Calendar }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors whitespace-nowrap ${activeTab === tab.id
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

        {/* Content based on active tab */}
        {activeTab === 'overview' && (
          <>
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title="Study Time"
                value={`${metrics?.totalLearningHours || 0}h`}
                icon={Clock}
                color="bg-blue-500"
                subtitle="Total hours"
                trend="+12%"
              />
              <StatCard
                title="Courses Completed"
                value={metrics?.coursesCompleted || 0}
                icon={CheckCircle2}
                color="bg-green-500"
                subtitle={`${metrics?.coursesInProgress || 0} in progress`}
                trend="+2"
              />
              <StatCard
                title="Average Progress"
                value={`${metrics?.averageProgress || 0}%`}
                icon={Target}
                color="bg-purple-500"
                subtitle="All courses"
                trend="+5%"
              />
              <StatCard
                title="Certificates"
                value={metrics?.certificatesEarned || 0}
                icon={Award}
                color="bg-orange-500"
                subtitle="Earned"
                trend="+2"
              />
            </div>

            {/* Weekly Progress Chart */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Weekly Study Progress</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weeklyProgress}>
                    <defs>
                      <linearGradient id="colorStudyTime" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="hours"
                      stroke="#3B82F6"
                      fillOpacity={1}
                      fill="url(#colorStudyTime)"
                      name="Study Hours"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Current Courses & Achievements */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">Continue Learning</h3>
                    <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">View All</button>
                  </div>
                  <div className="space-y-4">
                    {enrolledCourses?.slice(0, 3).map(course => (
                      <div key={course.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <h4 className="font-semibold text-gray-900">{course.title}</h4>
                            <p className="text-sm text-gray-600">by {course.instructorName}</p>
                          </div>
                          <span className="text-2xl font-bold text-blue-600">{course.progress}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                          <div
                            className="bg-blue-500 h-2 rounded-full transition-all"
                            style={{ width: `${course.progress}%` }}
                          ></div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">
                            {course.category} • Last studied {course.lastAccessed}
                          </span>
                          <button className="bg-blue-600 text-white px-4 py-1 rounded text-sm hover:bg-blue-700 transition-colors flex items-center gap-1">
                            <Play size={14} />
                            Continue
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                {/* Recent Achievements */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
                  <div className="space-y-3">
                    {recentActivity.slice(0, 3).map(activity => (
                      <AchievementBadge key={activity.id} achievement={activity} />
                    ))}
                  </div>
                </div>

                {/* Skill Progress */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Progress</h3>
                  <div className="space-y-4">
                    {courseProgress.slice(0, 4).map((course, index) => (
                      <SkillProgressBar key={index} skill={course} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'courses' && (
          <div className="space-y-6">
            {/* Filter/Search Bar */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <div className="flex items-center gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    placeholder="Search your courses..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <select className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                  <option>All Courses</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                </select>
              </div>
            </div>

            {/* Enrolled Courses Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {enrolledCourses?.map((course, index) => (
                <div
                  key={course.id}
                  className="animate-fade-in-up w-[300px]"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <CourseCard
                    course={course}
                    onGoToCourse={handleGoToCourse}
                    showProgress={true}
                    progress={Math.floor(Math.random() * 80 + 10)} // Replace with actual progress
                    variant={viewMode === "list" ? "compact" : "default"}
                  />
                </div>
              ))}
            </div>

            {enrolledCourses?.length === 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
                <BookOpen size={48} className="text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No courses yet</h3>
                <p className="text-gray-600 mb-4">Start learning by enrolling in your first course</p>
                <button className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors">
                  Browse Courses
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'progress' && (
          <div className="space-y-6">
            {/* Progress Overview */}
            {enrolledCourses?.map((course, index) => (
              <div key={index} className="">
                <CourseProgress userId={user?.uid as string} courseId={course.id as string} />
              </div>
            ))}
          </div>
        )}
        {activeTab === 'achievements' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Recent Achievements</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {recentActivity.map(activity => (
                  <div key={activity.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-yellow-100 rounded-full">
                        <Trophy size={24} className="text-yellow-600" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">{activity.type.replace('_', ' ')}</h4>
                        <p className="text-sm text-gray-600">{activity.courseTitle}</p>
                        <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {[
              { label: 'Browse Courses', icon: Search, color: 'bg-blue-500' },
              { label: 'Take Quiz', icon: Brain, color: 'bg-green-500' },
              { label: 'Study Timer', icon: Timer, color: 'bg-purple-500' },
              { label: 'Bookmarks', icon: Heart, color: 'bg-red-500' },
              { label: 'Certificates', icon: Award, color: 'bg-orange-500' },
              { label: 'Support', icon: MessageSquare, color: 'bg-gray-500' }
            ].map((action, index) => (
              <button
                key={index}
                className="flex flex-col items-center gap-3 p-4 rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all"
              >
                <div className={`p-3 rounded-lg ${action.color}`}>
                  <action.icon size={20} className="text-white" />
                </div>
                <span className="text-sm font-medium text-gray-700">{action.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default StudentDashboard

// <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//               <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
//                 <div className="flex items-center gap-3 mb-4">
//                   <div className="p-3 bg-blue-100 rounded-full">
//                     <Target size={24} className="text-blue-600" />
//                   </div>
//                   <div>
//                     <p className="text-sm text-gray-600">Overall Progress</p>
//                     <p className="text-2xl font-bold text-gray-900">{metrics?.averageProgress}%</p>
//                   </div>
//                 </div>
//               </div>
//               <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
//                 <div className="flex items-center gap-3 mb-4">
//                   <div className="p-3 bg-green-100 rounded-full">
//                     <Trophy size={24} className="text-green-600" />
//                   </div>
//                   <div>
//                     <p className="text-sm text-gray-600">Longest Streak</p>
//                     <p className="text-2xl font-bold text-gray-900">{metrics?.longestStreak} days</p>
//                   </div>
//                 </div>
//               </div>
//               <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
//                 <div className="flex items-center gap-3 mb-4">
//                   <div className="p-3 bg-purple-100 rounded-full">
//                     <Clock size={24} className="text-purple-600" />
//                   </div>
//                   <div>
//                     <p className="text-sm text-gray-600">Total Hours</p>
//                     <p className="text-2xl font-bold text-gray-900">{metrics?.totalLearningHours}h</p>
//                   </div>
//                 </div>
//               </div>
//             </div>
//
//             {/* Course Progress Details */}
//             <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
//               <h3 className="text-lg font-semibold text-gray-900 mb-6">Course Progress Breakdown</h3>
//               <div className="space-y-4">
//                 {courseProgress.map((course) => (
//                   <div key={course.courseId} className="border border-gray-200 rounded-lg p-4">
//                     <div className="flex items-center justify-between mb-2">
//                       <h4 className="font-semibold text-gray-900">{course.courseTitle}</h4>
//                       <span className="text-sm font-medium text-gray-600">{course.progress}%</span>
//                     </div>
//                     <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
//                       <div
//                         className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all"
//                         style={{ width: `${course.progress}%` }}
//                       ></div>
//                     </div>
//                     <p className="text-sm text-gray-600">{course.category}</p>
//                   </div>
//                 ))}
//               </div>
//             </div>
//           </div>
//         )}
//
