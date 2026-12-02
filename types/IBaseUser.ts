import { IBaseUser, IInstructorProfile } from "./user"

export type PublicMetadata =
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
export interface IUser extends IBaseUser {
  publicMetadata: PublicMetadata
}
