"use client";

import React, { useState } from 'react';
import { BookOpen, Clock, CheckCircle, PlayCircle, Calendar, TrendingUp, Award, Video, Loader2 } from 'lucide-react';
// import useUserEnrolledCourses from '@/hooks/UseUserEnrolledCourses';
import useUserEnrolledCourses from '@/hooks/courses/useUserEnrolledCourses';
import { useAuth } from '@/context/AuthContext';
import { ICourse } from '@/types/user';
import { useRouter } from 'next/navigation';

const CourseProgressPage = () => {
  const { user } = useAuth();
  const { data: courses, isLoading, isError } = useUserEnrolledCourses(user?.uid);
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  const router = useRouter();

  const formatDate = (date: string | Date | undefined) => {
    if (!date) return 'N/A';
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    }).format(dateObj);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgressColor = (progress: number = 0) => {
    if (progress >= 75) return 'bg-green-500';
    if (progress >= 50) return 'bg-blue-500';
    if (progress >= 25) return 'bg-yellow-500';
    return 'bg-gray-400';
  };

  const getProgressStatus = (progress: number = 0) => {
    if (progress >= 100) return 'Completed!';
    if (progress >= 75) return 'Almost there!';
    if (progress >= 50) return 'Good progress';
    if (progress >= 25) return 'Getting started';
    return 'Just begun';
  };

  const calculateStats = (courses: ICourse[] | null) => {
    if (!courses || courses.length === 0) {
      return {
        totalCourses: 0,
        avgProgress: 0,
        completed: 0,
        inProgress: 0
      };
    }

    const totalCourses = courses.length;
    const avgProgress = Math.round(
      courses.reduce((acc, c) => acc + (c.progressData?.totalProgress || c.progress || 0), 0) / totalCourses
    );
    const completed = courses.filter(c => (c.progressData?.totalProgress || c.progress || 0) >= 100).length;
    const inProgress = courses.filter(c => {
      const progress = c.progressData?.totalProgress || c.progress || 0;
      return progress > 0 && progress < 100;
    }).length;

    return { totalCourses, avgProgress, completed, inProgress };
  };

  const filterCourses = (courses: ICourse[] | null) => {
    if (!courses) return [];
    
    let filtered = [...courses];

    // Apply filter
    if (filter === 'in-progress') {
      filtered = filtered.filter(c => {
        const progress = c.progressData?.totalProgress || c.progress || 0;
        return progress > 0 && progress < 100;
      });
    } else if (filter === 'completed') {
      filtered = filtered.filter(c => (c.progressData?.totalProgress || c.progress || 0) >= 100);
    }

    // Apply sort
    if (sortBy === 'recent') {
      filtered.sort((a, b) => {
        const dateA = new Date(a.progressData?.lastWatchedAt || a.lastAccessed || 0).getTime();
        const dateB = new Date(b.progressData?.lastWatchedAt || b.lastAccessed || 0).getTime();
        return dateB - dateA;
      });
    } else if (sortBy === 'progress') {
      filtered.sort((a, b) => {
        const progressA = a.progressData?.totalProgress || a.progress || 0;
        const progressB = b.progressData?.totalProgress || b.progress || 0;
        return progressB - progressA;
      });
    } else if (sortBy === 'title') {
      filtered.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    }

    return filtered;
  };

  const handleContinueCourse = (courseId: string | undefined) => {
   const course= courses?.map((course)=>course)
    if (courseId) {
      // router.push(`/student/courses/${courseId}`);
      
      const firstChapter = course?.chapters[0];
      const firstSection = firstChapter.sections[0];
      router.push(
        `/student/courses/${course?.id}/chapters/${firstChapter.id}`,
        {
          scroll: false,
        }
      );
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Loading your courses...</p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">⚠️</div>
          <p className="text-slate-800 font-semibold mb-2">Error loading courses</p>
          <p className="text-slate-600">Please try refreshing the page</p>
        </div>
      </div>
    );
  }

  const stats = calculateStats(courses);
  const filteredCourses = filterCourses(courses);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-800 mb-2">My Learning Progress</h1>
          <p className="text-slate-600">Track your progress across all enrolled courses</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Total Courses</p>
                <p className="text-3xl font-bold text-slate-800">{stats.totalCourses}</p>
              </div>
              <BookOpen className="w-10 h-10 text-blue-500 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Avg Progress</p>
                <p className="text-3xl font-bold text-slate-800">{stats.avgProgress}%</p>
              </div>
              <TrendingUp className="w-10 h-10 text-green-500 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Completed</p>
                <p className="text-3xl font-bold text-slate-800">{stats.completed}</p>
              </div>
              <Award className="w-10 h-10 text-yellow-500 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">In Progress</p>
                <p className="text-3xl font-bold text-slate-800">{stats.inProgress}</p>
              </div>
              <PlayCircle className="w-10 h-10 text-purple-500 opacity-20" />
            </div>
          </div>
        </div>

        {/* Filters */}
        {filteredCourses.length > 0 && (
          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 mb-6">
            <div className="flex flex-wrap gap-4 items-center justify-between">
              <div className="flex gap-2">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filter === 'all' 
                      ? 'bg-blue-500 text-white' 
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  All Courses
                </button>
                <button
                  onClick={() => setFilter('in-progress')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filter === 'in-progress' 
                      ? 'bg-blue-500 text-white' 
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  In Progress
                </button>
                <button
                  onClick={() => setFilter('completed')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filter === 'completed' 
                      ? 'bg-blue-500 text-white' 
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Completed
                </button>
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="recent">Recently Accessed</option>
                <option value="progress">Progress</option>
                <option value="title">Title</option>
              </select>
            </div>
          </div>
        )}

        {/* Course Cards */}
        {filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredCourses.map((course) => {
              const progress = course.progressData?.totalProgress || course.progress || 0;
              const completedSections = course.progressData?.completedSections?.length || course.completedLessons || 0;
              const totalSections = course.chapters?.reduce((acc, ch) => acc + (ch.sections?.length || 0), 0) || 
                                   course.sections?.length || 
                                   course.totalLessons || 0;

              return (
                <div key={course.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
                  {/* Course Header with Thumbnail */}
                  <div className="relative h-48 bg-gradient-to-br from-blue-500 to-purple-600">
                    {course.image || course.thumbnails?.[0] ? (
                      <>
                        <img 
                          src={course.image || course.thumbnails?.[0]} 
                          alt={course.title || 'Course'}
                          className="w-full h-full object-cover opacity-50"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      </>
                    ) : null}
                    <div className="absolute bottom-4 left-4 right-4">
                      <h3 className="text-xl font-bold text-white mb-1">{course.title || 'Untitled Course'}</h3>
                      <p className="text-sm text-white/80">by {course.instructorName || 'Unknown Instructor'}</p>
                    </div>
                    <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full">
                      <span className="text-sm font-bold text-slate-800">{progress}%</span>
                    </div>
                  </div>

                  <div className="p-6">
                    {/* Progress Bar */}
                    <div className="mb-6">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium text-slate-700">Overall Progress</span>
                        <span className="text-xs text-slate-500">{getProgressStatus(progress)}</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                        <div
                          className={`h-full ${getProgressColor(progress)} transition-all duration-500 rounded-full`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Current Section Info */}
                    {(course.currentVideo || course.currentSection) && (
                      <div className="bg-blue-50 rounded-lg p-4 mb-4 border border-blue-100">
                        <div className="flex items-start gap-3">
                          <Video className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-blue-600 font-medium mb-1">CURRENTLY WATCHING</p>
                            <p className="text-sm font-semibold text-slate-800 truncate">
                              {course.currentVideo?.title || course.currentSection?.title || 'Continue where you left off'}
                            </p>
                            {course.currentChapter && (
                              <p className="text-xs text-slate-600 mt-1">
                                {course.currentChapter.title}
                                {course.currentSection && ` • ${course.currentSection.title}`}
                              </p>
                            )}
                            {course.progressData?.currentVideoTime && course.progressData.currentVideoTime > 0 && (
                              <p className="text-xs text-slate-500 mt-2">
                                Resume at {formatTime(course.progressData.currentVideoTime)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <div>
                          <p className="text-xs text-slate-600">Completed</p>
                          <p className="text-sm font-semibold text-slate-800">
                            {completedSections}/{totalSections} sections
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-blue-500" />
                        <div>
                          <p className="text-xs text-slate-600">Duration</p>
                          <p className="text-sm font-semibold text-slate-800">
                            {course.duration || 'N/A'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-purple-500" />
                        <div>
                          <p className="text-xs text-slate-600">Last Watched</p>
                          <p className="text-sm font-semibold text-slate-800">
                            {formatDate(course.progressData?.lastWatchedAt || course.lastAccessed)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-orange-500" />
                        <div>
                          <p className="text-xs text-slate-600">Level</p>
                          <p className="text-sm font-semibold text-slate-800">
                            {course.level || 'N/A'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Action Button */}
                    <button 
                      onClick={() => handleContinueCourse(course.id)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      <PlayCircle className="w-5 h-5" />
                      {progress === 0 ? 'Start Course' : progress >= 100 ? 'Review Course' : 'Continue Learning'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Empty State */
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200">
            <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-800 mb-2">
              {filter === 'all' ? 'No courses yet' : `No ${filter} courses`}
            </h3>
            <p className="text-slate-600 mb-6">
              {filter === 'all' 
                ? 'Start your learning journey by enrolling in a course' 
                : `You don't have any ${filter} courses yet`}
            </p>
            <button 
              onClick={() => filter === 'all' ? router.push('/courses') : setFilter('all')}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
            >
              {filter === 'all' ? 'Browse Courses' : 'View All Courses'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CourseProgressPage;
//
// import React, { useState } from 'react';
// import { BookOpen, Clock, CheckCircle, PlayCircle, Calendar, TrendingUp, Award, Video } from 'lucide-react';
// import {getEnrolledCourses} from '@/lib/firebase-services/users';
// import {useAuth} from '@/context/AuthContext';
// import useUserEnrolledCourses from '@/hooks/courses/useUserEnrolledCourses';
//
// // Mock data - replace with your actual data fetching
// const mockCourses = [
//   {
//     id: '1',
//     title: 'Complete Web Development Bootcamp',
//     thumbnail: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400',
//     instructor: 'John Doe',
//     progress: 65,
//     currentChapter: { title: 'React Fundamentals', id: 'ch3' },
//     currentSection: { title: 'State Management with Hooks', id: 'sec5' },
//     currentVideo: { 
//       title: 'Understanding useState Hook',
//       url: 'video-url',
//       duration: '15:30'
//     },
//     progressData: {
//       totalProgress: 65,
//       completedSections: ['sec1', 'sec2', 'sec3', 'sec4'],
//       currentVideoTime: 450,
//       lastWatchedAt: new Date('2024-01-10'),
//       enrolledAt: new Date('2023-12-01')
//     },
//     stats: {
//       totalSections: 12,
//       totalVideos: 48,
//       totalDuration: '24h 30m'
//     }
//   },
//   {
//     id: '2',
//     title: 'Advanced JavaScript Mastery',
//     thumbnail: 'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?w=400',
//     instructor: 'Jane Smith',
//     progress: 30,
//     currentChapter: { title: 'Async Programming', id: 'ch2' },
//     currentSection: { title: 'Promises and Async/Await', id: 'sec3' },
//     currentVideo: { 
//       title: 'Promise Chaining',
//       url: 'video-url',
//       duration: '12:45'
//     },
//     progressData: {
//       totalProgress: 30,
//       completedSections: ['sec1', 'sec2'],
//       currentVideoTime: 0,
//       lastWatchedAt: new Date('2024-01-09'),
//       enrolledAt: new Date('2024-01-01')
//     },
//     stats: {
//       totalSections: 10,
//       totalVideos: 35,
//       totalDuration: '18h 15m'
//     }
//   },
//   {
//     id: '3',
//     title: 'UI/UX Design Fundamentals',
//     thumbnail: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=400',
//     instructor: 'Mike Johnson',
//     progress: 90,
//     currentChapter: { title: 'Design Systems', id: 'ch5' },
//     currentSection: { title: 'Creating Style Guides', id: 'sec12' },
//     currentVideo: { 
//       title: 'Component Libraries',
//       url: 'video-url',
//       duration: '20:15'
//     },
//     progressData: {
//       totalProgress: 90,
//       completedSections: Array.from({ length: 11 }, (_, i) => `sec${i + 1}`),
//       currentVideoTime: 1200,
//       lastWatchedAt: new Date('2024-01-12'),
//       enrolledAt: new Date('2023-11-15')
//     },
//     stats: {
//       totalSections: 13,
//       totalVideos: 52,
//       totalDuration: '26h 00m'
//     }
//   }
// ];
//
// const CourseProgressPage = () => {
//   const [filter, setFilter] = useState('all');
//   const [sortBy, setSortBy] = useState('recent');
//   const {user} = useAuth()
//   const {data:courses} = useUserEnrolledCourses(user?.uid)
//   console.log(courses)
//
//   const formatDate = (date) => {
//     return new Intl.DateTimeFormat('en-US', { 
//       month: 'short', 
//       day: 'numeric',
//       year: 'numeric'
//     }).format(date);
//   };
//
//   const formatTime = (seconds) => {
//     const mins = Math.floor(seconds / 60);
//     const secs = seconds % 60;
//     return `${mins}:${secs.toString().padStart(2, '0')}`;
//   };
//
//   const getProgressColor = (progress) => {
//     if (progress >= 75) return 'bg-green-500';
//     if (progress >= 50) return 'bg-blue-500';
//     if (progress >= 25) return 'bg-yellow-500';
//     return 'bg-gray-400';
//   };
//
//   const getProgressStatus = (progress) => {
//     if (progress >= 75) return 'Almost there!';
//     if (progress >= 50) return 'Good progress';
//     if (progress >= 25) return 'Getting started';
//     return 'Just begun';
//   };
//
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
//       <div className="max-w-7xl mx-auto">
//         {/* Header */}
//         <div className="mb-8">
//           <h1 className="text-4xl font-bold text-slate-800 mb-2">My Learning Progress</h1>
//           <p className="text-slate-600">Track your progress across all enrolled courses</p>
//         </div>
//
//         {/* Stats Overview */}
//         <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
//           <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
//             <div className="flex items-center justify-between">
//               <div>
//                 <p className="text-sm text-slate-600 mb-1">Total Courses</p>
//                 <p className="text-3xl font-bold text-slate-800">{courses?.length}</p>
//               </div>
//               <BookOpen className="w-10 h-10 text-blue-500 opacity-20" />
//             </div>
//           </div>
//
//           <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
//             <div className="flex items-center justify-between">
//               <div>
//                 <p className="text-sm text-slate-600 mb-1">Avg Progress</p>
//                 <p className="text-3xl font-bold text-slate-800">
//                   {Math.round(courses?.reduce((acc, c) => acc + c?.progress, 0) / courses?.length)}%
//                 </p>
//               </div>
//               <TrendingUp className="w-10 h-10 text-green-500 opacity-20" />
//             </div>
//           </div>
//
//           <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
//             <div className="flex items-center justify-between">
//               <div>
//                 <p className="text-sm text-slate-600 mb-1">Completed</p>
//                 <p className="text-3xl font-bold text-slate-800">
//                   {courses?.filter(c => c.progress >= 100).length}
//                 </p>
//               </div>
//               <Award className="w-10 h-10 text-yellow-500 opacity-20" />
//             </div>
//           </div>
//
//           <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
//             <div className="flex items-center justify-between">
//               <div>
//                 <p className="text-sm text-slate-600 mb-1">In Progress</p>
//                 <p className="text-3xl font-bold text-slate-800">
//                   {mockCourses.filter(c => c.progress > 0 && c.progress < 100).length}
//                 </p>
//               </div>
//               <PlayCircle className="w-10 h-10 text-purple-500 opacity-20" />
//             </div>
//           </div>
//         </div>
//
//         {/* Filters */}
//         <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 mb-6">
//           <div className="flex flex-wrap gap-4 items-center justify-between">
//             <div className="flex gap-2">
//               <button
//                 onClick={() => setFilter('all')}
//                 className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
//                   filter === 'all' 
//                     ? 'bg-blue-500 text-white' 
//                     : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                 }`}
//               >
//                 All Courses
//               </button>
//               <button
//                 onClick={() => setFilter('in-progress')}
//                 className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
//                   filter === 'in-progress' 
//                     ? 'bg-blue-500 text-white' 
//                     : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                 }`}
//               >
//                 In Progress
//               </button>
//               <button
//                 onClick={() => setFilter('completed')}
//                 className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
//                   filter === 'completed' 
//                     ? 'bg-blue-500 text-white' 
//                     : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                 }`}
//               >
//                 Completed
//               </button>
//             </div>
//
//             <select
//               value={sortBy}
//               onChange={(e) => setSortBy(e.target.value)}
//               className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
//             >
//               <option value="recent">Recently Accessed</option>
//               <option value="progress">Progress</option>
//               <option value="title">Title</option>
//             </select>
//           </div>
//         </div>
//
//         {/* Course Cards */}
//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//           {courses?.map((course) => (
//             <div key={course.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
//               {/* Course Header with Thumbnail */}
//               <div className="relative h-48 bg-gradient-to-br from-blue-500 to-purple-600">
//                 <img 
//                   src={course.thumbnail} 
//                   alt={course.title}
//                   className="w-full h-full object-cover opacity-50"
//                 />
//                 <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
//                 <div className="absolute bottom-4 left-4 right-4">
//                   <h3 className="text-xl font-bold text-white mb-1">{course.title}</h3>
//                   <p className="text-sm text-white/80">by {course.instructorName}</p>
//                 </div>
//                 <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full">
//                   <span className="text-sm font-bold text-slate-800">{course.progress}%</span>
//                 </div>
//               </div>
//
//               <div className="p-6">
//                 {/* Progress Bar */}
//                 <div className="mb-6">
//                   <div className="flex justify-between items-center mb-2">
//                     <span className="text-sm font-medium text-slate-700">Overall Progress</span>
//                     <span className="text-xs text-slate-500">{getProgressStatus(course.progress)}</span>
//                   </div>
//                   <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
//                     <div
//                       className={`h-full ${getProgressColor(course.progress)} transition-all duration-500 rounded-full`}
//                       style={{ width: `${course.progress}%` }}
//                     />
//                   </div>
//                 </div>
//
//                 {/* Current Section Info */}
//                 {courses.map((course)=> course?.chapters?.map((currentChapter,index)=>(
//
//                 <div key={index} className="bg-blue-50 rounded-lg p-4 mb-4 border border-blue-100">
//                   <div className="flex items-start gap-3">
//                     <Video className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
//                     <div className="flex-1 min-w-0">
//                       <p className="text-xs text-blue-600 font-medium mb-1">CURRENTLY WATCHING</p>
//                       <p className="text-sm font-semibold text-slate-800 truncate">{course.currentVideo.title}</p>
//                       <p className="text-xs text-slate-600 mt-1">
//                         {currentChapter.title} • {currentChapter.sections.map((section)=>section.title)}
//                       </p>
//                       {course.progressData.currentVideoTime > 0 && (
//                         <p className="text-xs text-slate-500 mt-2">
//                           Resume at {formatTime(course.progressData.currentVideoTime)}
//                         </p>
//                       )}
//                     </div>
//                   </div>
//                 </div>
//                 )))}
//
//                 {/* Stats Grid */}
//                 <div className="grid grid-cols-2 gap-4 mb-4">
//                   <div className="flex items-center gap-2">
//                     <CheckCircle className="w-4 h-4 text-green-500" />
//                     <div>
//                       <p className="text-xs text-slate-600">Completed</p>
//                       <p className="text-sm font-semibold text-slate-800">
//                         {course.progressData.completedSections.length}/{course.stats.totalSections} sections
//                       </p>
//                     </div>
//                   </div>
//
//                   <div className="flex items-center gap-2">
//                     <Clock className="w-4 h-4 text-blue-500" />
//                     <div>
//                       <p className="text-xs text-slate-600">Duration</p>
//                       <p className="text-sm font-semibold text-slate-800">{course.stats.totalDuration}</p>
//                     </div>
//                   </div>
//
//                   <div className="flex items-center gap-2">
//                     <Calendar className="w-4 h-4 text-purple-500" />
//                     <div>
//                       <p className="text-xs text-slate-600">Last Watched</p>
//                       <p className="text-sm font-semibold text-slate-800">
//                         {formatDate(course.progressData.lastWatchedAt)}
//                       </p>
//                     </div>
//                   </div>
//
//                   <div className="flex items-center gap-2">
//                     <PlayCircle className="w-4 h-4 text-orange-500" />
//                     <div>
//                       <p className="text-xs text-slate-600">Total Videos</p>
//                       <p className="text-sm font-semibold text-slate-800">{course.stats.totalVideos}</p>
//                     </div>
//                   </div>
//                 </div>
//
//                 {/* Action Button */}
//                 <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2">
//                   <PlayCircle className="w-5 h-5" />
//                   {course.progress === 0 ? 'Start Course' : 'Continue Learning'}
//                 </button>
//               </div>
//             </div>
//           ))}
//         </div>
//
//         {/* Empty State */}
//         {mockCourses.length === 0 && (
//           <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200">
//             <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
//             <h3 className="text-xl font-semibold text-slate-800 mb-2">No courses yet</h3>
//             <p className="text-slate-600 mb-6">Start your learning journey by enrolling in a course</p>
//             <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors">
//               Browse Courses
//             </button>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };
//
// export default CourseProgressPage;
