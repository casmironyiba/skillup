// components/InstructorDashboard.tsx
'use client'
import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { 
  collection, 
  getDocs, 
  query, 
  where, 
  orderBy,
  updateDoc,
  doc
} from 'firebase/firestore'
import { db } from '@/lib/firebase-services/firebaseConfig'
import { useAuth } from '@/context/AuthContext'
import { 
  Plus, 
  BookOpen, 
  Clock, 
  Check, 
  XCircle, 
  CheckCircle,
  Eye,
  Edit,
  AlertCircle,
  MessageSquare,
  Calendar,
  DollarSign,
  Users,
  TrendingUp,
  RefreshCw
} from 'lucide-react'
import { ICourse } from '@/types/course'

const InstructorDashboard = () => {
  const { user } = useAuth()
  const [courses, setCourses] = useState<ICourse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notification, setNotification] = useState<{type: 'success' | 'error' | 'info', message: string} | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Statistics
  const totalCourses = courses.length
  const pendingCourses = courses.filter(course => course.status === 'Pending').length
  const approvedCourses = courses.filter(course => course.status === 'Approved').length
  const publishedCourses = courses.filter(course => course.status === 'Published').length
  const rejectedCourses = courses.filter(course => course.status === 'Rejected').length
  const totalRevenue = courses
    .filter(course => course.status === 'Published')
    .reduce((sum, course) => sum + ((course.enrollments?.length || 0) * (course.price || 0)), 0)
  const totalEnrollments = courses
    .filter(course => course.status === 'Published')
    .reduce((sum, course) => sum + (course.enrollments?.length || 0), 0)

  const fetchInstructorCourses = async () => {
    if (!user) return

    try {
      setIsRefreshing(true)
      const q = query(
        collection(db, 'courses'),
        where('instructorId', '==', user.uid)
        // orderBy('createdAt', 'desc') // Temporarily commented out until index is created
      )
      
      const querySnapshot = await getDocs(q)
      const fetchedCourses: ICourse[] = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as ICourse[]
      
      // Sort courses by createdAt in memory (since we can't use orderBy without index)
      fetchedCourses.sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0)
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0)
        return dateB.getTime() - dateA.getTime() // Descending order
      })
      
      setCourses(fetchedCourses)
      setError(null)
    } catch (error) {
      console.error('Error fetching instructor courses:', error)
      setError('Failed to load your courses. Please try again.')
      showNotification('error', 'Failed to load courses')
    } finally {
      setLoading(false)
      setIsRefreshing(false)
    }
  }

  const handleResubmitCourse = async (courseId: string) => {
    try {
      await updateDoc(doc(db, 'courses', courseId), {
        status: 'Pending',
        rejectionReason: null,
        lastUpdatedAt: new Date(),
        lastUpdatedBy: 'instructor'
      })
      
      const updatedCourses = courses.map(course =>
        course.id === courseId 
          ? { ...course, status: 'Pending' as const, rejectionReason: undefined }
          : course
      )
      setCourses(updatedCourses)
      showNotification('success', 'Course resubmitted for review')
    } catch (error) {
      console.error('Error resubmitting course:', error)
      showNotification('error', 'Failed to resubmit course')
    }
  }

  const showNotification = (type: 'success' | 'error' | 'info', message: string) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 5000)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'Approved':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'Published':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'Rejected':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'Draft':
        return 'bg-gray-100 text-gray-800 border-gray-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Pending':
        return <Clock className="w-4 h-4" />
      case 'Approved':
        return <Check className="w-4 h-4" />
      case 'Published':
        return <CheckCircle className="w-4 h-4" />
      case 'Rejected':
        return <XCircle className="w-4 h-4" />
      default:
        return <BookOpen className="w-4 h-4" />
    }
  }

  const getStatusMessage = (status: string) => {
    switch (status) {
      case 'Pending':
        return 'Your course is under review by our team.'
      case 'Approved':
        return 'Your course has been approved and will be published soon.'
      case 'Published':
        return 'Your course is live and available to students.'
      case 'Rejected':
        return 'Your course needs some changes before it can be approved.'
      case 'Draft':
        return 'Complete your course and submit it for review.'
      default:
        return ''
    }
  }

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A'
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    } catch (error) {
      return 'N/A'
    }
  }

  useEffect(() => {
    if (user) {
      fetchInstructorCourses()
    }
  }, [user])

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">Please log in to access your instructor dashboard.</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your courses...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 lg:p-6">
      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg flex items-center gap-3 ${
          notification.type === 'success' 
            ? 'bg-green-100 border border-green-200 text-green-800'
            : notification.type === 'error'
            ? 'bg-red-100 border border-red-200 text-red-800'
            : 'bg-blue-100 border border-blue-200 text-blue-800'
        }`}>
          {notification.type === 'success' ? (
            <CheckCircle className="w-5 h-5" />
          ) : notification.type === 'error' ? (
            <AlertCircle className="w-5 h-5" />
          ) : (
            <AlertCircle className="w-5 h-5" />
          )}
          <span className="font-medium">{notification.message}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Section */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Instructor Dashboard
              </h1>
              <p className="text-gray-600">
                Welcome back, {user.displayName || user.email}! Manage your courses and track their progress.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={fetchInstructorCourses}
                disabled={isRefreshing}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200 flex items-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <Link href="/instructor/createcourse">
                <button className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors duration-200 flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  Create Course
                </button>
              </Link>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Courses</p>
                <p className="text-3xl font-bold text-gray-900">{totalCourses}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <BookOpen className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Published</p>
                <p className="text-3xl font-bold text-green-600">{publishedCourses}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className="text-gray-600">Live and earning revenue</span>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Students</p>
                <p className="text-3xl font-bold text-purple-600">{totalEnrollments}</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-full">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
              <span className="text-green-600">Growing</span>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                <p className="text-3xl font-bold text-green-600">${totalRevenue.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-yellow-100 rounded-full">
                <DollarSign className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className="text-gray-600">From published courses</span>
            </div>
          </div>
        </div>

        {/* Quick Status Overview */}
        {(pendingCourses > 0 || rejectedCourses > 0) && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Course Status Updates</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingCourses > 0 && (
                <div className="flex items-center p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <Clock className="w-5 h-5 text-yellow-600 mr-3" />
                  <div>
                    <p className="font-medium text-yellow-800">
                      {pendingCourses} course{pendingCourses > 1 ? 's' : ''} pending review
                    </p>
                    <p className="text-sm text-yellow-700">Our team is reviewing your submissions</p>
                  </div>
                </div>
              )}
              {rejectedCourses > 0 && (
                <div className="flex items-center p-4 bg-red-50 border border-red-200 rounded-lg">
                  <XCircle className="w-5 h-5 text-red-600 mr-3" />
                  <div>
                    <p className="font-medium text-red-800">
                      {rejectedCourses} course{rejectedCourses > 1 ? 's' : ''} need{rejectedCourses === 1 ? 's' : ''} attention
                    </p>
                    <p className="text-sm text-red-700">Review feedback and resubmit</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Courses List */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Your Courses</h2>
          </div>
          
          {error && (
            <div className="p-6 text-center">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-red-600 font-medium">{error}</p>
              <button
                onClick={fetchInstructorCourses}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          )}

          {!error && courses.length === 0 && (
            <div className="p-12 text-center">
              <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No courses yet</h3>
              <p className="text-gray-600 mb-6">
                Get started by creating your first course. Share your knowledge with students around the world.
              </p>
              <Link href="/instructor/createcourse">
                <button className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors duration-200 flex items-center gap-2 mx-auto">
                  <Plus className="w-5 h-5" />
                  Create Your First Course
                </button>
              </Link>
            </div>
          )}

          {!error && courses.length > 0 && (
            <div className="divide-y divide-gray-200">
              {courses.map((course) => (
                <div key={course.id} className="p-6 hover:bg-gray-50 transition-colors duration-200">
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    {/* Course Image */}
                    <div className="flex-shrink-0">
                      <div className="w-20 h-20 bg-gray-200 rounded-lg overflow-hidden">
                        {course.thumbnail ? (
                          <img
                            src={course.thumbnail}
                            alt={course.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <BookOpen className="w-8 h-8 text-gray-400" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Course Info */}
                    <div className="flex-grow min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-2">
                        <div className="flex-grow min-w-0">
                          <h3 className="text-lg font-semibold text-gray-900 truncate">
                            {course.title}
                          </h3>
                          <p className="text-sm text-gray-600 line-clamp-2">
                            {course.description}
                          </p>
                        </div>
                        <div className="flex-shrink-0">
                          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(course.status)}`}>
                            {getStatusIcon(course.status)}
                            {course.status}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-3">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Created {formatDate(course.createdAt)}
                        </div>
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4" />
                          ${course.price || 0}
                        </div>
                        <div className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {course.enrollments?.length || 0} students
                        </div>
                        {course.category && (
                          <div className="px-2 py-1 bg-gray-100 rounded text-xs">
                            {course.category}
                          </div>
                        )}
                      </div>

                      {/* Status Message */}
                      <p className="text-sm text-gray-600 mb-3">
                        {getStatusMessage(course.status)}
                      </p>

                      {/* Rejection Reason */}
                      {course.status === 'Rejected' && course.rejectionReason && (
                        <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                          <div className="flex items-start gap-2">
                            <MessageSquare className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="text-sm font-medium text-red-800">Feedback from our team:</p>
                              <p className="text-sm text-red-700">{course.rejectionReason}</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex-shrink-0">
                      <div className="flex items-center gap-2">
                        {course.status === 'Published' && (
                          <Link href={`/courses/${course.id}`}>
                            <button className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors duration-200" title="View Course">
                              <Eye className="w-4 h-4" />
                            </button>
                          </Link>
                        )}
                        
                        <Link href={`/instructor/courses/${course.id}`}>
                          <button className="p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors duration-200" title="Edit Course">
                            <Edit className="w-4 h-4" />
                          </button>
                        </Link>

                        {course.status === 'Rejected' && (
                          <button
                            onClick={() => handleResubmitCourse(course.id)}
                            className="px-3 py-1 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors duration-200"
                          >
                            Resubmit
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default InstructorDashboard

