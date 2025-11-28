'use client'
import React, { useState, useEffect } from 'react'
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from 'recharts'
import { 
  Users, 
  BookOpen, 
  DollarSign, 
  TrendingUp, 
  GraduationCap,
  Clock,
  Award,
  AlertTriangle,
  Activity,
  Calendar,
  Eye,
  MousePointer,
  Download,
  Star,
  MessageSquare,
  Bell,
  Search,
  Filter,
  MoreVertical,
  ArrowUpRight,
  ArrowDownRight,
  PlayCircle,
  FileText,
  UserCheck
} from 'lucide-react'
import { ICourse } from '@/types/user'

// Sample data for the dashboard
const dashboardData = {
  overview: {
    totalStudents: 12847,
    activeStudents: 9234,
    totalCourses: 156,
    totalInstructors: 89,
    totalRevenue: 284750,
    monthlyRevenue: 45820,
    completionRate: 78.5,
    avgRating: 4.6
  },
  recentActivities: [
    { id: 1, type: 'enrollment', user: 'John Doe', course: 'React Fundamentals', time: '2 mins ago' },
    { id: 2, type: 'completion', user: 'Sarah Smith', course: 'UI/UX Design', time: '15 mins ago' },
    { id: 3, type: 'review', user: 'Mike Johnson', course: 'Python Basics', rating: 5, time: '1 hour ago' },
    { id: 4, type: 'instructor', user: 'Emily Davis', action: 'uploaded new content', time: '2 hours ago' }
  ],
  topCourses: [
    { name: 'React Fundamentals', students: 1247, revenue: 24940, rating: 4.8, completion: 85 },
    { name: 'Python for Beginners', students: 1089, revenue: 21780, rating: 4.7, completion: 78 },
    { name: 'UI/UX Design Mastery', students: 967, revenue: 19340, rating: 4.6, completion: 82 },
    { name: 'JavaScript Advanced', students: 834, revenue: 16680, rating: 4.5, completion: 74 },
    { name: 'Data Science Basics', students: 756, revenue: 15120, rating: 4.4, completion: 71 }
  ],
  weeklyStats: [
    { name: 'Mon', students: 245, revenue: 4200, courses: 12, instructors: 8 },
    { name: 'Tue', students: 312, revenue: 5400, courses: 15, instructors: 11 },
    { name: 'Wed', students: 189, revenue: 3800, courses: 9, instructors: 6 },
    { name: 'Thu', students: 398, revenue: 6200, courses: 18, instructors: 14 },
    { name: 'Fri', students: 287, revenue: 4900, courses: 13, instructors: 9 },
    { name: 'Sat', students: 156, revenue: 2800, courses: 7, instructors: 5 },
    { name: 'Sun', students: 134, revenue: 2300, courses: 6, instructors: 4 }
  ],
  categoryDistribution: [
    { name: 'Programming', value: 35, color: '#3B82F6' },
    { name: 'Design', value: 25, color: '#10B981' },
    { name: 'Business', value: 20, color: '#F59E0B' },
    { name: 'Marketing', value: 12, color: '#EF4444' },
    { name: 'Others', value: 8, color: '#8B5CF6' }
  ],
  alerts: [
    { id: 1, type: 'warning', message: '3 courses need content review', priority: 'medium' },
    { id: 2, type: 'info', message: 'Server maintenance scheduled for tonight', priority: 'low' },
    { id: 3, type: 'critical', message: 'Payment system requires attention', priority: 'high' }
  ]
}

const StatCard = ({ title, value, change, changeType, icon: Icon, color, subtitle }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between">
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon size={24} className="text-white" />
      </div>
      <div className={`flex items-center gap-1 text-sm ${changeType === 'positive' ? 'text-green-600' : 'text-red-600'}`}>
        {changeType === 'positive' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
        {change}%
      </div>
    </div>
    <div className="mt-4">
      <h3 className="text-2xl font-bold text-gray-900">{value.toLocaleString()}</h3>
      <p className="text-gray-600 font-medium">{title}</p>
      {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
    </div>
  </div>
)

const ActivityItem = ({ activity }) => {
  const getActivityIcon = (type) => {
    switch (type) {
      case 'enrollment': return <UserCheck size={16} className="text-blue-500" />
      case 'completion': return <Award size={16} className="text-green-500" />
      case 'review': return <Star size={16} className="text-yellow-500" />
      case 'instructor': return <PlayCircle size={16} className="text-purple-500" />
      default: return <Activity size={16} className="text-gray-500" />
    }
  }

  return (
    <div className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors">
      <div className="flex-shrink-0">
        {getActivityIcon(activity.type)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">
          {activity.user}
        </p>
        <p className="text-sm text-gray-500 truncate">
          {activity.type === 'review' ? 
            `Rated "${activity.course}" ${activity.rating} stars` : 
            activity.type === 'instructor' ?
            activity.action :
            `${activity.type === 'enrollment' ? 'Enrolled in' : 'Completed'} "${activity.course}"`
          }
        </p>
      </div>
      <div className="text-xs text-gray-400">
        {activity.time}
      </div>
    </div>
  )
}

const CourseRow = ({ course, index }:{course:ICourse,index:number}) => (
  <tr className="hover:bg-gray-50 transition-colors">
    <td className="px-6 py-4">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
          <span className="text-blue-600 font-medium text-sm">{index + 1}</span>
        </div>
        <div>
          <p className="font-medium text-gray-900">{course.title}</p>
          <p className="text-sm text-gray-500">{course.students} students</p>
        </div>
      </div>
    </td>
    <td className="px-6 py-4">
      <div className="flex items-center gap-2">
        <Star size={16} className="text-yellow-400 fill-current" />
        <span className="font-medium">{course.rating}</span>
      </div>
    </td>
    <td className="px-6 py-4">
      <div className="flex items-center gap-2">
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-green-500 h-2 rounded-full" 
            style={{ width: `${course.completion}%` }}
          ></div>
        </div>
        <span className="text-sm font-medium text-gray-600 min-w-[3rem]">{course.completion}%</span>
      </div>
    </td>
    <td className="px-6 py-4">
      <span className="font-semibold text-green-600">
        ${course.revenue.toLocaleString()}
      </span>
    </td>
    <td className="px-6 py-4">
      <button className="text-gray-400 hover:text-gray-600">
        <MoreVertical size={16} />
      </button>
    </td>
  </tr>
)

const AlertBanner = ({ alert }) => {
  const alertStyles = {
    critical: 'bg-red-50 border-red-200 text-red-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800'
  }

  const alertIcons = {
    critical: <AlertTriangle size={16} className="text-red-500" />,
    warning: <AlertTriangle size={16} className="text-yellow-500" />,
    info: <Bell size={16} className="text-blue-500" />
  }

  return (
    <div className={`p-3 rounded-lg border ${alertStyles[alert.type]} flex items-center gap-3`}>
      {alertIcons[alert.type]}
      <span className="flex-1 text-sm font-medium">{alert.message}</span>
      <button className="text-current opacity-70 hover:opacity-100">
        ×
      </button>
    </div>
  )
}

const AdminDashboard = () => {
  const [timeRange, setTimeRange] = useState('7d')
  const [searchTerm, setSearchTerm] = useState('')

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-gray-600 mt-1">Welcome back! Here's what's happening with your e-learning platform.</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <select 
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="1d">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
              </select>
            </div>
          </div>
        </div>

        {/* Alerts */}
        {dashboardData.alerts.length > 0 && (
          <div className="space-y-3">
            {dashboardData.alerts.map(alert => (
              <AlertBanner key={alert.id} alert={alert} />
            ))}
          </div>
        )}

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Students"
            value={dashboardData.overview.totalStudents}
            change={12.5}
            changeType="positive"
            icon={Users}
            color="bg-blue-500"
            subtitle={`${dashboardData.overview.activeStudents.toLocaleString()} active`}
          />
          <StatCard
            title="Total Courses"
            value={dashboardData.overview.totalCourses}
            change={8.2}
            changeType="positive"
            icon={BookOpen}
            color="bg-green-500"
            subtitle="Across all categories"
          />
          <StatCard
            title="Monthly Revenue"
            value={dashboardData.overview.monthlyRevenue}
            change={15.3}
            changeType="positive"
            icon={DollarSign}
            color="bg-purple-500"
            subtitle={`$${dashboardData.overview.totalRevenue.toLocaleString()} total`}
          />
          <StatCard
            title="Completion Rate"
            value={`${dashboardData.overview.completionRate}%`}
            change={3.1}
            changeType="positive"
            icon={TrendingUp}
            color="bg-orange-500"
            subtitle={`${dashboardData.overview.avgRating} avg rating`}
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Revenue & Students Chart */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Weekly Overview</h3>
              <div className="flex gap-2">
                <button className="px-3 py-1 text-sm bg-blue-100 text-blue-600 rounded-lg">Students</button>
                <button className="px-3 py-1 text-sm text-gray-600 rounded-lg hover:bg-gray-100">Revenue</button>
              </div>
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dashboardData.weeklyStats}>
                  <defs>
                    <linearGradient id="colorStudents" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip 
                    contentStyle={{ 
                      background: "#fff", 
                      border: "1px solid #e5e7eb",
                      borderRadius: "8px",
                      boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)"
                    }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="students" 
                    stroke="#3B82F6" 
                    fillOpacity={1} 
                    fill="url(#colorStudents)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Distribution */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Course Categories</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dashboardData.categoryDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={120}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {dashboardData.categoryDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Top Courses */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Top Performing Courses</h3>
                <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">View All</button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rating</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Completion</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Revenue</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {dashboardData.topCourses.map((course, index) => (
                    <CourseRow key={course.name} course={course} index={index} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Activities */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">Recent Activities</h3>
            </div>
            <div className="p-3 max-h-96 overflow-y-auto">
              {dashboardData.recentActivities.map(activity => (
                <ActivityItem key={activity.id} activity={activity} />
              ))}
            </div>
            <div className="p-4 border-t border-gray-100">
              <button className="w-full text-blue-600 hover:text-blue-700 text-sm font-medium">
                View All Activities
              </button>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {[
              { label: 'Add Course', icon: BookOpen, color: 'bg-blue-500' },
              { label: 'Add Instructor', icon: Users, color: 'bg-green-500' },
              { label: 'View Reports', icon: FileText, color: 'bg-purple-500' },
              { label: 'Manage Users', icon: UserCheck, color: 'bg-orange-500' },
              { label: 'Settings', icon: Activity, color: 'bg-gray-500' },
              { label: 'Export Data', icon: Download, color: 'bg-red-500' }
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

export default AdminDashboard


// 'use client'
// import React from 'react'
// import {Charts} from '@/components/Charts'
// // import AdminGuard from '@/ui/components/hoc/AdminGaurd'
// import DashboardInfoCard from '@/components/DashboardInfoCard'
// // import { withRole } from '@/hoc/WithRole'
//
// const AdminDashboard = () => {
//
//   return (
//     <div className='w-full h-full bg-inherit flex justify-start items-start flex-col flex-nowrap tablet:[100%]'>
//       <div className='w-full bg-customgreys-primarybg rounded-sm flex justify-between items-center flex-col flex-nowrap gap-2.5 tablet:items-center tablet:flex-col tablet:flex-nowrap tablet:gap-5 tablet:h-[100vh] '>
//         <div className='w-full p-[15px] flex justify-around items-center flex-col flex-nowrap bg-customgreys-secondarybg tablet:justify-around tablet:items-center tablet:flex-row tablet:flex-nowrap tablet:h-[300px] '>
//           <DashboardInfoCard user />
//           <DashboardInfoCard visitors />
//           <DashboardInfoCard transactions />
//         </div>
//         <div className='w-full h-[400px] bg-red-500 rounded-sm text-primary-50 tablet:h-[600px] laptop:w-full laptop:h-[500px] p-2 laptop:text-primary-50 laptop:relative'>
//           <Charts />
//         </div>
//       </div>
//     </div>
//   )
// }
//
// export default AdminDashboard;
// export default withRole(['admin'])(AdminDashboard)

