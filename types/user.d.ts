// types/user.ts
// Mirrors the Mongoose models (User, Course, Transaction). Firebase is gone, so there are no
// Timestamp / FieldValue types: dates arrive from the API as ISO strings and ids are strings.

/* -------------------------------------------------------------------------- */
/*  Users (role lives in `userType`, not in publicMetadata)                    */
/* -------------------------------------------------------------------------- */

export type UserRole = 'student' | 'instructor' | 'admin'

export interface IBaseUser {
  id: string
  userType: UserRole
  name?: string
  email: string
  username?: string
  photoURL?: string
  bio?: string
  phone?: string
  isActive: boolean
  isEmailVerified: boolean
  phoneVerified: boolean
  hasSignedIn: boolean
  lastLoggedIn?: string
  streak: number
  feedback?: string
  socialMedia?: Record<string, string>
  createdAt?: string
  updatedAt?: string
}

export interface IStudentUser extends IBaseUser {
  userType: 'student'
  studentProfile?: {
    level?: string
    dateOfBirth?: string
    education?: string
    interests: string[]
    goals: string[]
    wishlist: string[] // course ids
    parentalConsent?: boolean
    emergencyContact?: { name?: string; phone?: string; relationship?: string }
  }
}

export interface IInstructorUserProfile {
  specializations: string[]
  experience?: string
  certifications: string[]
  languages: string[]
  timeZone?: string
  personalWebsite?: string
  linkedinProfile?: string
  resume?: string
}

export interface IInstructorUser extends IBaseUser {
  userType: 'instructor'
  instructorProfile?: IInstructorUserProfile
}

export interface IAdminUser extends IBaseUser {
  userType: 'admin'
  adminProfile?: {
    department?: string
    jobTitle?: string
    adminLevel?: 'super' | 'moderator' | 'support' | 'content' | 'finance'
    permissions: string[]
  }
}

export type IUser = IStudentUser | IInstructorUser | IAdminUser

export const isStudentUser = (user: IUser): user is IStudentUser => user.userType === 'student'
export const isInstructorUser = (user: IUser): user is IInstructorUser => user.userType === 'instructor'
export const isAdminUser = (user: IUser): user is IAdminUser => user.userType === 'admin'

export const getInstructorProfile = (user: IUser): IInstructorUserProfile | null =>
  isInstructorUser(user) ? user.instructorProfile ?? null : null

// Placeholders: replace with your real shapes if you have them.
export interface IUserSettings {
  theme?: 'light' | 'dark' | 'system'
  language?: string
  emailNotifications?: boolean
  pushNotifications?: boolean
}

export interface IPaymentMethod {
  id: string
  brand?: string
  last4?: string
  expMonth?: number
  expYear?: number
  isDefault?: boolean
}

/* -------------------------------------------------------------------------- */
/*  Courses                                                                   */
/* -------------------------------------------------------------------------- */

export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced'
export type CourseStatus = 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Edited' | 'Published'

export type MaterialType = 'video' | 'document' | 'pdf' | 'link' | 'text' | 'quiz' | 'assignment'
export type UploadStatus = 'initializing' | 'uploading' | 'processing' | 'completed' | 'error' | 'canceled'

// `id` is the client-side key (the editor makes one for new items; toClientChapters() fills it from `_id`
// for saved ones). It is not stored: MongoDB keeps `_id`.
export interface ILearningMaterial {
  id: string
  title: string
  type: MaterialType
  url?: string
  description?: string
  content?: string // quiz / assignment instructions
  size?: number
  isRequired?: boolean
  duration?: number // seconds
  order?: number
  // saved with the material
  fileName?: string
  fileType?: string // MIME type
  fileSize?: number // bytes
  uploadedAt?: string
  // editor-only: removed by stripTransientFields() before saving
  preview?: boolean
  previewUrl?: string
  uploading?: boolean
  uploadProgress?: number
  uploadSpeed?: number
  uploadStatus?: UploadStatus
  uploadError?: string | null
  bytesTransferred?: number
  totalBytes?: number
}

export interface ISection {
  id: string
  _id?: string
  title: string
  description?: string
  content?: string
  video?: string
  type?: string
  duration?: number
  isPublished: boolean
  preview: boolean
  order: number
  learningMaterials: ILearningMaterial[]
}

export interface IChapter {
  id: string
  _id?: string
  title: string
  description?: string
  isPublished: boolean
  order: number
  sections: ISection[]
}

export interface ICoursePreview {
  videoUrl?: string
  title?: string
  description?: string
  thumbnail?: string
}

/** A course as returned by /api/instructor/courses (the route adds `id` and drops `_id`/`__v`). */
export interface ICourse {
  id: string
  instructorId: string
  instructorName: string
  instructorAvatar?: string
  code: string
  title: string
  progress: number
  description?: string
  category?: string
  image?: string
  thumbnails: string[]
  coursePreview?: ICoursePreview
  price: number
  level: CourseLevel
  status: CourseStatus
  rejectionReason?: string
  lastUpdatedBy?: 'admin' | 'instructor'
  lastAccessed?:string
  chapters: IChapter[]
  videoUrl: string[]
  revenue: number
  rating: number
  views: number
  enrollmentCount: number
  duration?: number // total seconds
  createdAt: string
  updatedAt: string
  // virtuals: only present when the document is not .lean()
  isApproved?: boolean
  totalLessons?: number
  enrolledStudents?: IEnrollment[]
}

export type EnrolledCourse = ICourse & {
  progress: number
  enrollmentDate: string
  lastAccessed?: string
}

export interface ICourseFormData {
  courseTitle: string
  courseDescription: string
  courseCategory: string
  coursePrice: string
  courseStatus: boolean
  courseLevel: CourseLevel
  courseImage?: File | string
}

export interface ICourseFilters {
  category?: string
  level?: CourseLevel
  priceRange?: { min: number; max: number }
  rating?: number
  duration?: { min: number; max: number }
}

export interface IInstructorCourseCardProps {
  course: ICourse
  onEdit: (course: ICourse) => void
  onDelete: (course: ICourse) => void
  isOwner: boolean
}

export interface ISearchCourseCardProps {
  course: ICourse
  isSelected?: boolean
  onClick?: () => void
  searchTerm?: string
}

export interface ISelectedCourseProps {
  course: ICourse
  handleEnrollNow: (courseId: string) => void
  isEnrolled?: boolean
}

// Placeholder: replace with your real shape if you have one.
export interface IVideoMetadata {
  url: string
  duration?: number
  thumbnail?: string
  size?: number
  format?: string
}

/* -------------------------------------------------------------------------- */
/*  Enrollment and progress                                                   */
/* -------------------------------------------------------------------------- */

/** One row of /api/instructor/courses/[courseId]/students */
export interface IEnrollment {
  userId: string
  courseId: string
  studentName: string
  studentEmail: string
  enrolledAt: string
  progress: number
  completedLessons: number
  lastAccessedAt: string
  status: 'active' | 'completed' | 'dropped'
}

export interface ISectionProgress {
  sectionId: string
  completed: boolean
  completedAt?: string
  timeSpent?: number // minutes
}

export interface IChapterProgress {
  chapterId: string
  completed: boolean
  progress: number // 0-100
  sections?: ISectionProgress[]   // add this line
  timeSpent?: number
  lastAccessed?: string
  completedAt?: string
  quiz_scores?: Record<string, number>
}


export interface IUserProgress {
  chapters: IChapterProgress[]
  courseId?: string
  userId?: string
  lastUpdated?: string
  totalTimeSpent?: number // minutes
  overallProgress?: number // 0-100
  certificateIssued?: boolean
  completedAt?: string
}

export interface IUserCourseProgress {
  userId: string
  courseId: string
  enrollmentDate: string
  overallProgress: number
  chapters: IChapterProgress[]
  lastAccessedTimestamp: string
  currentSection: string
}

/** A CourseProgress document (placeholder: match it to your model). */
export interface ICourseProgress {
  id: string
  userId: string
  courseId: string
  totalProgress: number // 0-100
  lastWatchedAt?: string
  chapters?: IChapterProgress[]
  createdAt?: string
  updatedAt?: string
}

/* -------------------------------------------------------------------------- */
/*  Payments                                                                  */
/* -------------------------------------------------------------------------- */

export interface ISubscription {
  id: string
  planId: string
  status: 'active' | 'inactive' | 'cancelled' | 'expired'
  startDate: string
  endDate?: string
  autoRenew?: boolean
  price?: number
}

/** A Transaction document, as sent to the client. */
export interface ITransaction {
  id: string
  userId: string
  userType?: UserRole
  amount: number
  currency?: string
  status: 'pending' | 'success' | 'failed'
  type: 'purchase' | 'subscription' | 'payout'
  courseId?: string
  courseName?: string
  subscriptionType?: string
  instructor?: string
  paymentMethod?: string
  paymentProvider: 'stripe'
  gateway?: string
  invoiceUrl?: string
  checkoutSessionId?: string
  paymentIntentId?: string
  nextBilling?: string
  description?: string
  createdAt?: string
  updatedAt?: string
}

export interface IUserCourse {
  userId: string
  courseId: string
  purchasedAt: string
  paymentId: string
  amount: number
  status: 'active' | 'cancelled' | 'refunded'
}

export interface ICheckoutSessionData {
  courseId: string
  userId: string
  successUrl: string
  cancelUrl: string
}

export interface IPaymentStatus {
  status: 'pending' | 'processing' | 'succeeded' | 'failed'
  message?: string
}

/* -------------------------------------------------------------------------- */
/*  Instructor dashboard (shape returned by /api/instructor/dashboard)         */
/* -------------------------------------------------------------------------- */

export interface IInstructorProfile {
  name: string
  title: string
  avatar?: string
  rating: number
  totalStudents: number
  totalCourses: number
  totalRevenue?: number // the dashboard route does not send these two yet
  joinDate?: string
  verified?: boolean
  featuredInstructor?: boolean
}

export interface IInstructorMetrics {
  monthlyEarnings: number
  newStudents: number
  courseViews: number
  completionRate: number
  avgRating: number
  totalReviews: number
  totalStudents: number
  totalCourses: number
  lastCalculated?: string
}

export interface IWeeklyStats {
  name: string
  revenue: number
}

export interface ITopicPerformance {
  topic: string
  completion: number
  satisfaction: number
}

export interface IRecentActivity {
  id?: string
  type?: 'enrollment' | 'completion' | 'review' | 'question'
  student?: string
  course?: string
  time?: string
  rating?: number
}

