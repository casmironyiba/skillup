'use client';

import { useState, useEffect, useMemo } from 'react';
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

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface Course {
  id: string;
  title: string;
  code: string;
  description?: string;
  totalAssignments: number;
  totalQuizzes: number;
  totalClasses: number;
  startDate: string;
  endDate: string;
}

interface Student {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  enrollmentDate: string;
  lastActive: string | null;
  progress: number;
  grade: number;
  status: 'excellent' | 'good' | 'average' | 'struggling' | 'at-risk';
  assignments: {
    completed: number;
    total: number;
    onTime: number;
    late: number;
    missing: number;
  };
  quizzes: {
    completed: number;
    total: number;
    averageScore: number;
  };
  attendance: {
    present: number;
    total: number;
    percentage: number;
  };
  timeSpent: number; // hours
  engagement: number; // 0-100
}

interface CourseStudentReportProps {
  instructorId: string;
  initialCourseId?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const formatDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString() : '—');

const shortDate = (d: string) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const getInitials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const getStatusColor = (status: Student['status']) => {
  const colors = {
    excellent: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    good: 'bg-blue-100 text-blue-700 border-blue-200',
    average: 'bg-amber-100 text-amber-700 border-amber-200',
    struggling: 'bg-orange-100 text-orange-700 border-orange-200',
    'at-risk': 'bg-red-100 text-red-700 border-red-200',
  };
  return colors[status];
};

const getStatusIcon = (status: Student['status']) => {
  if (status === 'excellent' || status === 'good') return <TrendingUp className="w-4 h-4" />;
  if (status === 'at-risk' || status === 'struggling') return <TrendingDown className="w-4 h-4" />;
  return <AlertCircle className="w-4 h-4" />;
};

function StatusBadge({ status }: { status: Student['status'] }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${getStatusColor(
        status
      )}`}
    >
      {getStatusIcon(status)}
      {capitalize(status)}
    </span>
  );
}

function ProgressBar({ value, gradient }: { value: number; gradient: string }) {
  return (
    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${gradient}`} style={{ width: `${value}%` }} />
    </div>
  );
}

function MetricRow({
  label,
  value,
  valueClass = '',
}: {
  label: string;
  value: React.ReactNode;
  valueClass?: string;
}) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-slate-600">{label}</span>
      <span className={`font-semibold ${valueClass}`}>{value}</span>
    </div>
  );
}

function MetricCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="border border-slate-200 rounded-xl p-6">
      <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
        {icon}
        {title}
      </h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function SummaryCard({
  gradient,
  icon,
  badge,
  value,
  label,
  labelClass,
}: {
  gradient: string;
  icon: React.ReactNode;
  badge: string;
  value: React.ReactNode;
  label: string;
  labelClass: string;
}) {
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className={`bg-gradient-to-br ${gradient} rounded-xl p-6 text-white shadow-lg`}
    >
      <div className="flex items-center justify-between mb-2">
        {icon}
        <div className="bg-white/20 rounded-lg px-3 py-1 text-sm font-medium">{badge}</div>
      </div>
      <div className="text-3xl font-bold mb-1">{value}</div>
      <div className={`${labelClass} text-sm`}>{label}</div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function CourseStudentReportDashboard({
  instructorId,
  initialCourseId,
}: CourseStudentReportProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'grade' | 'progress' | 'engagement'>('name');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showCourseSelector, setShowCourseSelector] = useState(false);

  const courseId = selectedCourse?.id;

  // Instructor's courses. The fetch lives inside the effect, so there is no
  // unstable function in the dependency array (fixes react-hooks/exhaustive-deps).
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        setCoursesLoading(true);
        setError(null);
        const res = await fetch(
          `/api/instructor/courses?instructorId=${encodeURIComponent(instructorId)}`,
          { signal: controller.signal }
        );
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error || 'Failed to load courses');
        const list: Course[] = json.courses;
        setCourses(list);
        setSelectedCourse(
          (prev) =>
            list.find((c) => c.id === prev?.id) ??
            list.find((c) => c.id === initialCourseId) ??
            list[0] ??
            null
        );
      } catch (e: any) {
        if (e?.name !== 'AbortError') setError(e?.message || 'Failed to load courses');
      } finally {
        if (!controller.signal.aborted) setCoursesLoading(false);
      }
    })();
    return () => controller.abort();
  }, [instructorId, initialCourseId]);

  // Students of the selected course
  useEffect(() => {
    if (!courseId) {
      setStudents([]);
      return;
    }
    const controller = new AbortController();
    (async () => {
      try {
        setStudentsLoading(true);
        setError(null);
        const res = await fetch(`/api/instructor/courses/${courseId}/students`, {
          signal: controller.signal,
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error || 'Failed to load students');
        setStudents(json.students);
      } catch (e: any) {
        if (e?.name !== 'AbortError') setError(e?.message || 'Failed to load students');
      } finally {
        if (!controller.signal.aborted) setStudentsLoading(false);
      }
    })();
    return () => controller.abort();
  }, [courseId]);

  // Filter and sort students
  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return students
      .filter(
        (s) =>
          (s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)) &&
          (filterStatus === 'all' || s.status === filterStatus)
      )
      .sort((a, b) => {
        switch (sortBy) {
          case 'grade':
            return b.grade - a.grade;
          case 'progress':
            return b.progress - a.progress;
          case 'engagement':
            return b.engagement - a.engagement;
          default:
            return a.name.localeCompare(b.name);
        }
      });
  }, [students, searchQuery, filterStatus, sortBy]);

  // Summary statistics
  const stats = useMemo(() => {
    const n = students.length;
    return {
      totalStudents: n,
      averageGrade: n ? students.reduce((sum, s) => sum + s.grade, 0) / n : 0,
      averageProgress: n ? students.reduce((sum, s) => sum + s.progress, 0) / n : 0,
      atRiskCount: students.filter((s) => s.status === 'at-risk' || s.status === 'struggling').length,
    };
  }, [students]);

  const exportReport = (list: Student[]) => {
    if (!selectedCourse || list.length === 0) return;
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      [
        'Name',
        'Email',
        'Status',
        'Progress %',
        'Grade %',
        'Assignments done',
        'Assignments missing',
        'Quiz avg %',
        'Attendance %',
        'Engagement %',
        'Hours spent',
        'Last active',
      ],
      ...list.map((s) => [
        s.name,
        s.email,
        s.status,
        s.progress,
        s.grade,
        `${s.assignments.completed}/${s.assignments.total}`,
        s.assignments.missing,
        s.quizzes.averageScore,
        s.attendance.percentage,
        s.engagement,
        s.timeSpent,
        s.lastActive ?? '',
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedCourse.code.replace(/\s+/g, '-')}-report-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const emailStudent = (s: Student) => {
    const subject = encodeURIComponent(`${selectedCourse?.code ?? 'Course'} update`);
    const body = encodeURIComponent(`Hi ${s.name.split(' ')[0]},\n\n`);
    window.location.href = `mailto:${s.email}?subject=${subject}&body=${body}`;
  };

  // -------------------------------------------------------------------------
  // Loading / empty states
  // -------------------------------------------------------------------------
  if (coursesLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading courses...</p>
        </div>
      </div>
    );
  }

  if (!selectedCourse) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-900">
            {error ? 'Could not load courses' : 'No courses yet'}
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            {error ?? 'Courses you teach will appear here.'}
          </p>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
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
                    <div className="font-semibold text-lg">{selectedCourse.code}</div>
                    <div className="text-sm text-blue-100">{selectedCourse.title}</div>
                  </div>
                </div>
                <ChevronDown
                  className={`w-5 h-5 transition-transform ${showCourseSelector ? 'rotate-180' : ''}`}
                />
              </button>

              <AnimatePresence>
                {showCourseSelector && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute z-50 mt-2 w-full md:w-auto min-w-[400px] bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
                  >
                    {courses.map((course) => (
                      <button
                        key={course.id}
                        onClick={() => {
                          setSelectedCourse(course);
                          setShowCourseSelector(false);
                        }}
                        className={`w-full px-6 py-4 text-left hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-b-0 ${
                          selectedCourse.id === course.id ? 'bg-blue-50' : ''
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
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { icon: <FileText className="w-6 h-6 text-blue-600" />, value: selectedCourse.totalAssignments, label: 'Assignments' },
                { icon: <Target className="w-6 h-6 text-violet-600" />, value: selectedCourse.totalQuizzes, label: 'Quizzes' },
                { icon: <GraduationCap className="w-6 h-6 text-emerald-600" />, value: selectedCourse.totalClasses, label: 'Classes' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                    {item.icon}
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">{item.value}</div>
                    <div className="text-sm text-slate-600">{item.label}</div>
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {shortDate(selectedCourse.startDate)} - {shortDate(selectedCourse.endDate)}
                  </div>
                  <div className="text-sm text-slate-600">Duration</div>
                </div>
              </div>
            </div>
          </div>

          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Student Performance Dashboard
              </h1>
              <p className="text-slate-600 mt-2">
                Track and analyze student progress for {selectedCourse.code}
              </p>
            </div>
            <button
              onClick={() => exportReport(filteredStudents)}
              disabled={filteredStudents.length === 0}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-5 h-5" />
              Export Report
            </button>
          </div>

          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <SummaryCard
              gradient="from-blue-500 to-blue-600"
              icon={<Users className="w-8 h-8 opacity-80" />}
              badge="Total"
              value={stats.totalStudents}
              label="Enrolled Students"
              labelClass="text-blue-100"
            />
            <SummaryCard
              gradient="from-emerald-500 to-emerald-600"
              icon={<Award className="w-8 h-8 opacity-80" />}
              badge="Average"
              value={`${stats.averageGrade.toFixed(1)}%`}
              label="Class Grade"
              labelClass="text-emerald-100"
            />
            <SummaryCard
              gradient="from-violet-500 to-violet-600"
              icon={<BarChart3 className="w-8 h-8 opacity-80" />}
              badge="Progress"
              value={`${stats.averageProgress.toFixed(1)}%`}
              label="Course Completion"
              labelClass="text-violet-100"
            />
            <SummaryCard
              gradient="from-red-500 to-red-600"
              icon={<AlertCircle className="w-8 h-8 opacity-80" />}
              badge="Alert"
              value={stats.atRiskCount}
              label="At-Risk Students"
              labelClass="text-red-100"
            />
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
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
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
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                <tr>
                  {['Student', 'Status', 'Progress', 'Grade', 'Assignments', 'Attendance', 'Engagement', 'Actions'].map(
                    (h) => (
                      <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                        {h}
                      </th>
                    )
                  )}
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
                      transition={{ delay: Math.min(index, 20) * 0.05 }}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                      onClick={() => setSelectedStudent(student)}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold">
                            {getInitials(student.name)}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">{student.name}</div>
                            <div className="text-sm text-slate-500">{student.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={student.status} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <span className="text-sm font-medium text-slate-700">{student.progress}%</span>
                          <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${student.progress}%` }}
                              transition={{ duration: 1, delay: Math.min(index, 20) * 0.1 }}
                              className={`h-full rounded-full ${
                                student.progress >= 80
                                  ? 'bg-emerald-500'
                                  : student.progress >= 60
                                  ? 'bg-blue-500'
                                  : student.progress >= 40
                                  ? 'bg-amber-500'
                                  : 'bg-red-500'
                              }`}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`text-lg font-bold ${
                            student.grade >= 90
                              ? 'text-emerald-600'
                              : student.grade >= 80
                              ? 'text-blue-600'
                              : student.grade >= 70
                              ? 'text-amber-600'
                              : 'text-red-600'
                          }`}
                        >
                          {student.grade}%
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm space-y-1">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            <span className="text-slate-700">
                              {student.assignments.completed}/{student.assignments.total}
                            </span>
                          </div>
                          {student.assignments.missing > 0 && (
                            <div className="flex items-center gap-2">
                              <XCircle className="w-4 h-4 text-red-500" />
                              <span className="text-red-600 font-medium">
                                {student.assignments.missing} missing
                              </span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-2 h-2 rounded-full ${
                              student.attendance.percentage >= 90
                                ? 'bg-emerald-500'
                                : student.attendance.percentage >= 75
                                ? 'bg-amber-500'
                                : 'bg-red-500'
                            }`}
                          />
                          <span className="text-sm font-medium text-slate-700">
                            {student.attendance.percentage}%
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                student.engagement >= 80
                                  ? 'bg-emerald-500'
                                  : student.engagement >= 60
                                  ? 'bg-blue-500'
                                  : 'bg-amber-500'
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
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedStudent(student);
                            }}
                            className="p-2 hover:bg-blue-50 rounded-lg transition-colors group"
                            title="View Details"
                          >
                            <Eye className="w-5 h-5 text-slate-400 group-hover:text-blue-600" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              emailStudent(student);
                            }}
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
          </div>

          {studentsLoading && (
            <div className="py-8 text-center text-sm text-slate-500">Loading students…</div>
          )}
          {error && !studentsLoading && (
            <div className="py-8 text-center text-sm text-red-600">{error}</div>
          )}
          {!studentsLoading && !error && filteredStudents.length === 0 && (
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 font-medium">No students found</p>
              <p className="text-slate-400 text-sm mt-1">
                {students.length === 0
                  ? 'No students are enrolled in this course yet'
                  : 'Try adjusting your search or filters'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Student Detail Modal */}
      <AnimatePresence>
        {selectedStudent && (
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
                      {getInitials(selectedStudent.name)}
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold">{selectedStudent.name}</h2>
                      <p className="text-blue-100 mt-1">{selectedStudent.email}</p>
                      <div className="flex items-center gap-2 mt-2 text-sm bg-white/20 px-3 py-1 rounded-lg w-fit">
                        <BookOpen className="w-4 h-4" />
                        <span>
                          {selectedCourse.code} - {selectedCourse.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 mt-3 text-sm">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Enrolled: {formatDate(selectedStudent.enrollmentDate)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          Last active: {formatDate(selectedStudent.lastActive)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedStudent(null)}
                    className="text-white/80 hover:text-white transition-colors"
                    aria-label="Close"
                  >
                    <XCircle className="w-6 h-6" />
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="p-8 space-y-6">
                {/* Quick Stats */}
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

                {/* Detailed Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <MetricCard title="Assignments" icon={<FileText className="w-5 h-5 text-blue-600" />}>
                    <MetricRow
                      label="Completed"
                      value={`${selectedStudent.assignments.completed}/${selectedStudent.assignments.total}`}
                      valueClass="text-emerald-600"
                    />
                    <MetricRow label="On Time" value={selectedStudent.assignments.onTime} valueClass="text-blue-600" />
                    <MetricRow label="Late" value={selectedStudent.assignments.late} valueClass="text-amber-600" />
                    <MetricRow label="Missing" value={selectedStudent.assignments.missing} valueClass="text-red-600" />
                  </MetricCard>

                  <MetricCard title="Quizzes" icon={<BarChart3 className="w-5 h-5 text-violet-600" />}>
                    <MetricRow
                      label="Completed"
                      value={`${selectedStudent.quizzes.completed}/${selectedStudent.quizzes.total}`}
                    />
                    <MetricRow
                      label="Average Score"
                      value={`${selectedStudent.quizzes.averageScore}%`}
                      valueClass="text-violet-600"
                    />
                    <ProgressBar
                      value={selectedStudent.quizzes.averageScore}
                      gradient="bg-gradient-to-r from-violet-500 to-violet-600"
                    />
                  </MetricCard>

                  <MetricCard title="Attendance" icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}>
                    <MetricRow
                      label="Present"
                      value={`${selectedStudent.attendance.present}/${selectedStudent.attendance.total}`}
                    />
                    <MetricRow
                      label="Attendance Rate"
                      value={`${selectedStudent.attendance.percentage}%`}
                      valueClass="text-emerald-600"
                    />
                    <ProgressBar
                      value={selectedStudent.attendance.percentage}
                      gradient="bg-gradient-to-r from-emerald-500 to-emerald-600"
                    />
                  </MetricCard>

                  <MetricCard title="Engagement" icon={<TrendingUp className="w-5 h-5 text-blue-600" />}>
                    <MetricRow
                      label="Engagement Score"
                      value={`${selectedStudent.engagement}%`}
                      valueClass="text-blue-600"
                    />
                    <ProgressBar
                      value={selectedStudent.engagement}
                      gradient="bg-gradient-to-r from-blue-500 to-blue-600"
                    />
                    <div className="pt-2">
                      <StatusBadge status={selectedStudent.status} />
                    </div>
                  </MetricCard>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => emailStudent(selectedStudent)}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-medium flex items-center justify-center gap-2"
                  >
                    <Mail className="w-5 h-5" />
                    Send Message
                  </button>
                  <button
                    onClick={() => exportReport([selectedStudent])}
                    className="flex-1 px-6 py-3 border-2 border-slate-300 text-slate-700 rounded-xl hover:border-blue-600 hover:text-blue-600 transition-all duration-200 font-medium flex items-center justify-center gap-2"
                  >
                    <Download className="w-5 h-5" />
                    Export Report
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
