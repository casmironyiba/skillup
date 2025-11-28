// services/user-service.ts
import { 
  doc, 
  setDoc, 
  updateDoc, 
  getDoc, 
  collection, 
  addDoc,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  Timestamp,
  serverTimestamp,
  deleteDoc
} from 'firebase/firestore'
import { db } from '@/lib/firebase-services/firebaseConfig'
import { IInstructorUser, IStudentUser, IUser } from '@/types/user'
import { isInstructor, isStudent } from '@/lib/firebase-services/users'
// import { 
//   IUser, 
//   IInstructorUser, 
//   IStudentUser, 
//   IAdminUser,
//   isInstructor, 
//   isStudent, 
//   isAdmin 
// } from '@/types/user-interfaces'

export class UserService {
  
  // Generic user operations
  async getUserById(uid: string): Promise<IUser | null> {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid))
      if (userDoc.exists()) {
        return userDoc.data() as IUser
      }
      return null
    } catch (error) {
      console.error('Error fetching user:', error)
      throw error
    }
  }

  async updateUserBasicInfo(uid: string, updates: Partial<{
    name: string
    displayName: string
    email: string
    photoURL: string
    isActive: boolean
  }>): Promise<void> {
    try {
      await updateDoc(doc(db, 'users', uid), {
        ...updates,
        updatedAt: serverTimestamp()
      })
    } catch (error) {
      console.error('Error updating basic user info:', error)
      throw error
    }
  }

  // Address updates (common to all user types)
  async updateUserAddress(uid: string, addressData: {
    country?: string
    cityState?: string
    postalCode?: string
  }): Promise<void> {
    try {
      const updates: any = {}
      Object.keys(addressData).forEach(key => {
        updates[`publicMetadata.${key}`] = addressData[key as keyof typeof addressData]
      })
      updates.updatedAt = serverTimestamp()
      
      await updateDoc(doc(db, 'users', uid), updates)
    } catch (error) {
      console.error('Error updating address:', error)
      throw error
    }
  }

  // Settings updates (common to all user types)
  async updateUserSettings(uid: string, settings: any): Promise<void> {
    try {
      await updateDoc(doc(db, 'users', uid), {
        'privateMetadata.settings': settings,
        updatedAt: serverTimestamp()
      })
    } catch (error) {
      console.error('Error updating settings:', error)
      throw error
    }
  }

  async deleteUser(uid: string): Promise<void> {
    try {
      // First get user data to determine type-specific cleanup
      const user = await this.getUserById(uid)
      
      if (isInstructor(user)) {
        // Clean up instructor-specific data
        await this.cleanupInstructorData(uid)
      } else if (isStudent(user)) {
        // Clean up student-specific data  
        await this.cleanupStudentData(uid)
      }
      
      // Delete the main user document
      await deleteDoc(doc(db, 'users', uid))
    } catch (error) {
      console.error('Error deleting user:', error)
      throw error
    }
  }

  private async cleanupInstructorData(uid: string): Promise<void> {
    // Delete subcollections
    const subcollections = ['recentActivity', 'weeklyStats', 'topicPerformance']
    
    for (const subcollection of subcollections) {
      const snapshot = await getDocs(collection(db, 'users', uid, subcollection))
      const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref))
      await Promise.all(deletePromises)
    }
  }

  private async cleanupStudentData(uid: string): Promise<void> {
    // Clean up student-specific data like progress, enrollments
    const subcollections = ['courseProgress', 'certificates', 'assignments']
    
    for (const subcollection of subcollections) {
      try {
        const snapshot = await getDocs(collection(db, 'users', uid, subcollection))
        const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref))
        await Promise.all(deletePromises)
      } catch (error) {
        // Subcollection might not exist, continue
        console.log(`Subcollection ${subcollection} not found for user ${uid}`)
      }
    }
  }
}

// Instructor-specific service (extends the previous implementation)
export class InstructorService extends UserService {
  
  async createInstructorUser(uid: string, instructorData: any): Promise<void> {
    const instructorUser: IInstructorUser = {
      uid,
      name: instructorData.profile.name,
      displayName: instructorData.profile.name,
      email: '', // Should come from auth
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      hasSignedIn: true,
      lastLoggedIn: new Date().toISOString(),
      photoURL: instructorData.profile.avatar,
      
      publicMetadata: {
        userType: 'instructor',
        bio: instructorData.profile.title,
        specializations: ['Web Development'], // Default
        experience: this.calculateExperience(instructorData.profile.joinDate),
        languages: ['English'],
        timeZone: 'UTC',
        certifications: [],
        
        instructorProfile: {
          name: instructorData.profile.name,
          title: instructorData.profile.title,
          avatar: instructorData.profile.avatar,
          rating: instructorData.profile.rating,
          totalStudents: instructorData.profile.totalStudents,
          totalCourses: instructorData.profile.totalCourses,
          totalRevenue: instructorData.profile.totalRevenue,
          joinDate: instructorData.profile.joinDate,
          verified: false,
          featuredInstructor: false
        }
      },
      
      coursesCreated: [],
      coursesTeaching: [],
      students: [],
      
      privateMetadata: {
        instructorMetrics: {
          monthlyEarnings: instructorData.metrics.monthlyEarnings,
          newStudents: instructorData.metrics.newStudents,
          courseViews: instructorData.metrics.courseViews,
          completionRate: instructorData.metrics.completionRate,
          avgRating: instructorData.metrics.avgRating,
          totalReviews: instructorData.metrics.totalReviews,
          lastCalculated: serverTimestamp()
        },
        payoutSettings: {
          minimumPayout: 100,
          autoPayoutEnabled: false,
          payoutSchedule: 'monthly'
        },
        taxInfo: {
          taxCountry: 'US'
        }
      },
      
      unsafeMetadata: {
        urls: [],
        socialMedia: {},
        linkedinProfile: '',
        personalWebsite: '',
        resume: ''
      }
    }
    
    await setDoc(doc(db, 'users', uid), instructorUser)
  }

  async updateInstructorMetadata(instructorId: string, metadata: Partial<{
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
  }>): Promise<void> {
    try {
      const updates: any = {}
      Object.keys(metadata).forEach(key => {
        updates[`publicMetadata.${key}`] = metadata[key as keyof typeof metadata]
      })
      updates.updatedAt = serverTimestamp()
      
      await updateDoc(doc(db, 'users', instructorId), updates)
    } catch (error) {
      console.error('Error updating instructor metadata:', error)
      throw error
    }
  }

  async updateInstructorProfile(instructorId: string, profileUpdates: Partial<{
    name?: string
    title?: string
    avatar?: string
    rating?: number
    totalStudents?: number
    totalCourses?: number
    totalRevenue?: number
    verified?: boolean
    featuredInstructor?: boolean
  }>): Promise<void> {
    try {
      const updates: any = {}
      Object.keys(profileUpdates).forEach(key => {
        updates[`publicMetadata.instructorProfile.${key}`] = profileUpdates[key as keyof typeof profileUpdates]
      })
      updates.updatedAt = serverTimestamp()
      
      await updateDoc(doc(db, 'users', instructorId), updates)
    } catch (error) {
      console.error('Error updating instructor profile:', error)
      throw error
    }
  }

  async updatePayoutSettings(instructorId: string, payoutSettings: Partial<{
    accountId?: string
    routingNumber?: string
    accountNumber?: string
    minimumPayout?: number
    autoPayoutEnabled?: boolean
    payoutSchedule?: 'weekly' | 'monthly' | 'quarterly'
  }>): Promise<void> {
    try {
      const updates: any = {}
      Object.keys(payoutSettings).forEach(key => {
        updates[`privateMetadata.payoutSettings.${key}`] = payoutSettings[key as keyof typeof payoutSettings]
      })
      updates.updatedAt = serverTimestamp()
      
      await updateDoc(doc(db, 'users', instructorId), updates)
    } catch (error) {
      console.error('Error updating payout settings:', error)
      throw error
    }
  }

  async updateTaxInfo(instructorId: string, taxInfo: Partial<{
    taxId?: string
    w9OnFile?: boolean
    taxCountry?: string
  }>): Promise<void> {
    try {
      const updates: any = {}
      Object.keys(taxInfo).forEach(key => {
        updates[`privateMetadata.taxInfo.${key}`] = taxInfo[key as keyof typeof taxInfo]
      })
      updates.updatedAt = serverTimestamp()
      
      await updateDoc(doc(db, 'users', instructorId), updates)
    } catch (error) {
      console.error('Error updating tax info:', error)
      throw error
    }
  }

  async updateUnsafeMetadata(instructorId: string, unsafeData: Partial<{
    urls?: string[]
    socialMedia?: Record<string, string>
    linkedinProfile?: string
    personalWebsite?: string
    resume?: string
  }>): Promise<void> {
    try {
      const updates: any = {}
      Object.keys(unsafeData).forEach(key => {
        updates[`unsafeMetadata.${key}`] = unsafeData[key as keyof typeof unsafeData]
      })
      updates.updatedAt = serverTimestamp()
      
      await updateDoc(doc(db, 'users', instructorId), updates)
    } catch (error) {
      console.error('Error updating unsafe metadata:', error)
      throw error
    }
  }

  async updateInstructorMetrics(instructorId: string, metrics: Partial<{
    monthlyEarnings?: number
    newStudents?: number
    courseViews?: number
    completionRate?: number
    avgRating?: number
    totalReviews?: number
  }>): Promise<void> {
    try {
      const updates: any = {}
      Object.keys(metrics).forEach(key => {
        updates[`privateMetadata.instructorMetrics.${key}`] = metrics[key as keyof typeof metrics]
      })
      updates['privateMetadata.instructorMetrics.lastCalculated'] = serverTimestamp()
      updates.updatedAt = serverTimestamp()
      
      await updateDoc(doc(db, 'users', instructorId), updates)
    } catch (error) {
      console.error('Error updating instructor metrics:', error)
      throw error
    }
  }

  // Course relationship management
  async addCourseToInstructor(instructorId: string, courseId: string, relation: 'created' | 'teaching'): Promise<void> {
    try {
      const userRef = doc(db, 'users', instructorId)
      const userDoc = await getDoc(userRef)
      const userData = userDoc.data() as IInstructorUser
      
      const field = relation === 'created' ? 'coursesCreated' : 'coursesTeaching'
      const currentCourses = userData[field] || []
      
      if (!currentCourses.includes(courseId)) {
        currentCourses.push(courseId)
        await updateDoc(userRef, {
          [field]: currentCourses,
          updatedAt: serverTimestamp()
        })
      }
    } catch (error) {
      console.error('Error adding course to instructor:', error)
      throw error
    }
  }

  async removeCourseFromInstructor(instructorId: string, courseId: string, relation: 'created' | 'teaching'): Promise<void> {
    try {
      const userRef = doc(db, 'users', instructorId)
      const userDoc = await getDoc(userRef)
      const userData = userDoc.data() as IInstructorUser
      
      const field = relation === 'created' ? 'coursesCreated' : 'coursesTeaching'
      const currentCourses = userData[field] || []
      const updatedCourses = currentCourses.filter(id => id !== courseId)
      
      await updateDoc(userRef, {
        [field]: updatedCourses,
        updatedAt: serverTimestamp()
      })
    } catch (error) {
      console.error('Error removing course from instructor:', error)
      throw error
    }
  }

  // Student following management
  async addFollower(instructorId: string, studentId: string): Promise<void> {
    try {
      const userRef = doc(db, 'users', instructorId)
      const userDoc = await getDoc(userRef)
      const userData = userDoc.data() as IInstructorUser
      
      const currentStudents = userData.students || []
      if (!currentStudents.includes(studentId)) {
        currentStudents.push(studentId)
        await updateDoc(userRef, {
          students: currentStudents,
          updatedAt: serverTimestamp()
        })
      }
    } catch (error) {
      console.error('Error adding follower:', error)
      throw error
    }
  }

  async removeFollower(instructorId: string, studentId: string): Promise<void> {
    try {
      const userRef = doc(db, 'users', instructorId)
      const userDoc = await getDoc(userRef)
      const userData = userDoc.data() as IInstructorUser
      
      const currentStudents = userData.students || []
      const updatedStudents = currentStudents.filter(id => id !== studentId)
      
      await updateDoc(userRef, {
        students: updatedStudents,
        updatedAt: serverTimestamp()
      })
    } catch (error) {
      console.error('Error removing follower:', error)
      throw error
    }
  }

  // Recent activity management
  async addRecentActivity(instructorId: string, activity: {
    type: 'enrollment' | 'completion' | 'review' | 'question'
    student: string
    studentId?: string
    course: string
    courseId?: string
    rating?: number
    details?: string
  }): Promise<void> {
    try {
      await addDoc(collection(db, 'users', instructorId, 'recentActivity'), {
        ...activity,
        time: serverTimestamp()
      })
    } catch (error) {
      console.error('Error adding recent activity:', error)
      throw error
    }
  }

  async getRecentActivity(instructorId: string, limit: number = 10): Promise<any[]> {
    try {
      const q = query(
        collection(db, 'users', instructorId, 'recentActivity'),
        orderBy('time', 'desc'),
        limit(limit)
      )
      const snapshot = await getDocs(q)
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (error) {
      console.error('Error fetching recent activity:', error)
      throw error
    }
  }

  // Dashboard data aggregation
  async getInstructorDashboard(instructorId: string): Promise<{
    profile: any
    metrics: any
    recentActivity: any[]
    coursesCreated: string[]
    coursesTeaching: string[]
    totalFollowers: number
  }> {
    try {
      const user = await this.getUserById(instructorId) as IInstructorUser
      const recentActivity = await this.getRecentActivity(instructorId)
      
      return {
        profile: user.publicMetadata?.instructorProfile,
        metrics: user.privateMetadata?.instructorMetrics,
        recentActivity,
        coursesCreated: user.coursesCreated || [],
        coursesTeaching: user.coursesTeaching || [],
        totalFollowers: user.students?.length || 0
      }
    } catch (error) {
      console.error('Error fetching instructor dashboard:', error)
      throw error
    }
  }

  private calculateExperience(joinDate: string): string {
    const join = new Date(joinDate)
    const now = new Date()
    const years = now.getFullYear() - join.getFullYear()
    const months = now.getMonth() - join.getMonth()
    
    if (years > 0) {
      return `${years} year${years > 1 ? 's' : ''}`
    } else if (months > 0) {
      return `${months} month${months > 1 ? 's' : ''}`
    } else {
      return 'Less than a month'
    }
  }
}

// Student-specific service
export class StudentService extends UserService {
  
  async createStudentUser(uid: string, studentData: {
    name: string
    email: string
    country?: string
    interests?: string[]
  }): Promise<void> {
    const studentUser: IStudentUser = {
      uid,
      name: studentData.name,
      displayName: studentData.name,
      email: studentData.email,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      hasSignedIn: true,
      
      publicMetadata: {
        userType: 'student',
        country: studentData.country,
        enrollmentDate: new Date().toISOString(),
        interests: studentData.interests || []
      },
      
      coursesEnrolled: [],
      courseProgress: {},
      subscriptions: [],
      wishlist: [],
      certificates: [],
      
      privateMetadata: {
        settings: {
          theme: 'light',
          notifications: {
            email: true,
            push: true,
            courseUpdates: true,
            promotions: false
          }
        }
      },
      
      unsafeMetadata: {
        urls: []
      }
    }
    
    await setDoc(doc(db, 'users', uid), studentUser)
  }

  async enrollInCourse(studentId: string, courseId: string): Promise<void> {
    try {
      const userRef = doc(db, 'users', studentId)
      const userDoc = await getDoc(userRef)
      const userData = userDoc.data() as IStudentUser
      
      const currentCourses = userData.coursesEnrolled || []
      if (!currentCourses.includes(courseId)) {
        currentCourses.push(courseId)
        
        await updateDoc(userRef, {
          coursesEnrolled: currentCourses,
          updatedAt: serverTimestamp()
        })
      }
    } catch (error) {
      console.error('Error enrolling in course:', error)
      throw error
    }
  }

  async updateCourseProgress(studentId: string, courseId: string, progress: any): Promise<void> {
    try {
      await updateDoc(doc(db, 'users', studentId), {
        [`courseProgress.${courseId}`]: progress,
        updatedAt: serverTimestamp()
      })
    } catch (error) {
      console.error('Error updating course progress:', error)
      throw error
    }
  }
}

// Export service instances
export const userService = new UserService()
export const instructorService = new InstructorService()
export const studentService = new StudentService()

// Utility function to get the appropriate service based on user type
export const getUserService = (user: IUser | null) => {
  if (isInstructor(user)) return instructorService
  if (isStudent(user)) return studentService
  return userService
}
