interface IEnrollment {
  userId: string;
  courseId: string;
  studentName: string;
  studentEmail: string;
  enrolledAt: string;
  progress: number;
  completedLessons: number;
  lastAccessedAt: string;
  status: 'active' | 'completed' | 'dropped';
}

