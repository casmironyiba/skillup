export interface Course {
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

export interface Student {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  enrollmentDate: string;
  lastActive: string;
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
  timeSpent: number; // in hours
  engagement: number; // 0-100
}

export interface Assignment {
  id: string;
  courseId: string;
  studentId: string;
  title: string;
  status: 'completed' | 'pending' | 'missing';
  grade?: number;
  submittedAt?: Date;
  dueDate: Date;
  submittedOnTime: boolean;
}

export interface Quiz {
  id: string;
  courseId: string;
  studentId: string;
  title: string;
  score: number;
  completed: boolean;
  completedAt?: Date;
  totalQuestions: number;
  correctAnswers: number;
}

export interface Attendance {
  id: string;
  courseId: string;
  studentId: string;
  date: Date;
  status: 'present' | 'absent' | 'excused';
}

export interface Enrollment {
  id: string;
  courseId: string;
  studentId: string;
  enrolledAt: Date;
  lastActive: Date;
  timeSpent: number; // in minutes
}

export interface IStudentFeedback {
  id: string;
  studentId: string;
  courseId: string;
  courseName: string;
  courseCode?: string;
  instructorId: string;
  category: string;
  subject: string;
  message: string;
  rating: number;
  sentiment: 'positive' | 'neutral' | 'negative';
  isAnonymous: boolean;
  status: 'submitted' | 'reviewed' | 'responded';
  createdAt: string;
  response?: string;
  responseAt?: string;
  respondedBy?: string;
}
export interface ISubmitFeedbackData {
  studentId: string;
  studentName: string;
  studentEmail: string;
  courseId: string;
  category: string;
  subject: string;
  message: string;
  rating?: number;
  sentiment?: 'positive' | 'neutral' | 'negative';
  isAnonymous: boolean;
}


export interface IFeedbackCategory {
  id: string;
  label: string;
  icon: any;
  description: string;
}
