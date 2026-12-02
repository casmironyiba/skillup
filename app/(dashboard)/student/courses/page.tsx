'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Search, Filter, Grid3X3, LayoutList, BookOpen, Clock, Plus, RefreshCcw, Award, Target,
} from 'lucide-react'
import CourseCard from '@/components/CourseCard'
import Loading from '@/components/Loading'
import useMyCourses, { type EnrolledCourse } from '@/hooks/courses/useMyCourses'

const PAGE_BG = 'min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50'

const lastActivity = (c: EnrolledCourse) => (c.lastActivityAt ? Date.parse(c.lastActivityAt) : 0)

const Courses = () => {
  const router = useRouter()
  const { courses, stats, isLoading, error, unauthorized, refetch } = useMyCourses()
console.log(courses)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [sortBy, setSortBy] = useState('recent')

  const categories = useMemo(
    () => [...new Set(courses.map((c) => c.category).filter(Boolean))] as string[],
    [courses]
  )

  const filteredAndSortedCourses = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()

    const filtered = courses.filter((c) => {
      const matchesSearch =
        !term ||
        c.title?.toLowerCase().includes(term) ||
        c.description?.toLowerCase().includes(term) ||
        c.instructorName?.toLowerCase().includes(term)
      const matchesCategory = selectedCategory === 'all' || c.category === selectedCategory
      return matchesSearch && matchesCategory
    })

    switch (sortBy) {
      case 'alphabetical':
        filtered.sort((a, b) => (a.title ?? '').localeCompare(b.title ?? ''))
        break
      case 'instructor':
        filtered.sort((a, b) => (a.instructorName ?? '').localeCompare(b.instructorName ?? ''))
        break
      case 'category':
        filtered.sort((a, b) => (a.category ?? '').localeCompare(b.category ?? ''))
        break
      case 'price':
        filtered.sort((a, b) => (a.price ?? 0) - (b.price ?? 0))
        break
      default: // recent: most recently studied first
        filtered.sort((a, b) => lastActivity(b) - lastActivity(a))
    }
    return filtered
  }, [courses, searchTerm, selectedCategory, sortBy])

  // Opens the course player, which resumes at the last section the student was on
  const handleGoToCourse = (course: { id?: string }) => {
    router.push(`/student/courses/${course.id}`, { scroll: false })
  }

  const clearFilters = () => {
    setSearchTerm('')
    setSelectedCategory('all')
    setSortBy('recent')
  }

  if (isLoading) {
    return (
      <div className={PAGE_BG}>
        <div className="flex items-center justify-center min-h-screen">
          <Loading />
        </div>
      </div>
    )
  }

  if (unauthorized) {
    return (
      <div className={PAGE_BG}>
        <div className="flex items-center justify-center min-h-screen">
          <Card className="p-12 text-center max-w-md mx-auto shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <BookOpen className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Authentication Required</h2>
            <p className="text-gray-600 mb-6">Please sign in to access your personalized learning dashboard.</p>
            <Button
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              onClick={() => router.push('/auth/signin')}
            >
              Sign In to Continue
            </Button>
          </Card>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={PAGE_BG}>
        <div className="flex items-center justify-center min-h-screen">
          <Card className="p-12 text-center max-w-md mx-auto shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
            <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <RefreshCcw className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-red-600 mb-3">Something went wrong</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <Button onClick={refetch} className="bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700">
              <RefreshCcw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          </Card>
        </div>
      </div>
    )
  }

  if (courses.length === 0) {
    return (
      <div className={PAGE_BG}>
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-3 bg-white/60 backdrop-blur-sm rounded-full px-6 py-3 mb-6 shadow-lg">
              <BookOpen className="w-6 h-6 text-blue-600" />
              <span className="text-lg font-semibold text-gray-900">My Learning Journey</span>
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Start Your Learning Adventure</h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Discover amazing courses and begin your journey to mastering new skills
            </p>
          </div>

          <Card className="max-w-2xl mx-auto p-16 text-center shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-8">
              <Plus className="w-12 h-12 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">No Courses Yet</h2>
            <p className="text-gray-600 mb-8 text-lg">
              You haven&apos;t enrolled in any courses yet. Browse our catalog to find courses that match your interests and goals.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                onClick={() => router.push('/search')}
              >
                <Search className="w-5 h-5 mr-2" />
                Browse Courses
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-blue-200 text-blue-600 hover:bg-blue-50"
                onClick={() => router.push('/categories')}
              >
                <Filter className="w-5 h-5 mr-2" />
                Explore Categories
              </Button>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  const statCards = [
    { label: 'Enrolled Courses', value: stats.totalCourses, icon: BookOpen, grad: 'from-blue-500 to-blue-600' },
    { label: 'Completed', value: stats.completedCourses, icon: Award, grad: 'from-green-500 to-green-600' },
    { label: 'Learning Time', value: `${stats.learningHours}h`, icon: Clock, grad: 'from-purple-500 to-purple-600' },
    { label: 'Avg Progress', value: `${stats.averageProgress}%`, icon: Target, grad: 'from-orange-500 to-orange-600' },
  ]

  const hasFilters = searchTerm || selectedCategory !== 'all' || sortBy !== 'recent'

  return (
    <div className={PAGE_BG}>
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-6">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">My Learning Dashboard</h1>
            <p className="text-gray-600">Continue your journey to mastery</p>
          </div>
          <Button
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 mt-4 lg:mt-0"
            onClick={() => router.push('/search')}
          >
            <Plus className="w-4 h-4 mr-2" />
            Enroll in More Courses
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map(({ label, value, icon: Icon, grad }) => (
            <Card key={label} className="p-6 bg-white/60 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-shadow">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 bg-gradient-to-br ${grad} rounded-lg flex items-center justify-center`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{value}</p>
                  <p className="text-sm text-gray-600">{label}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Search and filters */}
        <Card className="p-6 bg-white/60 backdrop-blur-sm border-0 shadow-lg mb-8">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search by course name, instructor, or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white/80"
              />
            </div>

            <div className="flex gap-3">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-40 bg-white/80">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-32 bg-white/80">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Recent</SelectItem>
                  <SelectItem value="alphabetical">A-Z</SelectItem>
                  <SelectItem value="instructor">Instructor</SelectItem>
                  <SelectItem value="category">Category</SelectItem>
                  <SelectItem value="price">Price</SelectItem>
                </SelectContent>
              </Select>

              <div className="flex rounded-lg border border-gray-200 bg-white/80">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  className="rounded-r-none"
                  aria-label="Grid view"
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  className="rounded-l-none"
                  aria-label="List view"
                >
                  <LayoutList className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {hasFilters && (
            <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-gray-200">
              <span className="text-sm text-gray-600">Active filters:</span>
              {searchTerm && (
                <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                  Search: &quot;{searchTerm}&quot;
                </Badge>
              )}
              {selectedCategory !== 'all' && (
                <Badge variant="secondary" className="bg-green-100 text-green-700">
                  Category: {selectedCategory}
                </Badge>
              )}
              {sortBy !== 'recent' && (
                <Badge variant="secondary" className="bg-purple-100 text-purple-700">
                  Sort: {sortBy}
                </Badge>
              )}
              <Button variant="ghost" size="sm" onClick={clearFilters} className="ml-2">
                <RefreshCcw className="w-3 h-3 mr-1" />
                Clear
              </Button>
            </div>
          )}
        </Card>

        {/* Results */}
        {filteredAndSortedCourses.length === 0 ? (
          <Card className="max-w-2xl mx-auto p-16 text-center shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
            <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">No Courses Match Your Filters</h2>
            <p className="text-gray-600 mb-8">
              Try adjusting your search term or category filter to find what you&apos;re looking for.
            </p>
            <Button onClick={clearFilters} className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600">
              <RefreshCcw className="w-4 h-4 mr-2" />
              Clear All Filters
            </Button>
          </Card>
        ) : (
          <>
            <div className="flex items-center gap-3 mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                {filteredAndSortedCourses.length} Course{filteredAndSortedCourses.length !== 1 ? 's' : ''}
              </h2>
              {(searchTerm || selectedCategory !== 'all') && (
                <Badge variant="outline" className="bg-white/80">
                  Filtered from {courses.length} total
                </Badge>
              )}
            </div>

            <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8' : 'space-y-6'}>
              {filteredAndSortedCourses.map((course, index) => (
                <div
                  key={course.id}
                  className="animate-fade-in-up"
                  style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
                >
                  <CourseCard
                    course={course}
                    onGoToCourse={handleGoToCourse}
                    showProgress={true}
                    progress={course.progress}
                    variant={viewMode === 'list' ? 'compact' : 'default'}
                  />
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <style jsx>{`
        @keyframes fade-in-up {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in-up {
          animation: fade-in-up 0.5s ease-out forwards;
          opacity: 0;
        }
      `}</style>
    </div>
  )
}

export default Courses
