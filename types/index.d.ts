import { Timestamp } from "firebase/firestore"
import { FieldValue } from "react-hook-form"
import { ReactNode } from "react"

declare global {
  interface IPaymentMethod {
    methodId: string
    type: string
    lastFour: string
    expiry: string
  }

  interface IUserSettings {
    theme?: 'light' | 'dark'
    emailAlerts?: boolean
    smsAlerts?: boolean
    courseNotifications?: boolean
    notificationFrequency?: 'immediate' | 'daily' | 'weekly'
  }

interface DateRange {
  from: string | undefined
  to: string | undefined
}

interface IComment {
  commentId: string
  userId: string
  text: string
  timestamp: string
  parentCommentId?: string // For nested comments
  likes?: number
}

interface IReports {
  readonly uid: string
  id?: string
  email: string | null
  username: string | null
  message: string
  createdAt: Timestamp | FieldValue
  resolved: boolean
  resolvedBy?: string
  resolvedAt?: string
  category?: 'technical' | 'content' | 'user' | 'payment' | 'other'
}

// Utility types
type CreateUserArgs = Omit<IUser, 'uid'>
type CreateCourseArgs = Omit<ICourse, 'id'>
type CreateTransactionArgs = Omit<ITransaction, 'transactionId'>
type UpdateCourseArgs = Partial<ICourse> & Pick<ICourse, 'id'>

// Component Props Interfaces


interface IWizardStepperProps {
  currentStep: number
  totalSteps: number
  onStepClick?: (step: number) => void
}

interface IAccordionSectionsProps {
  sections: ISection[]
  expandedSections?: string[]
  onSectionToggle?: (sectionId: string) => void
}



interface ICustomFixedModalProps {
  isOpen: boolean
  onClose: () => void
  children: ReactNode
  title?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

interface IHeaderProps {
  title: string
  subtitle: string
  rightElement?: ReactNode
  breadcrumbs?: IBreadcrumb[]
}

interface IBreadcrumb {
  label: string
  href?: string
  isActive?: boolean
}

interface ISharedNotificationSettingsProps {
  title?: string
  subtitle?: string
  initialSettings?: IUserSettings
  onSave?: (settings: IUserSettings) => void
}


interface IToolbarProps {
  onSearch: (search: string) => void
  onCategoryChange: (category: string) => void
  categories?: string[]
  searchPlaceholder?: string
}

interface ISectionModalProps {
  isOpen: boolean
  onClose: () => void
  sectionIndex: number | null
  sections: ISection[]
  setSections: React.Dispatch<React.SetStateAction<ISection[]>>
  mode?: 'create' | 'edit'
}

interface IDroppableComponentProps {
  sections: ISection[]
  setSections: (sections: ISection[]) => void
  handleEditSection: (index: number) => void
  handleDeleteSection: (index: number) => void
  handleAddChapter: (sectionIndex: number) => void
  handleEditChapter: (sectionIndex: number, chapterIndex: number) => void
  handleDeleteChapter: (sectionIndex: number, chapterIndex: number) => void
  isDragDisabled?: boolean
}


// API Response types
interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

interface PaginatedResponse<T> {
  items: T[]
  totalCount: number
  currentPage: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
}

// Filter and Search types

interface ISearchParams {
  query?: string
  filters?: ICourseFilters
  sortBy?: 'title' | 'price' | 'rating' | 'createdAt'
  sortOrder?: 'asc' | 'desc'
  page?: number
  limit?: number
}
// Define interfaces locally to ensure they're available

// interface IEnrollment {
//   id: string
//   studentId: string
//   studentName: string
//   enrolledAt: string
//   progress?: number
//   status?: 'active' | 'completed' | 'cancelled'
// }

// interface ICourseEditorContextType {
//   sections: ISection[]
//   setSections: (sections: ISection[]) => void
//
//   openSectionModal: (sectionIndex: number | null) => void
//   openChapterModal: (sectionIndex: number | null, chapterIndex: number | null) => void
//   closeSectionModal: () => void
//   closeChapterModal: () => void
//
//   addSection: (section: ISection) => void
//   editSection: (index: number, section: ISection) => void
//   deleteSection: (index: number) => void
//   removeSection: (sectionId: string) => void
//
//   addChapter: (sectionId: string) => void
//   editChapter: (sectionIndex: number, chapterIndex: number, chapter: IChapter) => void
//   deleteChapter: (sectionIndex: number, chapterIndex: number) => void
//   removeChapter: (sectionId: string, chapterIndex: number) => void
//   updateChapter: (sectionId: string, chapterIndex: number, chapter: IChapter) => void
//
//   moveChapterUp: (sectionId: string, chapterIndex: number) => void
//   moveChapterDown: (sectionId: string, chapterIndex: number) => void
//
//   isChapterModalOpen: boolean
//   isSectionModalOpen: boolean
//   selectedSectionIndex: number | null
//   selectedChapterIndex: number | null
}


export { }

