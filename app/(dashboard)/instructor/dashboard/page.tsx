'use client'
import React, { useState } from 'react'
import { useAuth } from '@/context/AuthContext' // your auth hook
import { useInstructorDashboardData } from '@/hooks/useInstructor'
import { BarChart, BookOpen, DollarSign, Eye, Plus, Star, TrendingUp, Users } from 'lucide-react'
import StatCard from './StatCard'
import WeeklyPerformanceCharts from './WeeklyPerformanceCharts'
import RecentActivityItem from './RecentActivityItem'
import Linker from '@/components/ui/linker'
import CourseCard from './CourseCard'
import useUserCourses from '@/hooks/courses/useUserCourses'
import QuickAction from './QuickAction'

const InstructorDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview')
  const { user } = useAuth()

  // Get real instructor data
  const {
    profile,
    metrics,
    weeklyStats,
    topicPerformance,
    recentActivity,
    isLoading,
    error
  } = useInstructorDashboardData(user?.uid || '')
  const { courses, loading } = useUserCourses(user?.uid)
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
              { id: 'analytics', label: 'Analytics', icon: BarChart },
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
          <>
            {/* Key Metrics with Real Data */}
            {courses.map((course, index) => (
              <div key={index} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                  title="Monthly Earnings"
                  value={`$${metrics?.monthlyEarnings?.toLocaleString() || 0}`}
                  change={15.3} // You can calculate this based on previous month
                  changeType="positive"
                  icon={DollarSign}
                  color="bg-green-500"
                  subtitle="This month"
                />
                <StatCard
                  title="New Students"
                  value={course.enrollmentCount || 0}
                  change={12.5}
                  changeType="positive"
                  icon={Users}
                  color="bg-blue-500"
                  subtitle="Last 30 days"
                />
                <StatCard
                  title="Course Views"
                  value={metrics?.courseViews || 0}
                  change={8.2}
                  changeType="positive"
                  icon={Eye}
                  color="bg-purple-500"
                  subtitle="This week"
                />
                <StatCard
                  title="Avg Rating"
                  value={metrics?.avgRating || 0}
                  change={2.1}
                  changeType="positive"
                  icon={Star}
                  color="bg-orange-500"
                  subtitle={`${metrics?.totalReviews || 0} reviews`}
                />
              </div>
            ))}

            {/* Charts with Real Data */}
            <WeeklyPerformanceCharts weeklyStats={weeklyStats} topicPerformance={topicPerformance} />

            {/* Recent Activity with Real Data */}
            {recentActivity.length > 0 ? (
              recentActivity.map((activity) => (
                <RecentActivityItem key={activity.id} recentActivity={activity} />
              ))
            ) : (
              <div className="p-3 text-sm text-gray-500 text-center">
                No activities
              </div>
            )}
          </>
        )}

        {/* Other tabs remain the same */}
        {activeTab === 'courses' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Show real courses if available, otherwise show mock data */}
            {(courses && courses.length > 0 ? courses : courses).map((course: any) => (
              <CourseCard key={course.id} course={course} />
            ))}

            {/* Add New Course Card */}
            <div className="bg-white rounded-xl p-6 shadow-sm border-2 border-dashed border-gray-300 hover:border-blue-500 transition-colors cursor-pointer">
              <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                  <Plus size={24} className="text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Create New Course</h3>
                <p className="text-gray-600 text-sm mb-4">Start building your next amazing course</p>
                <Linker
                  href="/instructor/createcourse"
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  Get Started
                </Linker>
              </div>
            </div>
          </div>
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
//
// 'use client';
// import React, { useState } from 'react'
// import {
//   TrendingUp, BookOpen, Users, BarChart, DollarSign, Plus, Star,
//   Eye, Video, FileText, MessageSquare, Download,
// } from 'lucide-react'
// import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts'
// import { useAuth } from '@/context/AuthContext' // Adjust path as needed
// import { useGetInstructorCoursesQueryRealtime } from '@/hooks/course' // Adjust path
// import { IInstructorUser } from '@/types/user' // Adjust path
// import { Quiz } from '@mui/icons-material';
// import Linker from '@/components/ui/linker';
// import StatCard from './StatCard';
// import ActivityItem from './ActivityItem';
// import CourseCard from './CourseCard';
//
//
// // Mock data - replace with real data
// const mockInstructorData = {
//   profile: {
//     totalStudents: 1250,
//     totalCourses: 8,
//     rating: 4.8
//   },
//   metrics: {
//     monthlyEarnings: 5420,
//     newStudents: 67,
//     courseViews: 1340,
//     avgRating: 4.8,
//     totalReviews: 234
//   },
//   weeklyStats: [
//     { name: 'Mon', revenue: 120 },
//     { name: 'Tue', revenue: 190 },
//     { name: 'Wed', revenue: 300 },
//     { name: 'Thu', revenue: 250 },
//     { name: 'Fri', revenue: 400 },
//     { name: 'Sat', revenue: 350 },
//     { name: 'Sun', revenue: 280 }
//   ],
//   topicPerformance: [
//     { topic: 'React Fundamentals', completion: 92, satisfaction: 4.9 },
//     { topic: 'JavaScript ES6+', completion: 88, satisfaction: 4.7 },
//     { topic: 'Node.js Backend', completion: 85, satisfaction: 4.6 },
//     { topic: 'Database Design', completion: 79, satisfaction: 4.5 }
//   ],
//   recentActivity: [
//     { id: 1, type: 'enrollment', student: 'John Doe', course: 'React Masterclass', time: '2h ago' },
//     { id: 2, type: 'completion', student: 'Jane Smith', course: 'JavaScript Basics', time: '4h ago' },
//     { id: 3, type: 'review', student: 'Mike Johnson', course: 'Node.js Course', time: '6h ago', rating: 5 },
//     { id: 4, type: 'question', student: 'Sarah Wilson', course: 'React Masterclass', time: '8h ago' }
//   ],
// }
//
//
//
// const InstructorDashboard: React.FC = () => {
//   const [activeTab, setActiveTab] = useState('overview')
//   const [searchTerm, setSearchTerm] = useState<string>('')
//
//   const { user, name, userData } = useAuth()
//   const { courses, isLoading, error } = useGetInstructorCoursesQueryRealtime()
//
//   console.log('Courses:', courses)
//   console.log('User Data:', userData)
//
//   // Type guard to ensure userData is IInstructorUser
//   const instructorUser = userData as IInstructorUser
//   const instructorProfile = instructorUser?.publicMetadata?.instructorProfile
//
//   return (
//     <div className="min-h-screen bg-gray-50 p-6">
//       <div className="max-w-7xl mx-auto space-y-6">
//
//         {/* Header */}
//         <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
//           <div className="flex items-center justify-between">
//             <div className="flex items-center gap-4">
//               <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center text-white text-xl font-bold">
//                 {instructorUser?.name?.charAt(0)?.toUpperCase() || 'I'}
//               </div>
//               <div>
//                 <h1 className="text-2xl font-bold text-gray-900">
//                   {instructorUser?.name || instructorProfile?.name || 'Instructor'}
//                 </h1>
//                 <p className="text-gray-600">
//                   {instructorProfile?.title || instructorUser?.publicMetadata?.bio || 'Instructor'}
//                 </p>
//                 <div className="flex items-center gap-4 mt-2">
//                   <div className="flex items-center gap-1">
//                     <Star size={16} className="text-yellow-400 fill-current" />
//                     <span className="font-medium">
//                       {instructorProfile?.rating || mockInstructorData.profile.rating}
//                     </span>
//                   </div>
//                   <span className="text-gray-500">•</span>
//                   <span className="text-sm text-gray-600">
//                     {(instructorProfile?.totalStudents || mockInstructorData.profile.totalStudents).toLocaleString()} students
//                   </span>
//                   <span className="text-gray-500">•</span>
//                   <span className="text-sm text-gray-600">
//                     {instructorProfile?.totalCourses || mockInstructorData.profile.totalCourses} courses
//                   </span>
//                 </div>
//               </div>
//             </div>
//             <div className="flex items-center gap-4">
//               <Linker
//                 href='/instructor/createcourse'
//                 className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
//               >
//                 <Plus size={16} />
//                 Create Course
//               </Linker>
//               <Linker
//                 href={`/instructor/profile`}
//                 className="border border-gray-300 px-4 py-2 rounded-lg font-medium hover:bg-gray-50 transition-colors"
//               >
//                 View Profile
//               </Linker>
//             </div>
//           </div>
//         </div>
//
//         {/* Navigation Tabs */}
//         <div className="bg-white rounded-xl shadow-sm border border-gray-100">
//           <div className="flex border-b border-gray-200">
//             {[
//               { id: 'overview', label: 'Overview', icon: TrendingUp },
//               { id: 'courses', label: 'My Courses', icon: BookOpen },
//               { id: 'students', label: 'Students', icon: Users },
//               { id: 'analytics', label: 'Analytics', icon: BarChart },
//               { id: 'earnings', label: 'Earnings', icon: DollarSign }
//             ].map(tab => (
//               <button
//                 key={tab.id}
//                 onClick={() => setActiveTab(tab.id)}
//                 className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${activeTab === tab.id
//                     ? 'text-blue-600 border-b-2 border-blue-600'
//                     : 'text-gray-600 hover:text-gray-900'
//                   }`}
//               >
//                 <tab.icon size={16} />
//                 {tab.label}
//               </button>
//             ))}
//           </div>
//         </div>
//
//         {/* Content based on active tab */}
//         {activeTab === 'overview' && (
//           <>
//             {/* Key Metrics */}
//             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
//               <StatCard
//                 title="Monthly Earnings"
//                 value={`$${mockInstructorData.metrics.monthlyEarnings.toLocaleString()}`}
//                 change={15.3}
//                 changeType="positive"
//                 icon={DollarSign}
//                 color="bg-green-500"
//                 subtitle="This month"
//               />
//               <StatCard
//                 title="New Students"
//                 value={mockInstructorData.metrics.newStudents}
//                 change={12.5}
//                 changeType="positive"
//                 icon={Users}
//                 color="bg-blue-500"
//                 subtitle="Last 30 days"
//               />
//               <StatCard
//                 title="Course Views"
//                 value={mockInstructorData.metrics.courseViews}
//                 change={8.2}
//                 changeType="positive"
//                 icon={Eye}
//                 color="bg-purple-500"
//                 subtitle="This week"
//               />
//               <StatCard
//                 title="Avg Rating"
//                 value={mockInstructorData.metrics.avgRating}
//                 change={2.1}
//                 changeType="positive"
//                 icon={Star}
//                 color="bg-orange-500"
//                 subtitle={`${mockInstructorData.metrics.totalReviews} reviews`}
//               />
//             </div>
//
//             {/* Charts */}
//             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//               <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
//                 <h3 className="text-lg font-semibold text-gray-900 mb-6">Weekly Performance</h3>
//                 <div className="h-80">
//                   <ResponsiveContainer width="100%" height="100%">
//                     <AreaChart data={mockInstructorData.weeklyStats}>
//                       <defs>
//                         <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
//                           <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
//                           <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
//                         </linearGradient>
//                       </defs>
//                       <XAxis dataKey="name" />
//                       <YAxis />
//                       <Tooltip />
//                       <Area
//                         type="monotone"
//                         dataKey="revenue"
//                         stroke="#10B981"
//                         fillOpacity={1}
//                         fill="url(#colorRevenue)"
//                       />
//                     </AreaChart>
//                   </ResponsiveContainer>
//                 </div>
//               </div>
//
//               <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
//                 <h3 className="text-lg font-semibold text-gray-900 mb-6">Topic Performance</h3>
//                 <div className="space-y-4">
//                   {mockInstructorData.topicPerformance.map((topic, index) => (
//                     <div key={index} className="space-y-2">
//                       <div className="flex justify-between items-center">
//                         <span className="font-medium text-gray-900">{topic.topic}</span>
//                         <div className="flex items-center gap-2">
//                           <Star size={14} className="text-yellow-400 fill-current" />
//                           <span className="text-sm font-medium">{topic.satisfaction}</span>
//                         </div>
//                       </div>
//                       <div className="flex items-center gap-2">
//                         <div className="flex-1 bg-gray-200 rounded-full h-2">
//                           <div
//                             className="bg-blue-500 h-2 rounded-full"
//                             style={{ width: `${topic.completion}%` }}
//                           ></div>
//                         </div>
//                         <span className="text-sm font-medium text-gray-600 min-w-[3rem]">
//                           {topic.completion}%
//                         </span>
//                       </div>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             </div>
//
//             {/* Recent Activity */}
//             <div className="bg-white rounded-xl shadow-sm border border-gray-100">
//               <div className="p-6 border-b border-gray-100">
//                 <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
//               </div>
//               <div className="p-3">
//                 {mockInstructorData.recentActivity.map(activity => (
//                   <ActivityItem key={activity.id} activity={activity} />
//                 ))}
//               </div>
//             </div>
//           </>
//         )}
//
//         {activeTab === 'courses' && (
//           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//             {/* Show real courses if available, otherwise show mock data */}
//             {(courses && courses.length > 0 ? courses : mockInstructorData.courses).map((course: any) => (
//               <CourseCard key={course.id} course={course} />
//             ))}
//
//             {/* Add New Course Card */}
//             <div className="bg-white rounded-xl p-6 shadow-sm border-2 border-dashed border-gray-300 hover:border-blue-500 transition-colors cursor-pointer">
//               <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center">
//                 <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
//                   <Plus size={24} className="text-blue-600" />
//                 </div>
//                 <h3 className="font-semibold text-gray-900 mb-2">Create New Course</h3>
//                 <p className="text-gray-600 text-sm mb-4">Start building your next amazing course</p>
//                 <Linker
//                   href="/instructor/createcourse"
//                   className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors"
//                 >
//                   Get Started
//                 </Linker>
//               </div>
//             </div>
//           </div>
//         )}
//
//         {/* Loading and Error States */}
//         {isLoading && (
//           <div className="flex justify-center items-center py-12">
//             <div className="text-gray-500">Loading courses...</div>
//           </div>
//         )}
//
//         {error && (
//           <div className="bg-red-50 border border-red-200 rounded-lg p-4">
//             <p className="text-red-600">Error loading courses: {error}</p>
//           </div>
//         )}
//
//         {/* Quick Actions */}
//         <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
//           <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
//           <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
//             {[
//               { label: 'Upload Video', icon: Video, color: 'bg-red-500' },
//               { label: 'Create Quiz', icon: Quiz, color: 'bg-blue-500' },
//               { label: 'Add Assignment', icon: FileText, color: 'bg-green-500' },
//               { label: 'Message Students', icon: MessageSquare, color: 'bg-purple-500' },
//               { label: 'View Analytics', icon: TrendingUp, color: 'bg-orange-500' },
//               { label: 'Export Data', icon: Download, color: 'bg-gray-500' }
//             ].map((action, index) => (
//               <button
//                 key={index}
//                 className="flex flex-col items-center gap-3 p-4 rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all"
//               >
//                 <div className={`p-3 rounded-lg ${action.color}`}>
//                   <action.icon size={20} className="text-white" />
//                 </div>
//                 <span className="text-sm font-medium text-gray-700">{action.label}</span>
//               </button>
//             ))}
//           </div>
//         </div>
//       </div>
//     </div>
//   )
// }
//
// export default InstructorDashboard
