// hooks/useUserProfile.ts
// import { useState, useEffect, useCallback } from 'react'
// import { useAuth } from '@/context/AuthContext'
// import { 
//   userService, 
//   instructorService, 
//   studentService, 
//   getUserService 
// } from '@/lib/firebase-services/user-service'
// import { 
//   IUser, 
//   IInstructorUser, 
//   IStudentUser,
//   // isInstructor,
//   // isStudent,
//   // isAdmin 
// } from '@/types/user'
// import { isAdmin, isInstructor, isStudent } from '@/lib/firebase-services/users'

export const useUserProfile = () => {
//   const { user: authUser } = useAuth()
//   const [user, setUser] = useState<IUser | null>(authUser)
//   const [loading, setLoading] = useState(false)
//   const [error, setError] = useState<string | null>(null)
//   
//   // Refresh user data from Firestore
//   const refreshUser = useCallback(async () => {
//     if (!authUser?.uid) return
//     
//     setLoading(true)
//     setError(null)
//     
//     try {
//       const userData = await userService.getUserById(authUser.uid)
//       setUser(userData)
//     } catch (err) {
//       console.error('Error refreshing user data:', err)
//       setError('Failed to load user data')
//     } finally {
//       setLoading(false)
//     }
//   }, [authUser?.uid])
//
//   // Update basic profile information
//   const updateBasicInfo = useCallback(async (updates: {
//     name?: string
//     displayName?: string
//     photoURL?: string
//   }) => {
//     if (!user?.uid) throw new Error('No user found')
//     
//     setLoading(true)
//     try {
//       await userService.updateUserBasicInfo(user.uid, updates)
//       await refreshUser()
//     } catch (err) {
//       console.error('Error updating basic info:', err)
//       throw err
//     } finally {
//       setLoading(false)
//     }
//   }, [user?.uid, refreshUser])
//
//   // Update address information
//   const updateAddress = useCallback(async (addressData: {
//     country?: string
//     cityState?: string
//     postalCode?: string
//   }) => {
//     if (!user?.uid) throw new Error('No user found')
//     
//     setLoading(true)
//     try {
//       await userService.updateUserAddress(user.uid, addressData)
//       await refreshUser()
//     } catch (err) {
//       console.error('Error updating address:', err)
//       throw err
//     } finally {
//       setLoading(false)
//     }
//   }, [user?.uid, refreshUser])
//
//   // Update user settings
//   const updateSettings = useCallback(async (settings: any) => {
//     if (!user?.uid) throw new Error('No user found')
//     
//     setLoading(true)
//     try {
//       await userService.updateUserSettings(user.uid, settings)
//       await refreshUser()
//     } catch (err) {
//       console.error('Error updating settings:', err)
//       throw err
//     } finally {
//       setLoading(false)
//     }
//   }, [user?.uid, refreshUser])
//
//   // Delete account
//   const deleteAccount = useCallback(async () => {
//     if (!user?.uid) throw new Error('No user found')
//     
//     setLoading(true)
//     try {
//       await userService.deleteUser(user.uid)
//       // Auth context should handle the sign out
//     } catch (err) {
//       console.error('Error deleting account:', err)
//       throw err
//     } finally {
//       setLoading(false)
//     }
//   }, [user?.uid])
//
//   // Load user data on mount
//   useEffect(() => {
//     if (authUser && !user) {
//       refreshUser()
//     }
//   }, [authUser, user, refreshUser])
//
//   return {
//     user,
//     loading,
//     error,
//     refreshUser,
//     updateBasicInfo,
//     updateAddress,
//     updateSettings,
//     deleteAccount,
//     // Type helpers
//     isInstructor: isInstructor(user),
//     isStudent: isStudent(user),
//     isAdmin: isAdmin(user)
//   }
// }
//
// // Instructor-specific hook
// export const useInstructorProfile = () => {
//   const { user, loading, error, refreshUser } = useUserProfile()
//   const [dashboardData, setDashboardData] = useState<any>(null)
//   const [dashboardLoading, setDashboardLoading] = useState(false)
//
//   const instructor = isInstructor(user) ? user as IInstructorUser : null
//
//   // Update instructor metadata
//   const updateMetadata = useCallback(async (metadata: {
//     bio?: string
//     phone?: string
//     specializations?: string[]
//     experience?: string
//     certifications?: string[]
//     languages?: string[]
//     timeZone?: string
//   }) => {
//     if (!instructor?.uid) throw new Error('No instructor found')
//     
//     try {
//       await instructorService.updateInstructorMetadata(instructor.uid, metadata)
//       await refreshUser()
//     } catch (err) {
//       console.error('Error updating instructor metadata:', err)
//       throw err
//     }
//   }, [instructor?.uid, refreshUser])
//
//   // Update instructor profile
//   const updateProfile = useCallback(async (profileData: {
//     name?: string
//     title?: string
//     avatar?: string
//   }) => {
//     if (!instructor?.uid) throw new Error('No instructor found')
//     
//     try {
//       await instructorService.updateInstructorProfile(instructor.uid, profileData)
//       await refreshUser()
//     } catch (err) {
//       console.error('Error updating instructor profile:', err)
//       throw err
//     }
//   }, [instructor?.uid, refreshUser])
//
//   // Update payout settings
//   const updatePayoutSettings = useCallback(async (payoutData: {
//     accountId?: string
//     routingNumber?: string
//     accountNumber?: string
//     minimumPayout?: number
//     autoPayoutEnabled?: boolean
//     payoutSchedule?: 'weekly' | 'monthly' | 'quarterly'
//   }) => {
//     if (!instructor?.uid) throw new Error('No instructor found')
//     
//     try {
//       await instructorService.updatePayoutSettings(instructor.uid, payoutData)
//       await refreshUser()
//     } catch (err) {
//       console.error('Error updating payout settings:', err)
//       throw err
//     }
//   }, [instructor?.uid, refreshUser])
//
//   // Update tax information
//   const updateTaxInfo = useCallback(async (taxData: {
//     taxId?: string
//     w9OnFile?: boolean
//     taxCountry?: string
//   }) => {
//     if (!instructor?.uid) throw new Error('No instructor found')
//     
//     try {
//       await instructorService.updateTaxInfo(instructor.uid, taxData)
//       await refreshUser()
//     } catch (err) {
//       console.error('Error updating tax info:', err)
//       throw err
//     }
//   }, [instructor?.uid, refreshUser])
//
//   // Update social media links
//   const updateSocialMedia = useCallback(async (socialData: {
//     linkedinProfile?: string
//     personalWebsite?: string
//     socialMedia?: Record<string, string>
//   }) => {
//     if (!instructor?.uid) throw new Error('No instructor found')
//     
//     try {
//       await instructorService.updateUnsafeMetadata(instructor.uid, socialData)
//       await refreshUser()
//     } catch (err) {
//       console.error('Error updating social media:', err)
//       throw err
//     }
//   }, [instructor?.uid, refreshUser])
//
//   // Load dashboard data
//   const loadDashboard = useCallback(async () => {
//     if (!instructor?.uid) return
//     
//     setDashboardLoading(true)
//     try {
//       const dashboard = await instructorService.getInstructorDashboard(instructor.uid)
//       setDashboardData(dashboard)
//     } catch (err) {
//       console.error('Error loading dashboard:', err)
//     } finally {
//       setDashboardLoading(false)
//     }
//   }, [instructor?.uid])
//
//   // Add recent activity
//   const addActivity = useCallback(async (activity: {
//     type: 'enrollment' | 'completion' | 'review' | 'question'
//     student: string
//     course: string
//     studentId?: string
//     courseId?: string
//     rating?: number
//     details?: string
//   }) => {
//     if (!instructor?.uid) throw new Error('No instructor found')
//     
//     try {
//       await instructorService.addRecentActivity(instructor.uid, activity)
//       // Optionally reload dashboard
//       await loadDashboard()
//     } catch (err) {
//       console.error('Error adding activity:', err)
//       throw err
//     }
//   }, [instructor?.uid, loadDashboard])
//
//   // Load dashboard on mount
//   useEffect(() => {
//     if (instructor && !dashboardData) {
//       loadDashboard()
//     }
//   }, [instructor, dashboardData, loadDashboard])
//
//   return {
//     user,
//     instructor,
//     loading,
//     error,
//     dashboardData,
//     dashboardLoading,
//     refreshUser,
//     updateMetadata,
//     updateProfile,
//     updatePayoutSettings,
//     updateTaxInfo,
//     updateSocialMedia,
//     loadDashboard,
//     addActivity
//   }
// }
//
// // Student-specific hook  
// export const useStudentProfile = () => {
//   const { user, loading, error, refreshUser } = useUserProfile()
//   
//   const student = isStudent(user) ? user as IStudentUser : null
//
//   // Enroll in course
//   const enrollInCourse = useCallback(async (courseId: string) => {
//     if (!student?.uid) throw new Error('No student found')
//     
//     try {
//       await studentService.enrollInCourse(student.uid, courseId)
//       await refreshUser()
//     } catch (err) {
//       console.error('Error enrolling in course:', err)
//       throw err
//     }
//   }, [student?.uid, refreshUser])
//
//   // Update course progress
//   const updateProgress = useCallback(async (courseId: string, progress: any) => {
//     if (!student?.uid) throw new Error('No student found')
//     
//     try {
//       await studentService.updateCourseProgress(student.uid, courseId, progress)
//       await refreshUser()
//     } catch (err) {
//       console.error('Error updating progress:', err)
//       throw err
//     }
//   }, [student?.uid, refreshUser])
//
//   return {
//     user,
//     student,
//     loading,
//     error,
//     refreshUser,
//     enrollInCourse,
//     updateProgress
//   }
}
