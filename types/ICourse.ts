import { IChapter } from "@/models/Course";
import { ISection } from "./ISection";

interface ICourse {
  id?: string;
  instructorId?: string;
  instructorName?: string;
  instructorAvatar?: string;
  code?:string;
  title?: string;
  description?: string;
  category?: string;
  image?: string; // Main cover image
  thumbnails?: string[]; // Alternative/smaller preview images
  coursePreview?: ICoursePreview; // Public course preview
  progress?: any// { courseId };
  price?: number;
  level?: 'Beginner' | 'Intermediate' | 'Advanced';
  status?: 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Edited' | 'Published';
  rejectionReason?: string;
  lastUpdatedAt?: string;
  lastUpdatedBy?: 'admin' | 'instructor';
  chapters?: IChapter[];
  sections?: ISection[];
  enrolledStudents?: IEnrollment[];
  createdAt?: string;
  videoUrl?: string[]; // Main course videos
  revenue?: number;
  rating?: number;
  views?: number;
  enrollmentCount?: number;
  duration?: any
  timeLeft?: any;
  completedLessons?: any
  totalLessons?: any
  nextLesson?: any
  lastAccessed?: any
  isCompleted?: boolean
  progressData?: ICourseProgress;
  currentChapter?: IChapter | null;
  currentSection?: ISection | null;
  currentVideo?: ILearningMaterial | null;
  isApproved?:boolean;
}

