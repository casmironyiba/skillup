'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  DollarSign,
  Edit,
  Eye,
  Filter,
  Search,
  Trash2,
  Users,
} from 'lucide-react'
import type { CourseStatus, ICourse } from '@/types/user'

const API = '/api/admin/courses'

// The admin API sends `_id`; the instructor API sends `id`. Accept either.
type AdminCourse = ICourse & { _id?: string }
const idOf = (c: AdminCourse) => c.id || c._id || ''

type SortKey = 'title' | 'category' | 'price'
type Notice = { type: 'success' | 'error'; text: string }

interface Props {
  courses: AdminCourse[]
  /** Called after a course was deleted, so the parent can drop it from its own list */
  onDeleted?: (courseId: string) => void
}

const STATUS_STYLES: Record<CourseStatus, string> = {
  Draft: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200',
  Pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  Edited: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  Approved: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  Published: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  Rejected: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
}

const formatPrice = (price: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)

const formatDate = (iso?: string) => {
  if (!iso) return 'N/A'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? 'N/A'
    : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function SortIcon({ active, order }: { active: boolean; order: 'asc' | 'desc' }) {
  if (!active) return <ChevronsUpDown className="w-4 h-4 text-gray-400" />
  return order === 'asc' ? (
    <ChevronUp className="w-4 h-4 text-blue-600" />
  ) : (
    <ChevronDown className="w-4 h-4 text-blue-600" />
  )
}

export default function CoursesList({ courses, onDeleted }: Props) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [sortBy, setSortBy] = useState<SortKey>('title')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set())
  const [notice, setNotice] = useState<Notice | null>(null)

  // The notice disappears after 5 seconds
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), 5000)
    return () => clearTimeout(t)
  }, [notice])

  // Courses deleted here vanish immediately, even if the parent doesn't refetch
  const visibleCourses = useMemo(() => courses.filter((c) => !deletedIds.has(idOf(c))), [courses, deletedIds])

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(visibleCourses.map((c) => c.category).filter((c): c is string => !!c))).sort()],
    [visibleCourses]
  )

  const filteredCourses = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    const list = visibleCourses.filter((course) => {
      const matchesSearch =
        !q || (course.title ?? '').toLowerCase().includes(q) || (course.category ?? '').toLowerCase().includes(q)
      const matchesCategory = selectedCategory === 'all' || course.category === selectedCategory
      return matchesSearch && matchesCategory
    })

    const dir = sortOrder === 'asc' ? 1 : -1
    return list.sort((a, b) => {
      if (sortBy === 'price') return ((Number(a.price) || 0) - (Number(b.price) || 0)) * dir
      return (a[sortBy] ?? '').localeCompare(b[sortBy] ?? '') * dir
    })
  }, [visibleCourses, searchTerm, selectedCategory, sortBy, sortOrder])

  const handleSort = (field: SortKey) => {
    if (sortBy === field) setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))
    else {
      setSortBy(field)
      setSortOrder('asc')
    }
  }

  const handleDelete = async (course: AdminCourse) => {
    const id = idOf(course)
    if (
      !window.confirm(
        `Delete "${course.title}"? This permanently removes the course and its uploaded files. This cannot be undone.`
      )
    )
      return

    setDeletingId(id)
    try {
      const res = await fetch(API, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [id] }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok) throw new Error(json?.message || json?.error || 'Failed to delete course')
      if (!json?.deleted) throw new Error('Course not found. It may already be deleted.')

      setDeletedIds((prev) => new Set(prev).add(id))
      onDeleted?.(id)
      setNotice({
        type: 'success',
        text: json.assetsFailed
          ? `Course deleted, but ${json.assetsFailed} uploaded file(s) could not be removed from storage.`
          : 'Course deleted',
      })
    } catch (e: any) {
      setNotice({ type: 'error', text: e?.message || 'Failed to delete course' })
    } finally {
      setDeletingId(null)
    }
  }

  const sortableHeader = (field: SortKey, label: string, icon?: React.ReactNode) => (
    <th
      scope="col"
      aria-sort={sortBy === field ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
      className="text-left font-semibold text-gray-900 dark:text-white"
    >
      <button
        type="button"
        onClick={() => handleSort(field)}
        className="flex items-center gap-2 w-full py-4 px-6 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
      >
        {icon}
        {label}
        <SortIcon active={sortBy === field} order={sortOrder} />
      </button>
    </th>
  )

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="p-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold mb-2">Course Management</h2>
            <p className="text-blue-100">Manage and organize your course catalog</p>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <BookOpen className="w-4 h-4" />
            <span>
              {filteredCourses.length} course{filteredCourses.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search courses..."
              aria-label="Search courses"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="pl-10 pr-8 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent min-w-[150px]"
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category === 'all' ? 'All Categories' : category}
                </option>
              ))}
            </select>
          </div>

          <Link
            href="/admin/courses/new"
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors duration-200 flex items-center justify-center gap-2"
          >
            <BookOpen className="w-4 h-4" />
            Add Course
          </Link>
        </div>

        {notice && (
          <p
            role="status"
            className={`mt-4 px-3 py-2 rounded text-sm ${
              notice.type === 'success'
                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
            }`}
          >
            {notice.text}
          </p>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <tr>
              {sortableHeader('title', 'Course')}
              {sortableHeader('category', 'Category')}
              <th scope="col" className="text-left py-4 px-6 font-semibold text-gray-900 dark:text-white">
                Status
              </th>
              {sortableHeader('price', 'Price', <DollarSign className="w-4 h-4" />)}
              <th scope="col" className="text-left py-4 px-6 font-semibold text-gray-900 dark:text-white">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Created
                </div>
              </th>
              <th scope="col" className="text-left py-4 px-6 font-semibold text-gray-900 dark:text-white">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Enrollments
                </div>
              </th>
              <th scope="col" className="text-center py-4 px-6 font-semibold text-gray-900 dark:text-white">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredCourses.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12">
                  <div className="flex flex-col items-center gap-3">
                    <BookOpen className="w-12 h-12 text-gray-400" />
                    <p className="text-gray-500 dark:text-gray-400">No courses found</p>
                    <p className="text-sm text-gray-400">Try adjusting your search or filter criteria</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredCourses.map((course) => {
                const id = idOf(course)
                const thumb = course.image || course.thumbnails?.[0]
                const deleting = deletingId === id
                return (
                  <tr key={id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-150">
                    {/* Course */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-4">
                        <div className="relative w-16 h-12 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-700 flex-shrink-0">
                          {thumb ? (
                            <Image src={thumb} alt={course.title} fill unoptimized sizes="64px" className="object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <BookOpen className="w-6 h-6 text-gray-400" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-gray-900 dark:text-white truncate max-w-xs">
                            {course.title}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs">
                            {course.description || 'No description available'}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-4 px-6">
                      {course.category ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                          {course.category}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          STATUS_STYLES[course.status] ?? STATUS_STYLES.Draft
                        }`}
                      >
                        {course.status}
                      </span>
                    </td>

                    {/* Price */}
                    <td className="py-4 px-6">
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {course.price ? formatPrice(course.price) : 'Free'}
                      </span>
                    </td>

                    {/* Created */}
                    <td className="py-4 px-6 text-gray-500 dark:text-gray-400">{formatDate(course.createdAt)}</td>

                    {/* Enrollments */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                          <Users className="w-4 h-4 text-green-600 dark:text-green-400" />
                        </div>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {course.enrollmentCount ?? 0}
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-6">
                      <div className="flex items-center justify-center gap-2">
                        <Link
                          href={`/admin/courses/${id}`}
                          aria-label={`View ${course.title}`}
                          title="View"
                          className="p-2 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-lg transition-colors duration-200 group"
                        >
                          <Eye className="w-4 h-4 group-hover:scale-110 transition-transform" />
                        </Link>
                        <Link
                          href={`/admin/courses/${id}/edit`}
                          aria-label={`Edit ${course.title}`}
                          title="Edit"
                          className="p-2 text-green-600 hover:bg-green-100 dark:hover:bg-green-900 rounded-lg transition-colors duration-200 group"
                        >
                          <Edit className="w-4 h-4 group-hover:scale-110 transition-transform" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(course)}
                          disabled={deletingId !== null}
                          aria-label={`Delete ${course.title}`}
                          title="Delete"
                          className="p-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900 rounded-lg transition-colors duration-200 group disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {deleting ? (
                            <span className="block w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4 group-hover:scale-110 transition-transform" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      {filteredCourses.length > 0 && (
        <div className="p-4 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Showing {filteredCourses.length} of {visibleCourses.length} courses
          </div>
        </div>
      )}
    </div>
  )
}

