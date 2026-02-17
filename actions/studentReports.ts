'use server';

import { adminDB as db } from '@/lib/firebase-services/firebaseAdminConfig';
import { Student, Course } from '@/types/student';

/**
 * Fetch all courses taught by an instructor
 * @param instructorId - The instructor ID
 * @returns Array of courses
 */
export async function getInstructorCourses(instructorId: string): Promise<Course[]> {
  try {
    const coursesRef = db
      .collection('courses')
      .where('instructorId', '==', instructorId);
    
    const coursesSnapshot = await coursesRef.get();
    
    if (coursesSnapshot.empty) {
      return [];
    }

    const courses = coursesSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        title: data.title,
        code: data.code,
        description: data.description,
        totalAssignments: data.totalAssignments || 0,
        totalQuizzes: data.totalQuizzes || 0,
        totalClasses: data.totalClasses || 0,
        startDate: data.startDate?.toDate?.()?.toISOString() || new Date().toISOString(),
        endDate: data.endDate?.toDate?.()?.toISOString() || new Date().toISOString(),
      } as Course;
    });

    return courses;
  } catch (error) {
    console.error('Error fetching instructor courses:', error);
    throw new Error('Failed to fetch courses');
  }
}

/**
 * Fetch all students enrolled in a specific course with their performance metrics
 * @param courseId - The course ID to fetch students for
 * @returns Array of students with their performance data
 */
export async function getStudentReportsByCourse(courseId: string): Promise<Student[]> {
  try {
    // Fetch enrollments for this course
    const enrollmentsRef = db
      .collection('enrollments')
      .where('courseId', '==', courseId);
    
    const enrollmentsSnapshot = await enrollmentsRef.get();
    
    if (enrollmentsSnapshot.empty) {
      return [];
    }

    // Get course details to know total assignments/quizzes
    const courseDoc = await db.collection('courses').doc(courseId).get();
    const courseData = courseDoc.data();

    // Fetch detailed data for each student
    const studentsData = await Promise.all(
      enrollmentsSnapshot.docs.map(async (enrollmentDoc) => {
        const enrollment = enrollmentDoc.data();
        const studentId = enrollment.studentId;

        // Fetch student profile
        const studentDoc = await db.collection('users').doc(studentId).get();
        const student = studentDoc.data();

        // Fetch assignments data
        const assignmentsRef = db
          .collection('assignments')
          .where('courseId', '==', courseId)
          .where('studentId', '==', studentId);
        const assignmentsSnapshot = await assignmentsRef.get();
        
        const assignments = assignmentsSnapshot.docs.map(doc => doc.data());
        const assignmentStats = {
          total: courseData?.totalAssignments || assignments.length,
          completed: assignments.filter(a => a.status === 'completed').length,
          onTime: assignments.filter(a => a.status === 'completed' && a.submittedOnTime).length,
          late: assignments.filter(a => a.status === 'completed' && !a.submittedOnTime).length,
          missing: assignments.filter(a => a.status === 'missing').length,
        };

        // Fetch quizzes data
        const quizzesRef = db
          .collection('quizzes')
          .where('courseId', '==', courseId)
          .where('studentId', '==', studentId);
        const quizzesSnapshot = await quizzesRef.get();
        
        const quizzes = quizzesSnapshot.docs.map(doc => doc.data());
        const averageQuizScore = quizzes.length > 0
          ? quizzes.reduce((sum, q) => sum + (q.score || 0), 0) / quizzes.length
          : 0;

        // Fetch attendance data
        const attendanceRef = db
          .collection('attendance')
          .where('courseId', '==', courseId)
          .where('studentId', '==', studentId);
        const attendanceSnapshot = await attendanceRef.get();
        
        const attendance = attendanceSnapshot.docs.map(doc => doc.data());
        const presentCount = attendance.filter(a => a.status === 'present').length;
        const totalClasses = courseData?.totalClasses || attendance.length;
        const attendancePercentage = totalClasses > 0
          ? (presentCount / totalClasses) * 100
          : 0;

        // Calculate overall grade (weighted average)
        const assignmentAvg = assignmentStats.completed > 0
          ? assignments
              .filter(a => a.grade !== undefined)
              .reduce((sum, a) => sum + a.grade, 0) / assignmentStats.completed
          : 0;
        
        const overallGrade = (assignmentAvg * 0.6) + (averageQuizScore * 0.4);

        // Calculate progress based on completed work
        const totalWork = assignmentStats.total + (courseData?.totalQuizzes || quizzes.length);
        const completedWork = assignmentStats.completed + quizzes.filter(q => q.completed).length;
        const progress = totalWork > 0 ? (completedWork / totalWork) * 100 : 0;

        // Calculate engagement score (composite metric)
        const engagement = calculateEngagement({
          attendancePercentage,
          assignmentCompletionRate: (assignmentStats.completed / assignmentStats.total) * 100,
          timeSpent: enrollment.timeSpent || 0,
          lastActive: enrollment.lastActive,
        });

        // Determine status
        const status = determineStudentStatus({
          grade: overallGrade,
          progress,
          engagement,
          missingAssignments: assignmentStats.missing,
        });

        return {
          id: studentId,
          name: student?.name || 'Unknown',
          email: student?.email || '',
          avatar: student?.avatar,
          enrollmentDate: enrollment.enrolledAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          lastActive: enrollment.lastActive?.toDate?.()?.toISOString() || new Date().toISOString(),
          progress: Math.round(progress),
          grade: Math.round(overallGrade),
          status,
          assignments: assignmentStats,
          quizzes: {
            completed: quizzes.filter(q => q.completed).length,
            total: courseData?.totalQuizzes || quizzes.length,
            averageScore: Math.round(averageQuizScore),
          },
          attendance: {
            present: presentCount,
            total: totalClasses,
            percentage: Math.round(attendancePercentage),
          },
          timeSpent: Math.round((enrollment.timeSpent || 0) / 60), // Convert minutes to hours
          engagement: Math.round(engagement),
        } as Student;
      })
    );

    return studentsData;
  } catch (error) {
    console.error('Error fetching student reports:', error);
    throw new Error('Failed to fetch student reports');
  }
}

/**
 * Calculate engagement score based on multiple metrics
 */
function calculateEngagement(metrics: {
  attendancePercentage: number;
  assignmentCompletionRate: number;
  timeSpent: number;
  lastActive: any;
}): number {
  const { attendancePercentage, assignmentCompletionRate, timeSpent, lastActive } = metrics;

  // Calculate recency score (0-100) - how recently they were active
  const daysSinceActive = lastActive
    ? Math.floor((Date.now() - lastActive.toDate().getTime()) / (1000 * 60 * 60 * 24))
    : 30;
  const recencyScore = Math.max(0, 100 - (daysSinceActive * 3.33)); // -3.33 per day

  // Calculate time spent score (normalized to 0-100)
  // Assuming 2 hours per week as ideal (8 hours per month)
  const idealTimePerMonth = 8 * 60; // 480 minutes
  const timeScore = Math.min(100, (timeSpent / idealTimePerMonth) * 100);

  // Weighted average
  const engagement =
    attendancePercentage * 0.3 +
    assignmentCompletionRate * 0.3 +
    recencyScore * 0.2 +
    timeScore * 0.2;

  return Math.min(100, Math.max(0, engagement));
}

/**
 * Determine student status based on performance metrics
 */
function determineStudentStatus(metrics: {
  grade: number;
  progress: number;
  engagement: number;
  missingAssignments: number;
}): 'excellent' | 'good' | 'average' | 'struggling' | 'at-risk' {
  const { grade, progress, engagement, missingAssignments } = metrics;

  // At-risk criteria
  if (
    missingAssignments >= 5 ||
    grade < 60 ||
    engagement < 40 ||
    (grade < 70 && progress < 50)
  ) {
    return 'at-risk';
  }

  // Struggling criteria
  if (
    missingAssignments >= 3 ||
    grade < 70 ||
    engagement < 55 ||
    progress < 60
  ) {
    return 'struggling';
  }

  // Excellent criteria
  if (
    grade >= 90 &&
    progress >= 80 &&
    engagement >= 80 &&
    missingAssignments === 0
  ) {
    return 'excellent';
  }

  // Good criteria
  if (
    grade >= 80 &&
    progress >= 70 &&
    engagement >= 70 &&
    missingAssignments <= 1
  ) {
    return 'good';
  }

  // Default to average
  return 'average';
}

/**
 * Export student report for a specific course to CSV
 */
export async function exportCourseStudentReports(courseId: string): Promise<string> {
  try {
    const students = await getStudentReportsByCourse(courseId);
    
    // Get course info
    const courseDoc = await db.collection('courses').doc(courseId).get();
    const course = courseDoc.data();
    
    // Generate CSV header
    const headers = [
      'Student Name',
      'Email',
      'Status',
      'Overall Grade',
      'Progress',
      'Assignments Completed',
      'Assignments Missing',
      'Quiz Average',
      'Attendance %',
      'Engagement %',
      'Time Spent (hours)',
      'Last Active',
      'Course Code',
      'Course Title',
    ];

    // Generate CSV rows
    const rows = students.map(student => [
      student.name,
      student.email,
      student.status,
      student.grade,
      student.progress,
      `${student.assignments.completed}/${student.assignments.total}`,
      student.assignments.missing,
      student.quizzes.averageScore,
      student.attendance.percentage,
      student.engagement,
      student.timeSpent,
      new Date(student.lastActive).toLocaleDateString(),
      course?.code || courseId,
      course?.title || 'N/A',
    ]);

    // Combine headers and rows
    const csv = [
      headers.join(','),
      ...rows.map(row => row.join(',')),
    ].join('\n');

    return csv;
  } catch (error) {
    console.error('Error exporting course student reports:', error);
    throw new Error('Failed to export student reports');
  }
}

/**
 * Get summary statistics for a course
 */
export async function getCourseStatistics(courseId: string) {
  try {
    const students = await getStudentReportsByCourse(courseId);
    
    return {
      totalStudents: students.length,
      averageGrade: students.reduce((sum, s) => sum + s.grade, 0) / students.length || 0,
      averageProgress: students.reduce((sum, s) => sum + s.progress, 0) / students.length || 0,
      averageEngagement: students.reduce((sum, s) => sum + s.engagement, 0) / students.length || 0,
      excellentCount: students.filter(s => s.status === 'excellent').length,
      goodCount: students.filter(s => s.status === 'good').length,
      averageCount: students.filter(s => s.status === 'average').length,
      strugglingCount: students.filter(s => s.status === 'struggling').length,
      atRiskCount: students.filter(s => s.status === 'at-risk').length,
    };
  } catch (error) {
    console.error('Error fetching course statistics:', error);
    throw new Error('Failed to fetch course statistics');
  }
}
