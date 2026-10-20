import { Timestamp, FieldValue } from 'firebase/firestore'

interface ILearningMaterial {
  id: string;
  title: string;
  type: 'video' | 'document' | 'quiz' | 'assignment';
  url?: string;
  content?: string;
  order: number;
  duration?: number;
  fileSize?: number;
  fileName?: string;
  fileType?: string;
  storagePath?: string;
  uploading?: boolean;
  uploadProgress?: number;
  uploadStatus?: string;
  uploadError?: string | null;
  uploadSpeed?: number;
  bytesTransferred?: number;
  totalBytes?: number;
  uploadedAt?: string;
  preview?: string; // New field for thumbnails/previews
}

interface ICourseProgress {
  userId: string;
  courseId: string;
  currentSection: string;
  completedSections: string[];
  totalProgress: number;
  lastWatchedAt: string;
  currentVideoTime: number;
  currentVideoUrl: string;
  sectionProgress: { [sectionId: string]: { completed: boolean; watchTime: number; lastWatched: string } };
  enrolledAt?: string | Date
}


interface ISection {
  id: string;
  title: string;
  description?: string;
  learningMaterials: ILearningMaterial[];
  order: number;
  isCompleted: boolean
  duration: number

}

interface IChapter {
  id: string;
  title: string;
  description?: string;
  sections: ISection[];
  order: number;
}

interface IVideoMetadata {
  id: string;
  title: string;
  duration: string;
  thumbnail: string;
  description: string;
}


interface ICoursePreview {
  type: 'video' | 'document';
  title: string;
  url: string; // Publicly accessible preview link
  duration?: number; // in seconds
}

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

// interface ITransaction {
//   userId: string
//   transactionId: string
//   dateTime: string
//   courseId: string
//   paymentProvider: 'stripe'
//   paymentMethodId?: string
//   amount: number // Stored in cents
//   savePaymentMethod?: boolean
//   status: 'pending' | 'completed' | 'failed'
// }

interface ITransaction {
  id?: string;
  userId?: string;
  userType?: 'student' | 'instructor' | 'admin';
  amount?: number;
  currency?: string;
  status?: 'pending' | 'success' | 'failed';
  type?: 'purchase' | 'subscription' | 'payout';
  courseId?: string;
  courseName?: string;
  subscriptionType?: string;
  instructor?: string;
  paymentMethod?: string;
  paymentProvider: 'stripe'
  gateway?: string;
  createdAt?: Date;
  invoiceUrl?: string;
  paymentIntentId?: string;
  nextBilling?: Date;
  description?: string;
}
interface IUserCourseProgress {
  userId: string
  courseId: string
  enrollmentDate: string
  overallProgress: number
  chapters: IChapterProgress[]
  lastAccessedTimestamp: string
  currentSection: string
}

interface ISectionProgress {
  sectionId: string;
  completed: boolean;
  completedAt?: string;
  timeSpent?: number; // minutes
}

interface CourseProgress {
  userId: string;
  courseId: string;
  currentSection: string;
  completedSections: string[];
  totalProgress: number;
  lastWatchedAt: string;
  currentVideoTime: number;
  currentVideoUrl: string;
  sectionProgress: { [sectionId: string]: { completed: boolean; watchTime: number; lastWatched: string } };
}


interface IInstructorCourseCardProps {
  course: ICourse
  onEdit: (course: ICourse) => void
  onDelete: (course: ICourse) => void
  isOwner: boolean
}
interface ISearchCourseCardProps {
  course: ICourse
  isSelected?: boolean
  onClick?: () => void
  searchTerm?: string
}


interface ISelectedCourseProps {
  course: ICourse
  handleEnrollNow: (courseId: string) => void
  isEnrolled?: boolean
}
interface ICourseFormData {
  courseTitle: string
  courseDescription: string
  courseCategory: string
  coursePrice: string
  courseStatus: boolean
  courseLevel: 'Beginner' | 'Intermediate' | 'Advanced'
  courseImage?: File | string
}

interface ICourseFilters {
  category?: string
  level?: ICourse['level']
  priceRange?: {
    min: number
    max: number
  }
  rating?: number
  duration?: {
    min: number
    max: number
  }
}

type EnrolledCourse = ICourse & {
  progress: number
  enrollmentDate: string
  lastAccessed?: string
}
interface IUserCourse {
  userId: string;
  courseId: string;
  purchasedAt: any;
  paymentId: string;
  amount: number;
  status: 'active' | 'cancelled' | 'refunded';
}

interface ICheckoutSessionData {
  courseId: string;
  userId: string;
  successUrl: string;
  cancelUrl: string;
}

interface IPaymentStatus {
  status: 'pending' | 'processing' | 'succeeded' | 'failed';
  message?: string;
}

import { Timestamp, FieldValue } from 'firebase/firestore'

// Supporting interfaces first
interface ISubscription {
  id: string
  planId: string
  status: 'active' | 'cancelled' | 'expired' | 'pending'
  startDate: string
  endDate?: string
  amount?: number
  currency?: string
}

import { Timestamp, FieldValue } from 'firebase/firestore'

// Supporting interfaces
interface IUserSettings {
  theme?: 'light' | 'dark' | 'system'
  language?: string
  notifications?: {
    email?: boolean
    push?: boolean
    sms?: boolean
    courseUpdates?: boolean
    promotions?: boolean
  }
  privacy?: {
    profileVisible?: boolean
    showEmail?: boolean
    showProgress?: boolean
  }
  preferences?: {
    autoplay?: boolean
    playbackSpeed?: number
    subtitles?: boolean
  }
}

interface IPaymentMethod {
  id: string
  type: 'card' | 'paypal' | 'bank' | 'wallet'
  last4?: string
  brand?: string
  expiryMonth?: number
  expiryYear?: number
  isDefault?: boolean
  isActive?: boolean
}

interface IChapterProgress {
  chapterId: string
  completed: boolean
  progress: number // 0-100
  timeSpent?: number // in minutes
  lastAccessed?: string
  completedAt?: string
  quiz_scores?: Record<string, number>
}

interface IUserProgress {
  chapters: IChapterProgress[]
  courseId?: string
  userId?: string
  lastUpdated?: string
  totalTimeSpent?: number // in minutes
  overallProgress?: number // 0-100
  certificateIssued?: boolean
  completedAt?: string
}

interface ISubscription {
  id: string
  planId: string
  status: 'active' | 'inactive' | 'cancelled' | 'expired'
  startDate: string
  endDate?: string
  autoRenew?: boolean
  price?: number
}

// Instructor-specific interfaces
interface IInstructorProfile {
  name: string
  title: string
  avatar?: string
  rating: number
  totalStudents: number
  totalCourses: number
  totalRevenue: number
  joinDate: string
  verified?: boolean
  featuredInstructor?: boolean
}

interface IInstructorMetrics {
  monthlyEarnings: number
  newStudents: number
  courseViews: number
  completionRate: number
  avgRating: number
  totalReviews: number
  lastCalculated?: Timestamp
  totalStudents: number
  totalCourses: number
}
interface IWeeklyStats {
  name: string
  revenue: number
}

interface ITopicPerformance {
  topic: string
  completion: number
  satisfaction: number
}

interface IRecentActivity {
  id?: string
  type?: 'enrollment' | 'completion' | 'review' | 'question'
  student?: string
  course?: string
  time?: string
  rating?: number
}


// Base user interface with common properties
interface IBaseUser {
  uid?: string
  name?: string
  displayName?: string
  email?: string
  username?: string
  isActive?: boolean
  verifyToken?: string
  verifyTokenExpiry?: string
  createdAt?: Timestamp | FieldValue | null
  updatedAt?: Timestamp | FieldValue | null
  hasSignedIn?: boolean
  lastLoggedIn?: string
  photoURL?: string
  feedback?: string
  isEmailVerified?: boolean
  phoneVerified?: boolean
  streak?: number
}

// Create a discriminated union for publicMetadata
type PublicMetadata =
  | {
    userType: 'student'
    country?: string
    cityState?: string
    postalCode?: string
    phone?: string
    bio?: string
    level?: string
    enrolledCourses?: {
      courseId: string;
      courseTitle: string;
      enrolledAt: string;
      date?: string
    }
    dateOfBirth?: string
    education?: string
    interests?: string[]
    goals?: string[]
  }
  | {
    userType: 'instructor'
    country?: string
    cityState?: string
    postalCode?: string
    phone?: string
    bio?: string
    specializations?: string[]
    experience?: string
    certifications?: string[]
    languages?: string[]
    timeZone?: string
    instructorProfile?: IInstructorProfile
  }
  | {
    userType: 'admin'
    country?: string
    cityState?: string
    postalCode?: string
    phone?: string
    department?: string
    jobTitle?: string
  }

// Generic user interface
interface IUser extends IBaseUser {
  publicMetadata: PublicMetadata
}

// Student-specific interface
interface IStudentUser extends IBaseUser {
  publicMetadata: PublicMetadata & { userType: 'student' }
  coursesEnrolled?: string[]
  courseProgress?: Record<string, IUserProgress> // courseId -> progress
  subscriptions?: ISubscription[]
  wishlist?: string[] // Course IDs
  certificates?: string[] // Certificate IDs
  privateMetadata?: {
    settings?: IUserSettings
    paymentMethods?: IPaymentMethod[]
    defaultPaymentMethodId?: string
    stripeCustomerId?: string
    parentalConsent?: boolean // for minors
    emergencyContact?: {
      name?: string
      phone?: string
      relationship?: string
    }
  }
  unsafeMetadata?: {
    urls?: string[]
    socialMedia?: Record<string, string>
    notes?: string
  }
}

// Instructor-specific interface
interface IInstructorUser extends IBaseUser {
  publicMetadata: PublicMetadata & { userType: 'instructor' }
  coursesCreated?: string[]
  coursesTeaching?: string[]
  students?: string[] // Student IDs following this instructor
  privateMetadata?: {
    settings?: IUserSettings
    paymentMethods?: IPaymentMethod[]
    defaultPaymentMethodId?: string
    stripeCustomerId?: string
    salary?: number
    employeeId?: string

    // Instructor-specific private data
    instructorMetrics?: IInstructorMetrics
    payoutSettings?: {
      accountId?: string
      routingNumber?: string
      accountNumber?: string
      minimumPayout?: number
      autoPayoutEnabled?: boolean
      payoutSchedule?: 'weekly' | 'monthly' | 'quarterly'
    }
    taxInfo?: {
      taxId?: string
      w9OnFile?: boolean
      taxCountry?: string
    }
  }
  unsafeMetadata?: {
    urls?: string[]
    socialMedia?: Record<string, string>
    linkedinProfile?: string
    personalWebsite?: string
    resume?: string
  }
}

// Admin-specific interface
interface IAdminUser extends IBaseUser {
  publicMetadata: PublicMetadata & { userType: 'admin' }
  permissions?: string[]
  adminLevel?: 'super' | 'moderator' | 'support' | 'content' | 'finance'
  managedUsers?: string[] // User IDs this admin manages
  accessHistory?: Array<{
    action: string
    timestamp: Timestamp
    resource?: string
    ipAddress?: string
  }>
  privateMetadata?: {
    settings?: IUserSettings
    salary?: number
    employeeId?: string
    accessLevel?: number

    // Admin-specific private data
    securityClearance?: 'low' | 'medium' | 'high' | 'critical'
    lastSecurityReview?: string
    emergencyAccess?: boolean
    auditTrail?: boolean
  }
  unsafeMetadata?: {
    urls?: string[]
    notes?: string
    flags?: string[]
    internalComments?: string
    riskLevel?: 'low' | 'medium' | 'high'
  }
}

// Type guards for safe type checking
function isStudentUser(user: IUser): user is IStudentUser {
  return user.publicMetadata.userType === 'student'
}

function isInstructorUser(user: IUser): user is IInstructorUser {
  return user.publicMetadata.userType === 'instructor'
}

function isAdminUser(user: IUser): user is IAdminUser {
  return user.publicMetadata.userType === 'admin'
}

// Utility functions for safe access
function getInstructorProfile(user: IUser): IInstructorProfile | null {
  if (isInstructorUser(user)) {
    return user.publicMetadata.instructorProfile || null
  }
  return null
}

function getUserCourses(user: IUser): string[] {
  if (isStudentUser(user)) {
    return user.coursesEnrolled || []
  }
  if (isInstructorUser(user)) {
    return user.coursesCreated || []
  }
  return []
}

function getUserSettings(user: IStudentUser | IInstructorUser | IAdminUser): IUserSettings | undefined {
  return user.privateMetadata?.settings
}

// Helper function to create a new user with proper typing
function createUser<T extends IUser>(
  baseData: Omit<T, 'createdAt' | 'updatedAt'>,
  userType: T['publicMetadata']['userType']
): T {
  const now = Timestamp.now()
  return {
    ...baseData,
    createdAt: now,
    updatedAt: now,
    isActive: true,
  } as T
}

// Updated hook for instructor courses with proper typing
function useGetInstructorCoursesQuery(category?: string) {
  const [courses, setCourses] = useState<ICourse[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [user, loading] = useAuthState(auth)

  useEffect(() => {
    if (loading || !user) {
      setIsLoading(false)
      return
    }

    const fetchInstructorCourses = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const coursesRef = collection(db, 'courses')

        // Build query to get courses for current instructor
        let coursesQuery = query(
          coursesRef,
          where('instructorId', '==', user.uid)
        )

        // Add category filter if provided
        if (category) {
          coursesQuery = query(
            coursesRef,
            where('instructorId', '==', user.uid),
            where('category', '==', category)
          )
        }

        const querySnapshot = await getDocs(coursesQuery)
        const coursesData: ICourse[] = []

        querySnapshot.forEach((doc) => {
          coursesData.push({
            id: doc.id,
            ...doc.data()
          } as ICourse)
        })

        setCourses(coursesData)
      } catch (err: any) {
        console.error('Error fetching instructor courses:', err)
        setError(err.message ?? "Failed to fetch instructor courses")
      } finally {
        setIsLoading(false)
      }
    }

    fetchInstructorCourses()
  }, [user, loading, category])

  return { courses, isLoading, error }
}

export {
  // Main interfaces
  IUser,
  ICourse,
  IStudentUser,
  IInstructorUser,
  IAdminUser,
  ISection,
  IChapter,
  ISectionProgress,
  ICourseProgress,
  ILearningMaterial,
  ISearchCourseCardProps,
  IUserCourseProgress,
  IVideoMetadata,

  // Supporting interfaces
  IUserSettings,
  IPaymentMethod,
  IChapterProgress,
  IUserProgress,
  ISubscription,
  IInstructorProfile,
  IInstructorMetrics,
  ITopicPerformance,
  IWeeklyStats,
  IRecentActivity,
  ISelectedCourseProps,
  IEnrollment,
  ITransaction,

  // Types
  PublicMetadata,

  // Type guards
  isStudentUser,
  isInstructorUser,
  isAdminUser,

  // Utility functions
  getInstructorProfile,
  getUserCourses,
  getUserSettings,
  createUser,
  useGetInstructorCoursesQuery
}

