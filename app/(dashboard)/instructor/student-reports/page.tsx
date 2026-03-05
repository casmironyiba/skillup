'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Filter,
  Download,
  TrendingUp,
  TrendingDown,
  Award,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  BarChart3,
  Users,
  Calendar,
  FileText,
  ChevronDown,
  Eye,
  Mail,
  BookOpen,
  GraduationCap,
  Target,
} from 'lucide-react';
import { IStudent } from '@/types/student';
import { ICourse } from '@/types/user';
import { useGetInstructorCoursesQueryRealtime } from '@/hooks/courses/useGetCourseQuery';
import { useAuth } from '@/context/AuthContext';
import { useEnrolledCourseStudents } from '@/hooks/courses/useEnrolledCourseStudents';

interface CourseStudentReportProps {
  instructorId?: string;
  initialCourseId?: string;
}

export default function CourseStudentReportDashboard({
  initialCourseId,
}: CourseStudentReportProps) {
  const [selectedCourse, setSelectedCourse] = useState<ICourse | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'grade' | 'progress' | 'engagement'>('name');
  const [selectedStudent, setSelectedStudent] = useState<IStudent | null>(null);
  const [showCourseSelector, setShowCourseSelector] = useState(false);

  const { user: instructor } = useAuth();
  const instructorId = instructor?.uid;

  const { courses, loading: coursesLoading } = useGetInstructorCoursesQueryRealtime();

  // ✅ Use the hook to fetch real enrolled students for the selected course
  const {
    students = [],
    loading: studentsLoading,
  } = useEnrolledCourseStudents(selectedCourse?.id ?? null as any);

  const loading = coursesLoading || studentsLoading;

  // ✅ Auto-select course once courses are loaded
  useEffect(() => {
    if (!courses || courses.length === 0) return;

    if (initialCourseId) {
      // Try to find the course matching initialCourseId
      const match = courses.find((c: ICourse) => c.id === initialCourseId);
      setSelectedCourse(match ?? courses[0]);
    } else if (!selectedCourse) {
      // Default to first course if none selected
      setSelectedCourse(courses[0]);
    }
  }, [courses, initialCourseId]); // ✅ Don't include selectedCourse to avoid loop

  // Filter and sort students
  const filteredStudents = (students as IStudent[])
    .filter((student) => {
      const matchesSearch =
        student?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        student?.email?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesFilter = filterStatus === 'all' || student.status === filterStatus;
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'grade': return b.grade - a.grade;
        case 'progress': return b.progress - a.progress;
        case 'engagement': return b.engagement - a.engagement;
        default: return a.name.localeCompare(b.name);
      }
    });

  // Summary statistics
  const stats = {
    totalStudents: students.length,
    averageGrade: students.length
      ? students.reduce((sum: number, s: IStudent) => sum + s.grade, 0) / students.length
      : 0,
    averageProgress: students.length
      ? students.reduce((sum: number, s: IStudent) => sum + s.progress, 0) / students.length
      : 0,
    atRiskCount: students.filter(
      (s: IStudent) => s.status === 'at-risk' || s.status === 'struggling'
    ).length,
  };

  const getStatusColor = (status: IStudent['status']) => {
    const colors = {
      excellent: 'bg-emerald-100 text-emerald-700 border-emerald-200',
      good: 'bg-blue-100 text-blue-700 border-blue-200',
      average: 'bg-amber-100 text-amber-700 border-amber-200',
      struggling: 'bg-orange-100 text-orange-700 border-orange-200',
      'at-risk': 'bg-red-100 text-red-700 border-red-200',
    };
    return colors[status];
  };

  const getStatusIcon = (status: IStudent['status']) => {
    if (status === 'excellent' || status === 'good') return <TrendingUp className="w-4 h-4" />;
    if (status === 'at-risk' || status === 'struggling') return <TrendingDown className="w-4 h-4" />;
    return <AlertCircle className="w-4 h-4" />;
  };

  // ✅ Handle course change — resets student state via hook dependency
  const handleCourseSelect = (course: ICourse) => {
    setSelectedCourse(course);
    setShowCourseSelector(false);
    setSelectedStudent(null);
    setSearchQuery('');
    setFilterStatus('all');
  };

  if (coursesLoading && !selectedCourse) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600 font-medium">Loading courses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Course Header with Selector */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
          {/* Course Selector */}
          <div className="mb-6">
            <label className="text-sm font-medium text-slate-600 mb-2 block">Select Course</label>
            <div className="relative">
              <button
                onClick={() => setShowCourseSelector(!showCourseSelector)}
                className="w-full md:w-auto min-w-[400px] flex items-center justify-between gap-4 px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200"
              >
                <div className="flex items-center gap-3">
                  <BookOpen className="w-6 h-6" />
                  <div className="text-left">
                    <div className="font-semibold text-lg">
                      {selectedCourse?.code ?? 'Select a course'}
                    </div>
                    <div className="text-sm text-blue-100">
                      {selectedCourse?.title ?? ''}
                    </div>
                  </div>
                </div>
                <ChevronDown className={`w-5 h-5 transition-transform ${showCourseSelector ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {showCourseSelector && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute z-50 mt-2 w-full md:w-auto min-w-[400px] bg-red-100 rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
                  >
                    {courses.map((course: ICourse) => (
                      <button
                        key={course.id}
                        onClick={() => handleCourseSelect(course)}
                        className={`w-full px-6 py-4 text-left hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-b-0 ${selectedCourse?.id === course.id ? 'bg-blue-50' : ''
                          }`}
                      >
                        <div className="font-semibold text-slate-900">{course.code}</div>
                        <div className="text-sm text-slate-600">{course.title}</div>
                        {course.description && (
                          <div className="text-xs text-slate-500 mt-1">{course.description}</div>
                        )}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Course Info Banner */}
          {selectedCourse && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                    <FileText className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">{selectedCourse.totalAssignments ?? '—'}</div>
                    <div className="text-sm text-slate-600">Assignments</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                    <Target className="w-6 h-6 text-violet-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">{selectedCourse.totalQuizzes ?? '—'}</div>
                    <div className="text-sm text-slate-600">Quizzes</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                    <GraduationCap className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">{selectedCourse.totalClasses ?? '—'}</div>
                    <div className="text-sm text-slate-600">Classes</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-amber-600" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {selectedCourse.startDate
                        ? new Date(selectedCourse.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                        : '—'}
                      {' - '}
                      {selectedCourse.endDate
                        ? new Date(selectedCourse.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                        : '—'}
                    </div>
                    <div className="text-sm text-slate-600">Duration</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Student Performance Dashboard
              </h1>
              <p className="text-slate-600 mt-2">
                Track and analyze student progress{selectedCourse ? ` for ${selectedCourse.code}` : ''}
              </p>
            </div>
            <button className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-medium">
              <Download className="w-5 h-5" />
              Export Report
            </button>
          </div>

          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <motion.div whileHover={{ scale: 1.02 }} className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <Users className="w-8 h-8 opacity-80" />
                <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-medium">Total</div>
              </div>
              <div className="text-3xl font-bold mb-1">{stats.totalStudents}</div>
              <div className="text-blue-100 text-sm">Enrolled Students</div>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <Award className="w-8 h-8 opacity-80" />
                <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-medium">Average</div>
              </div>
              <div className="text-3xl font-bold mb-1">{stats.averageGrade.toFixed(1)}%</div>
              <div className="text-emerald-100 text-sm">Class Grade</div>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} className="bg-gradient-to-br from-violet-500 to-violet-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <BarChart3 className="w-8 h-8 opacity-80" />
                <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-medium">Progress</div>
              </div>
              <div className="text-3xl font-bold mb-1">{stats.averageProgress.toFixed(1)}%</div>
              <div className="text-violet-100 text-sm">Course Completion</div>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <AlertCircle className="w-8 h-8 opacity-80" />
                <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-medium">Alert</div>
              </div>
              <div className="text-3xl font-bold mb-1">{stats.atRiskCount}</div>
              <div className="text-red-100 text-sm">At-Risk Students</div>
            </motion.div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>

            <div className="relative">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="appearance-none px-6 py-3 pr-12 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white cursor-pointer min-w-[200px]"
              >
                <option value="all">All Students</option>
                <option value="excellent">Excellent</option>
                <option value="good">Good</option>
                <option value="average">Average</option>
                <option value="struggling">Struggling</option>
                <option value="at-risk">At Risk</option>
              </select>
              <Filter className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="appearance-none px-6 py-3 pr-12 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white cursor-pointer min-w-[180px]"
              >
                <option value="name">Sort by Name</option>
                <option value="grade">Sort by Grade</option>
                <option value="progress">Sort by Progress</option>
                <option value="engagement">Sort by Engagement</option>
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Students List */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          {/* ✅ Loading overlay for students */}
          {studentsLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="text-center">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-slate-500 text-sm">Loading students...</p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Student</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Status</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Progress</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Grade</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Assignments</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Attendance</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Engagement</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <AnimatePresence>
                    {filteredStudents.map((student, index) => (
                      <motion.tr
                        key={student.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ delay: index * 0.05 }}
                        className="hover:bg-slate-50 transition-colors cursor-pointer"
                        onClick={() => setSelectedStudent(student)}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold">
                              {student.name.split(' ').map((n: string) => n[0]).join('')}
                            </div>
                            <div>
                              <div className="font-semibold text-slate-900">{student.name}</div>
                              <div className="text-sm text-slate-500">{student.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${getStatusColor(student.status)}`}>
                            {getStatusIcon(student.status)}
                            {student.status.charAt(0).toUpperCase() + student.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-sm">
                              <span className="font-medium text-slate-700">{student.progress}%</span>
                            </div>
                            <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${student.progress}%` }}
                                transition={{ duration: 1, delay: index * 0.1 }}
                                className={`h-full rounded-full ${student.progress >= 80 ? 'bg-emerald-500' :
                                    student.progress >= 60 ? 'bg-blue-500' :
                                      student.progress >= 40 ? 'bg-amber-500' : 'bg-red-500'
                                  }`}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-lg font-bold ${student.grade >= 90 ? 'text-emerald-600' :
                              student.grade >= 80 ? 'text-blue-600' :
                                student.grade >= 70 ? 'text-amber-600' : 'text-red-600'
                            }`}>
                            {student.grade}%
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm space-y-1">
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                              <span className="text-slate-700">{student.assignments.completed}/{student.assignments.total}</span>
                            </div>
                            {student.assignments.missing > 0 && (
                              <div className="flex items-center gap-2">
                                <XCircle className="w-4 h-4 text-red-500" />
                                <span className="text-red-600 font-medium">{student.assignments.missing} missing</span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${student.attendance.percentage >= 90 ? 'bg-emerald-500' :
                                student.attendance.percentage >= 75 ? 'bg-amber-500' : 'bg-red-500'
                              }`} />
                            <span className="text-sm font-medium text-slate-700">{student.attendance.percentage}%</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${student.engagement >= 80 ? 'bg-emerald-500' :
                                    student.engagement >= 60 ? 'bg-blue-500' : 'bg-amber-500'
                                  }`}
                                style={{ width: `${student.engagement}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium text-slate-700">{student.engagement}%</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => { e.stopPropagation(); setSelectedStudent(student); }}
                              className="p-2 hover:bg-blue-50 rounded-lg transition-colors group"
                              title="View Details"
                            >
                              <Eye className="w-5 h-5 text-slate-400 group-hover:text-blue-600" />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); }}
                              className="p-2 hover:bg-blue-50 rounded-lg transition-colors group"
                              title="Send Email"
                            >
                              <Mail className="w-5 h-5 text-slate-400 group-hover:text-blue-600" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>

              {filteredStudents.length === 0 && (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500 font-medium">No students found</p>
                  <p className="text-slate-400 text-sm mt-1">
                    {students.length === 0
                      ? 'No students are enrolled in this course yet.'
                      : 'Try adjusting your search or filters.'}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Student Detail Modal */}
      <AnimatePresence>
        {selectedStudent && selectedCourse && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-6"
            onClick={() => setSelectedStudent(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-8 text-white">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-2xl font-bold">
                      {selectedStudent.name.split(' ').map((n: string) => n[0]).join('')}
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold">{selectedStudent.name}</h2>
                      <p className="text-blue-100 mt-1">{selectedStudent.email}</p>
                      <div className="flex items-center gap-2 mt-2 text-sm bg-white/20 px-3 py-1 rounded-lg w-fit">
                        <BookOpen className="w-4 h-4" />
                        <span>{selectedCourse.code} - {selectedCourse.title}</span>
                      </div>
                      <div className="flex items-center gap-4 mt-3 text-sm">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Enrolled: {new Date(selectedStudent.enrollmentDate).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          Last active: {new Date(selectedStudent.lastActive).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setSelectedStudent(null)} className="text-white/80 hover:text-white transition-colors">
                    <XCircle className="w-6 h-6" />
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="p-8 space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-4 border border-emerald-200">
                    <div className="text-emerald-600 text-sm font-medium mb-1">Overall Grade</div>
                    <div className="text-3xl font-bold text-emerald-700">{selectedStudent.grade}%</div>
                  </div>
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
                    <div className="text-blue-600 text-sm font-medium mb-1">Progress</div>
                    <div className="text-3xl font-bold text-blue-700">{selectedStudent.progress}%</div>
                  </div>
                  <div className="bg-gradient-to-br from-violet-50 to-violet-100 rounded-xl p-4 border border-violet-200">
                    <div className="text-violet-600 text-sm font-medium mb-1">Time Spent</div>
                    <div className="text-3xl font-bold text-violet-700">{selectedStudent.timeSpent}h</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Assignments */}
                  <div className="border border-slate-200 rounded-xl p-6">
                    <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                      <FileText className="w-5 h-5 text-blue-600" /> Assignments
                    </h3>
                    <div className="space-y-3">
                      {[
                        { label: 'Completed', value: `${selectedStudent.assignments.completed}/${selectedStudent.assignments.total}`, color: 'text-emerald-600' },
                        { label: 'On Time', value: selectedStudent.assignments.onTime, color: 'text-blue-600' },
                        { label: 'Late', value: selectedStudent.assignments.late, color: 'text-amber-600' },
                        { label: 'Missing', value: selectedStudent.assignments.missing, color: 'text-red-600' },
                      ].map(({ label, value, color }) => (
                        <div key={label} className="flex justify-between items-center">
                          <span className="text-slate-600">{label}</span>
                          <span className={`font-semibold ${color}`}>{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quizzes */}
                  <div className="border border-slate-200 rounded-xl p-6">
                    <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-violet-600" /> Quizzes
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Completed</span>
                        <span className="font-semibold">{selectedStudent.quizzes.completed}/{selectedStudent.quizzes.total}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Average Score</span>
                        <span className="font-semibold text-violet-600">{selectedStudent.quizzes.averageScore}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mt-2">
                        <div className="h-full bg-gradient-to-r from-violet-500 to-violet-600 rounded-full" style={{ width: `${selectedStudent.quizzes.averageScore}%` }} />
                      </div>
                    </div>
                  </div>

                  {/* Attendance */}
                  <div className="border border-slate-200 rounded-xl p-6">
                    <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Attendance
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Present</span>
                        <span className="font-semibold">{selectedStudent.attendance.present}/{selectedStudent.attendance.total}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Attendance Rate</span>
                        <span className="font-semibold text-emerald-600">{selectedStudent.attendance.percentage}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mt-2">
                        <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full" style={{ width: `${selectedStudent.attendance.percentage}%` }} />
                      </div>
                    </div>
                  </div>

                  {/* Engagement */}
                  <div className="border border-slate-200 rounded-xl p-6">
                    <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-blue-600" /> Engagement
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Engagement Score</span>
                        <span className="font-semibold text-blue-600">{selectedStudent.engagement}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full" style={{ width: `${selectedStudent.engagement}%` }} />
                      </div>
                      <div className="pt-2">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${getStatusColor(selectedStudent.status)}`}>
                          {getStatusIcon(selectedStudent.status)}
                          {selectedStudent.status.charAt(0).toUpperCase() + selectedStudent.status.slice(1)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-medium flex items-center justify-center gap-2">
                    <Mail className="w-5 h-5" /> Send Message
                  </button>
                  <button className="flex-1 px-6 py-3 border-2 border-slate-300 text-slate-700 rounded-xl hover:border-blue-600 hover:text-blue-600 transition-all duration-200 font-medium flex items-center justify-center gap-2">
                    <Download className="w-5 h-5" /> Export Report
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


// 'use client';
//
// import { useState, useEffect } from 'react';
// import { motion, AnimatePresence } from 'framer-motion';
// import {
//   Search,
//   Filter,
//   Download,
//   TrendingUp,
//   TrendingDown,
//   Award,
//   Clock,
//   CheckCircle2,
//   XCircle,
//   AlertCircle,
//   BarChart3,
//   Users,
//   Calendar,
//   FileText,
//   ChevronDown,
//   Eye,
//   Mail,
//   BookOpen,
//   GraduationCap,
//   Target,
// } from 'lucide-react';
// // import { ICourse, useGetInstructorCoursesQuery } from '@/types/user';
// import { IStudent } from '@/types/student';
// import { ICourse } from '@/types/user';
// import { useGetInstructorCoursesQueryRealtime } from '@/hooks/courses/useGetCourseQuery';
// import { useAuth } from '@/context/AuthContext';
// import { useEnrolledCourseStudents } from '@/hooks/courses/useEnrolledCourseStudents';
//
//
// interface CourseStudentReportProps {
//   instructorId: string;
//   initialCourseId?: string; // Optional: pre-select a course
// }
//
// export default function CourseStudentReportDashboard({
//   // instructorId, 
//   // initialCourseId 
// }: CourseStudentReportProps) {
//   const [selectedCourse, setSelectedCourse] = useState<ICourse | null>(null);
//   const [students, setStudents] = useState<IStudent[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [searchQuery, setSearchQuery] = useState('');
//   const [filterStatus, setFilterStatus] = useState<string>('all');
//   const [sortBy, setSortBy] = useState<'name' | 'grade' | 'progress' | 'engagement'>('name');
//   const [selectedStudent, setSelectedStudent] = useState<IStudent | null>(null);
//   const [showCourseSelector, setShowCourseSelector] = useState(false);
//
//   const { user: instructor, userData } = useAuth()
//   const instructorId = instructor?.uid
//   const { courses } = useGetInstructorCoursesQueryRealtime();
//   const enrolledStudents = courses.map((courses: ICourse) => courses.enrolledStudents)
//   console.log(enrolledStudents)
//   const initialCourseId = 'c3448e' //courses?.map((course) => course)
//   console.log(initialCourseId)
//   console.log(instructorId)
//   // Fetch instructor's courses
//   console.log(selectedCourse)
//   console.log(initialCourseId)
//   useEffect(() => {
//     try {
//       setLoading(true);
//
//       // Auto-select course if provided
//       if (initialCourseId) {
//         const course = courses.find((c: any) => c.id === initialCourseId);
//         if (course) setSelectedCourse(course);
//       } else if (courses.length > 0) {
//         setSelectedCourse(courses[0]);
//       }
//     } catch (error) {
//       console.error('Error fetching courses:', error);
//     } finally {
//       setLoading(false);
//     }
//
//     // fetchInstructorCourses();
//   }, [instructorId, courses]);
//
//   // Fetch students when course is selected
//   useEffect(() => {
//     if (selectedCourse) {
//       fetchStudents(selectedCourse.id);
//     }
//   }, [selectedCourse]);
//
//   const fetchInstructorCourses = async () => {
//   };
//
//   const fetchStudents = async (courseId: string) => {
//     try {
//       setLoading(true);
//       // Call your Firebase server action here
//       // const data = await getStudentReports(courseId);
//
//       // Mock data - different data per course
//       const mockDataMap: { [key: string]: IStudent[] } = {
//         CS101: [
//           {
//             id: '1',
//             name: 'Alice Johnson',
//             email: 'alice@example.com',
//             enrollmentDate: '2024-01-15',
//             lastActive: '2024-02-14',
//             progress: 85,
//             grade: 92,
//             status: 'excellent',
//             assignments: { completed: 17, total: 20, onTime: 15, late: 2, missing: 3 },
//             quizzes: { completed: 8, total: 10, averageScore: 88 },
//             attendance: { present: 28, total: 30, percentage: 93 },
//             timeSpent: 45,
//             engagement: 88,
//           },
//           {
//             id: '2',
//             name: 'Bob Smith',
//             email: 'bob@example.com',
//             enrollmentDate: '2024-01-16',
//             lastActive: '2024-02-13',
//             progress: 62,
//             grade: 74,
//             status: 'average',
//             assignments: { completed: 13, total: 20, onTime: 10, late: 3, missing: 7 },
//             quizzes: { completed: 6, total: 10, averageScore: 72 },
//             attendance: { present: 24, total: 30, percentage: 80 },
//             timeSpent: 32,
//             engagement: 65,
//           },
//           {
//             id: '3',
//             name: 'Carol Davis',
//             email: 'carol@example.com',
//             enrollmentDate: '2024-01-14',
//             lastActive: '2024-02-10',
//             progress: 45,
//             grade: 58,
//             status: 'at-risk',
//             assignments: { completed: 9, total: 20, onTime: 6, late: 3, missing: 11 },
//             quizzes: { completed: 4, total: 10, averageScore: 55 },
//             attendance: { present: 18, total: 30, percentage: 60 },
//             timeSpent: 18,
//             engagement: 42,
//           },
//         ],
//         CS201: [
//           {
//             id: '4',
//             name: 'David Lee',
//             email: 'david@example.com',
//             enrollmentDate: '2024-01-17',
//             lastActive: '2024-02-14',
//             progress: 78,
//             grade: 86,
//             status: 'good',
//             assignments: { completed: 12, total: 15, onTime: 11, late: 1, missing: 3 },
//             quizzes: { completed: 7, total: 8, averageScore: 84 },
//             attendance: { present: 26, total: 28, percentage: 93 },
//             timeSpent: 41,
//             engagement: 82,
//           },
//           {
//             id: '5',
//             name: 'Emma Wilson',
//             email: 'emma@example.com',
//             enrollmentDate: '2024-01-15',
//             lastActive: '2024-02-14',
//             progress: 90,
//             grade: 95,
//             status: 'excellent',
//             assignments: { completed: 14, total: 15, onTime: 14, late: 0, missing: 1 },
//             quizzes: { completed: 8, total: 8, averageScore: 94 },
//             attendance: { present: 28, total: 28, percentage: 100 },
//             timeSpent: 52,
//             engagement: 95,
//           },
//         ],
//         CS301: [
//           {
//             id: '6',
//             name: 'Frank Brown',
//             email: 'frank@example.com',
//             enrollmentDate: '2024-01-18',
//             lastActive: '2024-02-13',
//             progress: 70,
//             grade: 80,
//             status: 'good',
//             assignments: { completed: 9, total: 12, onTime: 8, late: 1, missing: 3 },
//             quizzes: { completed: 5, total: 6, averageScore: 82 },
//             attendance: { present: 22, total: 25, percentage: 88 },
//             timeSpent: 38,
//             engagement: 75,
//           },
//         ],
//       };
//
//       console.log(enrolledStudents)
//       setStudents(mockDataMap[courseId] || []);
//     } catch (error) {
//       console.error('Error fetching students:', error);
//     } finally {
//       setLoading(false);
//     }
//   };
//   // Filter and sort students
//   const filteredStudents = students
//     .filter(student => {
//       const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
//         student.email.toLowerCase().includes(searchQuery.toLowerCase());
//       const matchesFilter = filterStatus === 'all' || student.status === filterStatus;
//       return matchesSearch && matchesFilter;
//     })
//     .sort((a, b) => {
//       switch (sortBy) {
//         case 'grade':
//           return b.grade - a.grade;
//         case 'progress':
//           return b.progress - a.progress;
//         case 'engagement':
//           return b.engagement - a.engagement;
//         default:
//           return a.name.localeCompare(b.name);
//       }
//     });
//
//   // Calculate summary statistics
//   const stats = {
//     totalStudents: students.length,
//     averageGrade: students.reduce((sum, s) => sum + s.grade, 0) / students.length || 0,
//     averageProgress: students.reduce((sum, s) => sum + s.progress, 0) / students.length || 0,
//     atRiskCount: students.filter(s => s.status === 'at-risk' || s.status === 'struggling').length,
//   };
//
//   const getStatusColor = (status: IStudent['status']) => {
//     const colors = {
//       excellent: 'bg-emerald-100 text-emerald-700 border-emerald-200',
//       good: 'bg-blue-100 text-blue-700 border-blue-200',
//       average: 'bg-amber-100 text-amber-700 border-amber-200',
//       struggling: 'bg-orange-100 text-orange-700 border-orange-200',
//       'at-risk': 'bg-red-100 text-red-700 border-red-200',
//     };
//     return colors[status];
//   };
//
//   const getStatusIcon = (status: IStudent['status']) => {
//     if (status === 'excellent' || status === 'good') return <TrendingUp className="w-4 h-4" />;
//     if (status === 'at-risk' || status === 'struggling') return <TrendingDown className="w-4 h-4" />;
//     return <AlertCircle className="w-4 h-4" />;
//   };
//
//   if (loading && !selectedCourse) {
//     return (
//       <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
//         <div className="text-center">
//           <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
//           <p className="text-slate-600 font-medium">Loading courses...</p>
//         </div>
//       </div>
//     );
//   }
//
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-6">
//       <div className="max-w-7xl mx-auto space-y-6">
//         {/* Course Header with Selector */}
//         <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
//           {/* Course Selector */}
//           <div className="mb-6">
//             <label className="text-sm font-medium text-slate-600 mb-2 block">Select Course</label>
//             <div className="relative">
//               <button
//                 onClick={() => setShowCourseSelector(!showCourseSelector)}
//                 className="w-full md:w-auto min-w-[400px] flex items-center justify-between gap-4 px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200"
//               >
//                 <div className="flex items-center gap-3">
//                   <BookOpen className="w-6 h-6" />
//                   <div className="text-left">
//                     <div className="font-semibold text-lg">{selectedCourse?.code}</div>
//                     <div className="text-sm text-blue-100">{selectedCourse?.title}</div>
//                   </div>
//                 </div>
//                 <ChevronDown className={`w-5 h-5 transition-transform ${showCourseSelector ? 'rotate-180' : ''}`} />
//               </button>
//
//               {/* Course Dropdown */}
//               <AnimatePresence>
//                 {showCourseSelector && (
//                   <motion.div
//                     initial={{ opacity: 0, y: -10 }}
//                     animate={{ opacity: 1, y: 0 }}
//                     exit={{ opacity: 0, y: -10 }}
//                     className="absolute z-50 mt-2 w-full md:w-auto min-w-[400px] bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
//                   >
//                     {courses.map((course) => (
//                       <button
//                         key={course.id}
//                         onClick={() => {
//                           setSelectedCourse(course);
//                           setShowCourseSelector(false);
//                         }}
//                         className={`w-full px-6 py-4 text-left hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-b-0 ${selectedCourse?.id === course.id ? 'bg-blue-50' : ''
//                           }`}
//                       >
//                         <div className="font-semibold text-slate-900">{course.code}</div>
//                         <div className="text-sm text-slate-600">{course.title}</div>
//                         {course.description && (
//                           <div className="text-xs text-slate-500 mt-1">{course.description}</div>
//                         )}
//                       </button>
//                     ))}
//                   </motion.div>
//                 )}
//               </AnimatePresence>
//             </div>
//           </div>
//
//           {/* Course Info Banner */}
//           {selectedCourse && (
//             <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100 mb-6">
//               <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
//                 <div className="flex items-center gap-3">
//                   <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
//                     <FileText className="w-6 h-6 text-blue-600" />
//                   </div>
//                   <div>
//                     <div className="text-2xl font-bold text-slate-900">{selectedCourse.totalAssignments}</div>
//                     <div className="text-sm text-slate-600">Assignments</div>
//                   </div>
//                 </div>
//                 <div className="flex items-center gap-3">
//                   <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
//                     <Target className="w-6 h-6 text-violet-600" />
//                   </div>
//                   <div>
//                     <div className="text-2xl font-bold text-slate-900">{selectedCourse.totalQuizzes}</div>
//                     <div className="text-sm text-slate-600">Quizzes</div>
//                   </div>
//                 </div>
//                 <div className="flex items-center gap-3">
//                   <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
//                     <GraduationCap className="w-6 h-6 text-emerald-600" />
//                   </div>
//                   <div>
//                     <div className="text-2xl font-bold text-slate-900">{selectedCourse.totalClasses}</div>
//                     <div className="text-sm text-slate-600">Classes</div>
//                   </div>
//                 </div>
//                 <div className="flex items-center gap-3">
//                   <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
//                     <Calendar className="w-6 h-6 text-amber-600" />
//                   </div>
//                   <div>
//                     <div className="text-sm font-semibold text-slate-900">
//                       {new Date(selectedCourse.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
//                       {' - '}
//                       {new Date(selectedCourse.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
//                     </div>
//                     <div className="text-sm text-slate-600">Duration</div>
//                   </div>
//                 </div>
//               </div>
//             </div>
//           )}
//
//           {/* Header */}
//           <div className="flex items-center justify-between mb-6">
//             <div>
//               <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
//                 Student Performance Dashboard
//               </h1>
//               <p className="text-slate-600 mt-2">Track and analyze student progress for {selectedCourse?.code}</p>
//             </div>
//             <button className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-medium">
//               <Download className="w-5 h-5" />
//               Export Report
//             </button>
//           </div>
//
//           {/* Statistics Cards */}
//           <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
//             <motion.div
//               whileHover={{ scale: 1.02 }}
//               className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg"
//             >
//               <div className="flex items-center justify-between mb-2">
//                 <Users className="w-8 h-8 opacity-80" />
//                 <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-medium">Total</div>
//               </div>
//               <div className="text-3xl font-bold mb-1">{stats.totalStudents}</div>
//               <div className="text-blue-100 text-sm">Enrolled Students</div>
//             </motion.div>
//
//             <motion.div
//               whileHover={{ scale: 1.02 }}
//               className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-6 text-white shadow-lg"
//             >
//               <div className="flex items-center justify-between mb-2">
//                 <Award className="w-8 h-8 opacity-80" />
//                 <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-medium">Average</div>
//               </div>
//               <div className="text-3xl font-bold mb-1">{stats.averageGrade.toFixed(1)}%</div>
//               <div className="text-emerald-100 text-sm">Class Grade</div>
//             </motion.div>
//
//             <motion.div
//               whileHover={{ scale: 1.02 }}
//               className="bg-gradient-to-br from-violet-500 to-violet-600 rounded-xl p-6 text-white shadow-lg"
//             >
//               <div className="flex items-center justify-between mb-2">
//                 <BarChart3 className="w-8 h-8 opacity-80" />
//                 <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-medium">Progress</div>
//               </div>
//               <div className="text-3xl font-bold mb-1">{stats.averageProgress.toFixed(1)}%</div>
//               <div className="text-violet-100 text-sm">Course Completion</div>
//             </motion.div>
//
//             <motion.div
//               whileHover={{ scale: 1.02 }}
//               className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-6 text-white shadow-lg"
//             >
//               <div className="flex items-center justify-between mb-2">
//                 <AlertCircle className="w-8 h-8 opacity-80" />
//                 <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-medium">Alert</div>
//               </div>
//               <div className="text-3xl font-bold mb-1">{stats.atRiskCount}</div>
//               <div className="text-red-100 text-sm">At-Risk Students</div>
//             </motion.div>
//           </div>
//         </div>
//
//         {/* Filters and Search */}
//         <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6">
//           <div className="flex flex-col md:flex-row gap-4">
//             {/* Search */}
//             <div className="flex-1 relative">
//               <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
//               <input
//                 type="text"
//                 placeholder="Search by name or email..."
//                 value={searchQuery}
//                 onChange={(e) => setSearchQuery(e.target.value)}
//                 className="w-full pl-12 pr-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//               />
//             </div>
//
//             {/* Filter by Status */}
//             <div className="relative">
//               <select
//                 value={filterStatus}
//                 onChange={(e) => setFilterStatus(e.target.value)}
//                 className="appearance-none px-6 py-3 pr-12 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white cursor-pointer min-w-[200px]"
//               >
//                 <option value="all">All Students</option>
//                 <option value="excellent">Excellent</option>
//                 <option value="good">Good</option>
//                 <option value="average">Average</option>
//                 <option value="struggling">Struggling</option>
//                 <option value="at-risk">At Risk</option>
//               </select>
//               <Filter className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
//             </div>
//
//             {/* Sort By */}
//             <div className="relative">
//               <select
//                 value={sortBy}
//                 onChange={(e) => setSortBy(e.target.value as any)}
//                 className="appearance-none px-6 py-3 pr-12 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white cursor-pointer min-w-[180px]"
//               >
//                 <option value="name">Sort by Name</option>
//                 <option value="grade">Sort by Grade</option>
//                 <option value="progress">Sort by Progress</option>
//                 <option value="engagement">Sort by Engagement</option>
//               </select>
//               <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
//             </div>
//           </div>
//         </div>
//
//         {/* Students List */}
//         <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
//           <div className="overflow-x-auto">
//             <table className="w-full">
//               <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
//                 <tr>
//                   <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Student</th>
//                   <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Status</th>
//                   <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Progress</th>
//                   <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Grade</th>
//                   <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Assignments</th>
//                   <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Attendance</th>
//                   <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Engagement</th>
//                   <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Actions</th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-slate-100">
//                 <AnimatePresence>
//                   {filteredStudents.map((student, index) => (
//                     <motion.tr
//                       key={student.id}
//                       initial={{ opacity: 0, y: 20 }}
//                       animate={{ opacity: 1, y: 0 }}
//                       exit={{ opacity: 0, y: -20 }}
//                       transition={{ delay: index * 0.05 }}
//                       className="hover:bg-slate-50 transition-colors cursor-pointer"
//                       onClick={() => setSelectedStudent(student)}
//                     >
//                       <td className="px-6 py-4">
//                         <div className="flex items-center gap-3">
//                           <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold">
//                             {student.name.split(' ').map(n => n[0]).join('')}
//                           </div>
//                           <div>
//                             <div className="font-semibold text-slate-900">{student.name}</div>
//                             <div className="text-sm text-slate-500">{student.email}</div>
//                           </div>
//                         </div>
//                       </td>
//                       <td className="px-6 py-4">
//                         <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${getStatusColor(student.status)}`}>
//                           {getStatusIcon(student.status)}
//                           {student.status.charAt(0).toUpperCase() + student.status.slice(1)}
//                         </span>
//                       </td>
//                       <td className="px-6 py-4">
//                         <div className="space-y-1">
//                           <div className="flex items-center justify-between text-sm">
//                             <span className="font-medium text-slate-700">{student.progress}%</span>
//                           </div>
//                           <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
//                             <motion.div
//                               initial={{ width: 0 }}
//                               animate={{ width: `${student.progress}%` }}
//                               transition={{ duration: 1, delay: index * 0.1 }}
//                               className={`h-full rounded-full ${student.progress >= 80 ? 'bg-emerald-500' :
//                                 student.progress >= 60 ? 'bg-blue-500' :
//                                   student.progress >= 40 ? 'bg-amber-500' : 'bg-red-500'
//                                 }`}
//                             />
//                           </div>
//                         </div>
//                       </td>
//                       <td className="px-6 py-4">
//                         <div className="flex items-center gap-2">
//                           <span className={`text-lg font-bold ${student.grade >= 90 ? 'text-emerald-600' :
//                             student.grade >= 80 ? 'text-blue-600' :
//                               student.grade >= 70 ? 'text-amber-600' : 'text-red-600'
//                             }`}>
//                             {student.grade}%
//                           </span>
//                         </div>
//                       </td>
//                       <td className="px-6 py-4">
//                         <div className="text-sm space-y-1">
//                           <div className="flex items-center gap-2">
//                             <CheckCircle2 className="w-4 h-4 text-emerald-500" />
//                             <span className="text-slate-700">{student.assignments.completed}/{student.assignments.total}</span>
//                           </div>
//                           {student.assignments.missing > 0 && (
//                             <div className="flex items-center gap-2">
//                               <XCircle className="w-4 h-4 text-red-500" />
//                               <span className="text-red-600 font-medium">{student.assignments.missing} missing</span>
//                             </div>
//                           )}
//                         </div>
//                       </td>
//                       <td className="px-6 py-4">
//                         <div className="flex items-center gap-2">
//                           <div className={`w-2 h-2 rounded-full ${student.attendance.percentage >= 90 ? 'bg-emerald-500' :
//                             student.attendance.percentage >= 75 ? 'bg-amber-500' : 'bg-red-500'
//                             }`} />
//                           <span className="text-sm font-medium text-slate-700">
//                             {student.attendance.percentage}%
//                           </span>
//                         </div>
//                       </td>
//                       <td className="px-6 py-4">
//                         <div className="flex items-center gap-2">
//                           <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
//                             <div
//                               className={`h-full rounded-full ${student.engagement >= 80 ? 'bg-emerald-500' :
//                                 student.engagement >= 60 ? 'bg-blue-500' : 'bg-amber-500'
//                                 }`}
//                               style={{ width: `${student.engagement}%` }}
//                             />
//                           </div>
//                           <span className="text-sm font-medium text-slate-700">{student.engagement}%</span>
//                         </div>
//                       </td>
//                       <td className="px-6 py-4">
//                         <div className="flex items-center gap-2">
//                           <button
//                             onClick={(e) => {
//                               e.stopPropagation();
//                               setSelectedStudent(student);
//                             }}
//                             className="p-2 hover:bg-blue-50 rounded-lg transition-colors group"
//                             title="View Details"
//                           >
//                             <Eye className="w-5 h-5 text-slate-400 group-hover:text-blue-600" />
//                           </button>
//                           <button
//                             onClick={(e) => {
//                               e.stopPropagation();
//                               // Handle email action
//                             }}
//                             className="p-2 hover:bg-blue-50 rounded-lg transition-colors group"
//                             title="Send Email"
//                           >
//                             <Mail className="w-5 h-5 text-slate-400 group-hover:text-blue-600" />
//                           </button>
//                         </div>
//                       </td>
//                     </motion.tr>
//                   ))}
//                 </AnimatePresence>
//               </tbody>
//             </table>
//           </div>
//
//           {filteredStudents.length === 0 && (
//             <div className="text-center py-12">
//               <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
//               <p className="text-slate-500 font-medium">No students found</p>
//               <p className="text-slate-400 text-sm mt-1">Try adjusting your search or filters</p>
//             </div>
//           )}
//         </div>
//       </div>
//
//       {/* Student Detail Modal - Same as before */}
//       <AnimatePresence>
//         {selectedStudent && selectedCourse && (
//           <motion.div
//             initial={{ opacity: 0 }}
//             animate={{ opacity: 1 }}
//             exit={{ opacity: 0 }}
//             className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-6"
//             onClick={() => setSelectedStudent(null)}
//           >
//             <motion.div
//               initial={{ scale: 0.9, opacity: 0 }}
//               animate={{ scale: 1, opacity: 1 }}
//               exit={{ scale: 0.9, opacity: 0 }}
//               className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
//               onClick={(e) => e.stopPropagation()}
//             >
//               {/* Modal Header */}
//               <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-8 text-white">
//                 <div className="flex items-start justify-between">
//                   <div className="flex items-center gap-4">
//                     <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-2xl font-bold">
//                       {selectedStudent.name.split(' ').map(n => n[0]).join('')}
//                     </div>
//                     <div>
//                       <h2 className="text-2xl font-bold">{selectedStudent.name}</h2>
//                       <p className="text-blue-100 mt-1">{selectedStudent.email}</p>
//                       <div className="flex items-center gap-2 mt-2 text-sm bg-white/20 px-3 py-1 rounded-lg w-fit">
//                         <BookOpen className="w-4 h-4" />
//                         <span>{selectedCourse.code} - {selectedCourse.title}</span>
//                       </div>
//                       <div className="flex items-center gap-4 mt-3 text-sm">
//                         <span className="flex items-center gap-1">
//                           <Calendar className="w-4 h-4" />
//                           Enrolled: {new Date(selectedStudent.enrollmentDate).toLocaleDateString()}
//                         </span>
//                         <span className="flex items-center gap-1">
//                           <Clock className="w-4 h-4" />
//                           Last active: {new Date(selectedStudent.lastActive).toLocaleDateString()}
//                         </span>
//                       </div>
//                     </div>
//                   </div>
//                   <button
//                     onClick={() => setSelectedStudent(null)}
//                     className="text-white/80 hover:text-white transition-colors"
//                   >
//                     <XCircle className="w-6 h-6" />
//                   </button>
//                 </div>
//               </div>
//
//               {/* Modal Content */}
//               <div className="p-8 space-y-6">
//                 {/* Quick Stats */}
//                 <div className="grid grid-cols-3 gap-4">
//                   <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-4 border border-emerald-200">
//                     <div className="text-emerald-600 text-sm font-medium mb-1">Overall Grade</div>
//                     <div className="text-3xl font-bold text-emerald-700">{selectedStudent.grade}%</div>
//                   </div>
//                   <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
//                     <div className="text-blue-600 text-sm font-medium mb-1">Progress</div>
//                     <div className="text-3xl font-bold text-blue-700">{selectedStudent.progress}%</div>
//                   </div>
//                   <div className="bg-gradient-to-br from-violet-50 to-violet-100 rounded-xl p-4 border border-violet-200">
//                     <div className="text-violet-600 text-sm font-medium mb-1">Time Spent</div>
//                     <div className="text-3xl font-bold text-violet-700">{selectedStudent.timeSpent}h</div>
//                   </div>
//                 </div>
//
//                 {/* Detailed Metrics */}
//                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//                   {/* Assignments */}
//                   <div className="border border-slate-200 rounded-xl p-6">
//                     <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
//                       <FileText className="w-5 h-5 text-blue-600" />
//                       Assignments
//                     </h3>
//                     <div className="space-y-3">
//                       <div className="flex justify-between items-center">
//                         <span className="text-slate-600">Completed</span>
//                         <span className="font-semibold text-emerald-600">{selectedStudent.assignments.completed}/{selectedStudent.assignments.total}</span>
//                       </div>
//                       <div className="flex justify-between items-center">
//                         <span className="text-slate-600">On Time</span>
//                         <span className="font-semibold text-blue-600">{selectedStudent.assignments.onTime}</span>
//                       </div>
//                       <div className="flex justify-between items-center">
//                         <span className="text-slate-600">Late</span>
//                         <span className="font-semibold text-amber-600">{selectedStudent.assignments.late}</span>
//                       </div>
//                       <div className="flex justify-between items-center">
//                         <span className="text-slate-600">Missing</span>
//                         <span className="font-semibold text-red-600">{selectedStudent.assignments.missing}</span>
//                       </div>
//                     </div>
//                   </div>
//
//                   {/* Quizzes */}
//                   <div className="border border-slate-200 rounded-xl p-6">
//                     <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
//                       <BarChart3 className="w-5 h-5 text-violet-600" />
//                       Quizzes
//                     </h3>
//                     <div className="space-y-3">
//                       <div className="flex justify-between items-center">
//                         <span className="text-slate-600">Completed</span>
//                         <span className="font-semibold">{selectedStudent.quizzes.completed}/{selectedStudent.quizzes.total}</span>
//                       </div>
//                       <div className="flex justify-between items-center">
//                         <span className="text-slate-600">Average Score</span>
//                         <span className="font-semibold text-violet-600">{selectedStudent.quizzes.averageScore}%</span>
//                       </div>
//                       <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mt-2">
//                         <div
//                           className="h-full bg-gradient-to-r from-violet-500 to-violet-600 rounded-full"
//                           style={{ width: `${selectedStudent.quizzes.averageScore}%` }}
//                         />
//                       </div>
//                     </div>
//                   </div>
//
//                   {/* Attendance */}
//                   <div className="border border-slate-200 rounded-xl p-6">
//                     <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
//                       <CheckCircle2 className="w-5 h-5 text-emerald-600" />
//                       Attendance
//                     </h3>
//                     <div className="space-y-3">
//                       <div className="flex justify-between items-center">
//                         <span className="text-slate-600">Present</span>
//                         <span className="font-semibold">{selectedStudent.attendance.present}/{selectedStudent.attendance.total}</span>
//                       </div>
//                       <div className="flex justify-between items-center">
//                         <span className="text-slate-600">Attendance Rate</span>
//                         <span className="font-semibold text-emerald-600">{selectedStudent.attendance.percentage}%</span>
//                       </div>
//                       <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mt-2">
//                         <div
//                           className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full"
//                           style={{ width: `${selectedStudent.attendance.percentage}%` }}
//                         />
//                       </div>
//                     </div>
//                   </div>
//
//                   {/* Engagement */}
//                   <div className="border border-slate-200 rounded-xl p-6">
//                     <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
//                       <TrendingUp className="w-5 h-5 text-blue-600" />
//                       Engagement
//                     </h3>
//                     <div className="space-y-3">
//                       <div className="flex justify-between items-center">
//                         <span className="text-slate-600">Engagement Score</span>
//                         <span className="font-semibold text-blue-600">{selectedStudent.engagement}%</span>
//                       </div>
//                       <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
//                         <div
//                           className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full"
//                           style={{ width: `${selectedStudent.engagement}%` }}
//                         />
//                       </div>
//                       <div className="pt-2">
//                         <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${getStatusColor(selectedStudent.status)}`}>
//                           {getStatusIcon(selectedStudent.status)}
//                           {selectedStudent.status.charAt(0).toUpperCase() + selectedStudent.status.slice(1)}
//                         </div>
//                       </div>
//                     </div>
//                   </div>
//                 </div>
//
//                 {/* Actions */}
//                 <div className="flex gap-3 pt-4">
//                   <button className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-medium flex items-center justify-center gap-2">
//                     <Mail className="w-5 h-5" />
//                     Send Message
//                   </button>
//                   <button className="flex-1 px-6 py-3 border-2 border-slate-300 text-slate-700 rounded-xl hover:border-blue-600 hover:text-blue-600 transition-all duration-200 font-medium flex items-center justify-center gap-2">
//                     <Download className="w-5 h-5" />
//                     Export Report
//                   </button>
//                 </div>
//               </div>
//             </motion.div>
//           </motion.div>
//         )}
//       </AnimatePresence>
//     </div>
//   );
// }
//
