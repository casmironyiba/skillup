'use client'
import React, { useState, useEffect, ChangeEvent } from 'react'
import Link from 'next/link'
import { 
  collection, 
  getDocs, 
  deleteDoc, 
  doc, 
  updateDoc, 
  serverTimestamp,
  query,
  orderBy,
  where
} from 'firebase/firestore'
import { db } from '@/lib/firebase-services/firebaseConfig'
import {ICourse} from '@/types/course'
import { 
  Plus, 
  BookOpen, 
  TrendingUp, 
  Users, 
  DollarSign, 
  Search,
  Filter,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Eye,
  Edit,
  Trash2,
  Clock,
  XCircle,
  Check,
  X,
  MessageSquare,
  Calendar,
  User
} from 'lucide-react'

const AdminCourses = () => {
  const [courses, setCourses] = useState<ICourse[]>([])
  const [filteredCourses, setFilteredCourses] = useState<ICourse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [notification, setNotification] = useState<{type: 'success' | 'error', message: string} | null>(null)
  const [selectedCourse, setSelectedCourse] = useState<ICourse | null>(null)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  // Statistics based on status
  const totalCourses = courses.length
  const pendingCourses = courses.filter(course => course.status === 'Pending').length
  const approvedCourses = courses.filter(course => course.status === 'Approved').length
  const rejectedCourses = courses.filter(course => course.status === 'Rejected').length
  const publishedCourses = courses.filter(course => course.status === 'Published').length

  // Get unique categories and statuses for filters
  const categories = ['all', ...new Set(courses.map(course => course.category).filter(Boolean))]
  const statuses = ['all', 'Pending', 'Approved', 'Published', 'Rejected', 'Draft']

  const fetchCourses = async () => {
    try {
      setIsRefreshing(true)
      // Fetch all courses for admin view
      const querySnapshot = await getDocs(
        query(collection(db, 'courses'), orderBy('createdAt', 'desc'))
      )
      const fetchedCourses: ICourse[] = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as ICourse[]
      
      setCourses(fetchedCourses)
      setFilteredCourses(fetchedCourses)
      setError(null)
    } catch (error) {
      console.error('Error fetching courses:', error)
      setError('Failed to load courses. Please try again.')
      showNotification('error', 'Failed to load courses')
    } finally {
      setLoading(false)
      setIsRefreshing(false)
    }
  }

  const handleApproveCourse = async (courseId: string) => {
    setActionLoading(courseId)
    try {
      await updateDoc(doc(db, 'courses', courseId), {
        status: 'Approved',
        lastUpdatedAt: serverTimestamp(),
        lastUpdatedBy: 'admin',
        rejectionReason: null
      })
      
      const updatedCourses = courses.map(course =>
        course.id === courseId 
          ? { ...course, status: 'Approved' as const, rejectionReason: undefined }
          : course
      )
      setCourses(updatedCourses)
      applyFilters(updatedCourses)
      showNotification('success', 'Course approved successfully')
    } catch (error) {
      console.error('Error approving course:', error)
      showNotification('error', 'Failed to approve course')
    } finally {
      setActionLoading(null)
    }
  }

  const handlePublishCourse = async (courseId: string) => {
    setActionLoading(courseId)
    try {
      await updateDoc(doc(db, 'courses', courseId), {
        status: 'Published',
        lastUpdatedAt: serverTimestamp(),
        lastUpdatedBy: 'admin'
      })
      
      const updatedCourses = courses.map(course =>
        course.id === courseId 
          ? { ...course, status: 'Published' as const }
          : course
      )
      setCourses(updatedCourses)
      applyFilters(updatedCourses)
      showNotification('success', 'Course published successfully')
    } catch (error) {
      console.error('Error publishing course:', error)
      showNotification('error', 'Failed to publish course')
    } finally {
      setActionLoading(null)
    }
  }

  const handleRejectCourse = async () => {
    if (!selectedCourse || !rejectionReason.trim()) return
    
    setActionLoading(selectedCourse.id)
    try {
      await updateDoc(doc(db, 'courses', selectedCourse.id), {
        status: 'Rejected',
        rejectionReason: rejectionReason.trim(),
        lastUpdatedAt: serverTimestamp(),
        lastUpdatedBy: 'admin'
      })
      
      const updatedCourses = courses.map(course =>
        course.id === selectedCourse.id 
          ? { ...course, status: 'Rejected' as const, rejectionReason: rejectionReason.trim() }
          : course
      )
      setCourses(updatedCourses)
      applyFilters(updatedCourses)
      showNotification('success', 'Course rejected')
      setShowRejectModal(false)
      setRejectionReason('')
      setSelectedCourse(null)
    } catch (error) {
      console.error('Error rejecting course:', error)
      showNotification('error', 'Failed to reject course')
    } finally {
      setActionLoading(null)
    }
  }

  const handleDeleteCourse = async (courseId: string) => {
    if (!confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
      return
    }

    setActionLoading(courseId)
    try {
      await deleteDoc(doc(db, 'courses', courseId))
      const updatedCourses = courses.filter(course => course.id !== courseId)
      setCourses(updatedCourses)
      applyFilters(updatedCourses)
      showNotification('success', 'Course deleted successfully')
    } catch (error) {
      console.error('Error deleting course:', error)
      showNotification('error', 'Failed to delete course')
    } finally {
      setActionLoading(null)
    }
  }

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 5000)
  }

  const applyFilters = (coursesToFilter = courses) => {
    let filtered = coursesToFilter

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(course =>
        course?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course?.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course?.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course?.instructorName?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Apply category filter
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(course => course.category === selectedCategory)
    }

    // Apply status filter
    if (selectedStatus !== 'all') {
      filtered = filtered.filter(course => course.status === selectedStatus)
    }

    setFilteredCourses(filtered)
  }

  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value
    setSearchQuery(query)
  }

  const handleCategoryFilter = (category: string) => {
    setSelectedCategory(category)
  }

  const handleStatusFilter = (status: string) => {
    setSelectedStatus(status)
  }

  const exportCourses = () => {
    const csvContent = [
      ['Title', 'Instructor', 'Category', 'Status', 'Price', 'Level', 'Created At'],
      ...filteredCourses.map(course => [
        course.title || '',
        course.instructorName || '',
        course.category || '',
        course.status || '',
        course.price || '0',
        course.level || '',
        course.createdAt || ''
      ])
    ].map(row => row.join(',')).join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'admin-courses-export.csv'
    a.click()
    window.URL.revokeObjectURL(url)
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

  useEffect(() => {
    fetchCourses()
  }, [])

  useEffect(() => {
    applyFilters()
  }, [searchQuery, selectedCategory, selectedStatus, courses])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading courses...</p>
        </div>
      </div>
    )
  }

  if (error && !courses.length) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Error Loading Courses</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">{error}</p>
          <button
            onClick={fetchCourses}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors duration-200 flex items-center gap-2 mx-auto"
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 lg:p-6">
      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg flex items-center gap-3 ${
          notification.type === 'success' 
            ? 'bg-green-100 border border-green-200 text-green-800' 
            : 'bg-red-100 border border-red-200 text-red-800'
        }`}>
          {notification.type === 'success' ? (
            <CheckCircle className="w-5 h-5" />
          ) : (
            <AlertCircle className="w-5 h-5" />
          )}
          <span className="font-medium">{notification.message}</span>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedCourse && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center mb-4">
              <XCircle className="w-6 h-6 text-red-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Reject Course
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              Please provide a reason for rejecting "{selectedCourse.title}":
            </p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter rejection reason..."
              className="w-full h-32 p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              required
            />
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowRejectModal(false)
                  setRejectionReason('')
                  setSelectedCourse(null)
                }}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectCourse}
                disabled={!rejectionReason.trim() || actionLoading === selectedCourse.id}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {actionLoading === selectedCourse.id ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Rejecting...
                  </>
                ) : (
                  <>
                    <X className="w-4 h-4" />
                    Reject Course
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Section */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Admin Course Management
              </h1>
              <p className="text-gray-600 dark:text-gray-300">
                Review, approve, and manage all courses in the platform
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={fetchCourses}
                disabled={isRefreshing}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200 flex items-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                onClick={exportCourses}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200 flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Export
              </button>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Courses</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{totalCourses}</p>
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full">
                <BookOpen className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Pending</p>
                <p className="text-3xl font-bold text-yellow-600">{pendingCourses}</p>
              </div>
              <div className="p-3 bg-yellow-100 dark:bg-yellow-900 rounded-full">
                <Clock className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Approved</p>
                <p className="text-3xl font-bold text-green-600">{approvedCourses}</p>
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-900 rounded-full">
                <Check className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Published</p>
                <p className="text-3xl font-bold text-blue-600">{publishedCourses}</p>
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full">
                <CheckCircle className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Rejected</p>
                <p className="text-3xl font-bold text-red-600">{rejectedCourses}</p>
              </div>
              <div className="p-3 bg-red-100 dark:bg-red-900 rounded-full">
                <XCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filter Bar */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search courses by title, category, instructor..."
                value={searchQuery}
                onChange={handleSearch}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Status Filter */}
            <div className="flex gap-2 flex-wrap">
              {statuses.map(status => (
                <button
                  key={status}
                  onClick={() => handleStatusFilter(status)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 flex items-center gap-2 ${
                    selectedStatus === status
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                  }`}
                >
                  {status !== 'all' && getStatusIcon(status)}
                  {status === 'all' ? 'All Status' : status}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter */}
          <div className="flex gap-2 flex-wrap mt-4">
            {categories.map(category => (
              <button
                key={category}
                onClick={() => handleCategoryFilter(category)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
                  selectedCategory === category
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                }`}
              >
                {category === 'all' ? 'All Categories' : category}
              </button>
            ))}
          </div>

          {/* Results Info */}
          <div className="mt-4 flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
            <span>
              Showing {filteredCourses.length} of {totalCourses} courses
              {searchQuery && ` for "${searchQuery}"`}
              {selectedCategory !== 'all' && ` in ${selectedCategory}`}
              {selectedStatus !== 'all' && ` with status ${selectedStatus}`}
            </span>
            {(searchQuery || selectedCategory !== 'all' || selectedStatus !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('')
                  setSelectedCategory('all')
                  setSelectedStatus('all')
                }}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Courses List */}
        {courses.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-12 text-center">
            <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No courses found
            </h3>
            <p className="text-gray-600 dark:text-gray-300">
              Courses will appear here once instructors start creating them
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Course
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Instructor
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Created
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredCourses.map((course) => (
                    <tr key={course.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="h-12 w-12 flex-shrink-0">
                            <img
                              className="h-12 w-12 rounded-lg object-cover"
                              src={course.image || '/placeholder-course.jpg'}
                              alt={course.title}
                            />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {course.title}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              {course.category} • {course.level}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <User className="w-4 h-4 text-gray-400 mr-2" />
                          <div className="text-sm text-gray-900 dark:text-white">
                            {course.instructorName}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(course.status)}`}>
                          {getStatusIcon(course.status)}
                          {course.status}
                        </span>
                        {course.rejectionReason && (
                          <div className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" />
                            Rejection reason available
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                        ${course.price || 0}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {course.createdAt ? new Date(course.createdAt.seconds * 1000).toLocaleDateString() : 'Unknown'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {/* View Course */}
                          <button
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                            title="View Course"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Approve Button */}
                          {(course.status === 'Pending' || course.status === 'Rejected') && (
                            <button
                              onClick={() => handleApproveCourse(course.id)}
                              disabled={actionLoading === course.id}
                              className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors disabled:opacity-50"
                              title="Approve Course"
                            >
                              {actionLoading === course.id ? (
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600"></div>
                              ) : (
                                <Check className="w-4 h-4" />
                              )}
                            </button>
                          )}

                          {/* Publish Button */}
                          {course.status === 'Approved' && (
                            <button
                              onClick={() => handlePublishCourse(course.id)}
                              disabled={actionLoading === course.id}
                              className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors disabled:opacity-50"
                              title="Publish Course"
                            >
                              {actionLoading === course.id ? (
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                              ) : (
                                <CheckCircle className="w-4 h-4" />
                              )}
                            </button>
                          )}

                          {/* Reject Button */}
                          {(course.status === 'Pending' || course.status === 'Approved') && (
                            <button
                              onClick={() => {
                                setSelectedCourse(course)
                                setShowRejectModal(true)
                              }}
                              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                              title="Reject Course"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}

                          {/* Edit Button */}
                          <button
                            className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg transition-colors"
                            title="Edit Course"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          {/* Delete Button */}
                          <button
                            onClick={() => handleDeleteCourse(course.id)}
                            disabled={actionLoading === course.id}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
                            title="Delete Course"
                          >
                            {actionLoading === course.id ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredCourses.length === 0 && courses.length > 0 && (
              <div className="text-center py-12">
                <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No courses match your filters
                </h3>
                <p className="text-gray-600 dark:text-gray-300">
                  Try adjusting your search or filter criteria
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminCourses

