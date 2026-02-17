import { Activity, BarChart3, BookOpen, DollarSign, Download, Eye, Star, Target, TrendingUp, Users } from 'lucide-react';
import React, { FC } from 'react'
import StatCard from './StatCard';
import { ICourse, IRecentActivity, IWeeklyStats } from '@/types/user';
import RecentActivityItem from './RecentActivityItem';
import WeeklyPerformanceCharts from './WeeklyPerformanceCharts';

interface Prop {
  courses: ICourse[]
  weeklyStats: IWeeklyStats[]
  recentActivity: IRecentActivity[]
};

const OverviewsTab: FC<Prop> = ({ courses, recentActivity, weeklyStats }) => {
  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Dashboard Overview</h2>
          <p className="text-gray-600 mt-1">Track your teaching performance and student engagement</p>
        </div>
        <div className="flex items-center gap-3">
          <select className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm">
            <option>Last 7 days</option>
            <option>Last 30 days</option>
            <option>Last 3 months</option>
            <option>All time</option>
          </select>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium flex items-center gap-2">
            <Download size={16} />
            Export Report
          </button>
        </div>
      </div>

      {/* Key Metrics - Aggregated across all courses */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Revenue"
          value={`$${(courses.reduce((acc, course) => acc + (course.revenue || 0), 0)).toLocaleString()}`}
          change={15.3}
          changeType="positive"
          icon={DollarSign}
          color="bg-green-500"
          subtitle="All courses combined"
        />
        <StatCard
          title="Total Students"
          value={courses.reduce((acc, course) => {
            const count = Array.isArray(course.enrolledStudents)
              ? course.enrolledStudents.length
              : course.enrollmentCount || 0;
            return acc + count;
          }, 0)}
          change={12.5}
          changeType="positive"
          icon={Users}
          color="bg-blue-500"
          subtitle={`Across ${courses.length} courses`}
        />
        <StatCard
          title="Total Views"
          value={courses.reduce((acc, course) => acc + (course.views || 0), 0).toLocaleString()}
          change={8.2}
          changeType="positive"
          icon={Eye}
          color="bg-purple-500"
          subtitle="All time views"
        />
        <StatCard
          title="Average Rating"
          value={(courses.reduce((acc, course) => acc + (course.rating || 0), 0) / courses.filter(c => c.rating).length || 0).toFixed(1)}
          change={2.1}
          changeType="positive"
          icon={Star}
          color="bg-orange-500"
          subtitle={`${courses.length} active courses`}
        />
      </div>

      {/* Course Performance Breakdown */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="font-semibold text-gray-900 mb-4">Course Performance Breakdown</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Course</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Students</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Revenue</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Rating</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Views</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {courses.map((course) => {
                const studentCount = Array.isArray(course.enrolledStudents)
                  ? course.enrolledStudents.length
                  : course.enrollmentCount || 0;
                
                const statusColors = {
                  Published: 'bg-green-100 text-green-800',
                  Draft: 'bg-yellow-100 text-yellow-800',
                  Pending: 'bg-blue-100 text-blue-800',
                  Approved: 'bg-blue-100 text-blue-800',
                  Rejected: 'bg-red-100 text-red-800',
                  Edited: 'bg-orange-100 text-orange-800',
                };

                return (
                  <tr key={course.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center flex-shrink-0">
                          <BookOpen size={20} className="text-white" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate">
                            {course.title || 'Untitled Course'}
                          </p>
                          <p className="text-xs text-gray-500">{course.category || 'Uncategorized'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Users size={16} className="text-gray-400" />
                        <span className="font-medium text-gray-900">{studentCount}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-green-600">
                        ${(course.revenue || 0).toLocaleString()}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <Star size={14} className="text-yellow-400 fill-current" />
                        <span className="font-medium text-gray-900">
                          {course.rating?.toFixed(1) || '0.0'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Eye size={16} className="text-gray-400" />
                        <span className="text-gray-900">{(course.views || 0).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${statusColors[course.status || 'Draft']}`}>
                        {course.status || 'Draft'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Course Status</h3>
            <BookOpen size={20} className="text-gray-400" />
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Published</span>
              <span className="font-semibold text-green-600">
                {courses.filter(c => c.status === 'Published').length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Draft</span>
              <span className="font-semibold text-yellow-600">
                {courses.filter(c => c.status === 'Draft').length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Pending Review</span>
              <span className="font-semibold text-blue-600">
                {courses.filter(c => c.status === 'Pending').length}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Top Performing</h3>
            <TrendingUp size={20} className="text-gray-400" />
          </div>
          <div className="space-y-3">
            {courses
              .sort((a, b) => (b.revenue || 0) - (a.revenue || 0))
              .slice(0, 3)
              .map((course, index) => (
                <div key={course.id} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {course.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      ${course.revenue?.toLocaleString() || 0}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Completion Rate</h3>
            <Target size={20} className="text-gray-400" />
          </div>
          <div className="space-y-4">
            {courses.slice(0, 3).map((course) => {
              const completionRate = course.progress || 0;
              return (
                <div key={course.id}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600 truncate max-w-[150px]">
                      {course.title}
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      {completionRate}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${completionRate}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-4">Weekly Performance</h3>
          {weeklyStats && weeklyStats.length > 0 ? (
            <WeeklyPerformanceCharts weeklyStats={weeklyStats} topicPerformance={[]} />
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <BarChart3 size={48} className="mb-2 opacity-50" />
              <p className="text-sm">No performance data available</p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-4">Student Engagement</h3>
          <div className="space-y-4">
            {courses.slice(0, 5).map((course) => {
              const studentCount = Array.isArray(course.enrolledStudents)
                ? course.enrolledStudents.length
                : course.enrollmentCount || 0;
              const maxStudents = Math.max(...courses.map(c =>
                Array.isArray(c.enrolledStudents) ? c.enrolledStudents.length : c.enrollmentCount || 0
              ));
              const percentage = maxStudents > 0 ? (studentCount / maxStudents) * 100 : 0;

              return (
                <div key={course.id}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700 truncate max-w-[200px]">
                      {course.title}
                    </span>
                    <span className="text-sm text-gray-600">{studentCount} students</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Activity Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Recent Activity</h3>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              View All
            </button>
          </div>
        </div>
        <div className="divide-y divide-gray-200">
          {recentActivity && recentActivity.length > 0 ? (
            (recentActivity as any).slice(0, 5).map((activity: any) => (
              <RecentActivityItem key={activity.id} recentActivity={activity} />
            ))
          ) : (
            <div className="p-12 text-center">
              <div className="flex flex-col items-center justify-center text-gray-500">
                <Activity size={48} className="mb-2 opacity-50" />
                <p className="text-lg font-medium">No recent activity</p>
                <p className="text-sm">Activity will appear here as students engage with your courses</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default OverviewsTab;

