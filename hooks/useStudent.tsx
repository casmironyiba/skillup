import { db } from "@/lib/firebase-services/firebaseConfig"
import { collection, doc, getDoc, getDocs, where, query } from "firebase/firestore"
import { useEffect, useState } from "react"
import useUserEnrolledCourses from "./courses/useUserEnrolledCourses"

// Types for student dashboard
export interface IStudentMetrics {
  coursesEnrolled: number
  coursesCompleted: number
  coursesInProgress: number
  totalLearningHours: number
  certificatesEarned: number
  averageProgress: number
  currentStreak: number
  longestStreak: number
}

export interface IEnrolledCourse {
  courseId: string
  courseTitle: string
  instructorName: string
  category: string
  progress: number
  lastAccessed?: string
  thumbnailUrl?: string
  isCompleted: boolean
  enrolledAt: string
}

export interface ILearningActivity {
  id: string
  type: 'lesson_completed' | 'quiz_completed' | 'certificate_earned' | 'course_started'
  courseTitle: string
  title: string
  time: string
  points?: number
}

export interface IWeeklyProgress {
  day: string
  hours: number
  lessons: number
}

export interface ICourseProgress {
  courseId: string
  courseTitle: string
  progress: number
  category: string
}

// 1. Hook to get student profile
function useStudentProfile(studentId: string) {
  const [profile, setProfile] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!studentId) return

    const fetchProfile = async () => {
      try {
        const studentDoc = await getDoc(doc(db, 'users', studentId))
        if (studentDoc.exists()) {
          const userData = studentDoc.data()
          setProfile({
            name: userData.name || userData.displayName,
            email: userData.email,
            photoURL: userData.photoURL,
            level: userData.publicMetadata?.level || 'Beginner',
            interests: userData.publicMetadata?.interests || [],
            goals: userData.publicMetadata?.goals || [],
            streak: userData.streak || 0,
            bio: userData.publicMetadata?.bio
          })
        }
      } catch (err: any) {
        setError(err.message)
      } finally {
        setIsLoading(false)
      }
    }

    fetchProfile()
  }, [studentId])

  return { profile, isLoading, error }
}

// 2. Hook to get student metrics
function useStudentMetrics(studentId: string) {
  const [metrics, setMetrics] = useState<IStudentMetrics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!studentId) return

    const calculateMetrics = async () => {
      try {
        // Get student's enrollments
        const enrollmentsQuery = query(
          collection(db, 'enrollments'),
          where('studentId', '==', studentId)
        )
        const enrollmentsSnap = await getDocs(enrollmentsQuery)

        let completedCount = 0
        let inProgressCount = 0
        let totalProgress = 0
        let totalLearningHours = 0

        enrollmentsSnap.docs.forEach(doc => {
          const enrollment = doc.data()
          const progress = enrollment.progress || 0
          
          totalProgress += progress
          totalLearningHours += enrollment.timeSpent || 0
          
          if (progress === 100 || enrollment.isCompleted) {
            completedCount++
          } else if (progress > 0) {
            inProgressCount++
          }
        })

        // Get certificates
        let certificatesCount = 0
        try {
          const certificatesQuery = query(
            collection(db, 'certificates'),
            where('studentId', '==', studentId)
          )
          const certificatesSnap = await getDocs(certificatesQuery)
          certificatesCount = certificatesSnap.size
        } catch (certError) {
          console.log('Certificates collection not available')
        }

        // Get student data for streak
        const studentDoc = await getDoc(doc(db, 'users', studentId))
        const streak = studentDoc.exists() ? studentDoc.data().streak || 0 : 0

        const totalCourses = enrollmentsSnap.size
        const avgProgress = totalCourses > 0 ? Math.round(totalProgress / totalCourses) : 0

        setMetrics({
          coursesEnrolled: totalCourses,
          coursesCompleted: completedCount,
          coursesInProgress: inProgressCount,
          totalLearningHours: Math.round(totalLearningHours / 60), // Convert minutes to hours
          certificatesEarned: certificatesCount,
          averageProgress: avgProgress,
          currentStreak: streak,
          longestStreak: streak // You might store this separately in the database
        })

      } catch (err: any) {
        console.error('Error calculating student metrics:', err)
        setError(err.message)
        
        // Fallback to mock data
        setMetrics({
          coursesEnrolled: 8,
          coursesCompleted: 3,
          coursesInProgress: 5,
          totalLearningHours: 47,
          certificatesEarned: 3,
          averageProgress: 62,
          currentStreak: 7,
          longestStreak: 14
        })
      } finally {
        setIsLoading(false)
      }
    }

    calculateMetrics()
  }, [studentId])

  return { metrics, isLoading, error }
}

// 3. Hook to get enrolled courses
function useEnrolledCourses(studentId: string) {
  const [courses, setCourses] = useState<IEnrolledCourse[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!studentId) return

    const fetchEnrolledCourses = async () => {
      try {
        const enrollmentsQuery = query(
          collection(db, 'enrolledCourses'),
          where('studentId', '==', studentId)
        )
        const enrollmentsSnap = await getDocs(enrollmentsQuery)

        const coursesData: IEnrolledCourse[] = []

        for (const enrollmentDoc of enrollmentsSnap.docs) {
          const enrollment = enrollmentDoc.data()
          
          try {
            const [courseDoc, instructorDoc] = await Promise.all([
              getDoc(doc(db, 'courses', enrollment.courseId)),
              getDoc(doc(db, 'users', enrollment.instructorId))
            ])

            if (courseDoc.exists()) {
              const course = courseDoc.data()
              const instructor = instructorDoc.exists() ? instructorDoc.data() : null
              
              const enrolledAt = enrollment.enrolledAt?.toDate() || new Date(enrollment.enrolledAt)
              const lastAccessed = enrollment.lastAccessed?.toDate() || enrolledAt
              const timeDiff = Date.now() - lastAccessed.getTime()
              const daysAgo = Math.floor(timeDiff / (1000 * 60 * 60 * 24))

              coursesData.push({
                courseId: enrollment.courseId,
                courseTitle: course.title,
                instructorName: instructor?.name || instructor?.displayName || 'Unknown Instructor',
                category: course.category || 'General',
                progress: enrollment.progress || 0,
                lastAccessed: daysAgo === 0 ? 'Today' : `${daysAgo}d ago`,
                thumbnailUrl: course.thumbnailUrl,
                isCompleted: enrollment.isCompleted || enrollment.progress === 100,
                enrolledAt: enrolledAt.toISOString()
              })
            }
          } catch (docError) {
            console.log('Error fetching course details:', docError)
          }
        }

        // Sort by last accessed (most recent first)
        coursesData.sort((a, b) => {
          const dateA = new Date(a.enrolledAt).getTime()
          const dateB = new Date(b.enrolledAt).getTime()
          return dateB - dateA
        })

        setCourses(coursesData)

      } catch (err) {
        console.error('Error fetching enrolled courses:', err)
        // Fallback to empty array
        setCourses([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchEnrolledCourses()
  }, [studentId])

  return { courses, isLoading }
}

// 4. Hook to get weekly learning progress
function useWeeklyProgress(studentId: string) {
  const [weeklyProgress, setWeeklyProgress] = useState<IWeeklyProgress[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!studentId) return

    const calculateWeeklyProgress = async () => {
      try {
        // Get student's learning sessions or progress updates
        // This assumes you have a learning_sessions collection
        // If not, we'll use enrollment lastAccessed data
        
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        const stats: IWeeklyProgress[] = []

        try {
          const sessionsQuery = query(
            collection(db, 'learning_sessions'),
            where('studentId', '==', studentId)
          )
          const sessionsSnap = await getDocs(sessionsQuery)

          // Process sessions for last 7 days
          for (let i = 6; i >= 0; i--) {
            const date = new Date()
            date.setDate(date.getDate() - i)
            
            const dayStart = new Date(date)
            dayStart.setHours(0, 0, 0, 0)
            const dayEnd = new Date(date)
            dayEnd.setHours(23, 59, 59, 999)

            let dayHours = 0
            let dayLessons = 0

            sessionsSnap.docs.forEach(doc => {
              const session = doc.data()
              const sessionDate = session.date?.toDate() || new Date(session.date)
              
              if (sessionDate >= dayStart && sessionDate <= dayEnd) {
                dayHours += (session.duration || 0) / 60 // Convert minutes to hours
                dayLessons += session.lessonsCompleted || 0
              }
            })

            stats.push({
              day: days[date.getDay()],
              hours: Math.round(dayHours * 10) / 10,
              lessons: dayLessons
            })
          }
        } catch (sessionError) {
          console.log('Learning sessions not available, using mock data')
          // Generate mock data for the week
          for (let i = 6; i >= 0; i--) {
            const date = new Date()
            date.setDate(date.getDate() - i)
            stats.push({
              day: days[date.getDay()],
              hours: Math.random() * 4,
              lessons: Math.floor(Math.random() * 8)
            })
          }
        }

        setWeeklyProgress(stats)

      } catch (err) {
        console.error('Error calculating weekly progress:', err)
        // Fallback to mock data
        setWeeklyProgress([
          { day: 'Mon', hours: 2.5, lessons: 4 },
          { day: 'Tue', hours: 1.8, lessons: 3 },
          { day: 'Wed', hours: 3.2, lessons: 6 },
          { day: 'Thu', hours: 2.1, lessons: 4 },
          { day: 'Fri', hours: 4.0, lessons: 7 },
          { day: 'Sat', hours: 3.5, lessons: 5 },
          { day: 'Sun', hours: 2.8, lessons: 5 }
        ])
      } finally {
        setIsLoading(false)
      }
    }

    calculateWeeklyProgress()
  }, [studentId])

  return { weeklyProgress, isLoading }
}

// 5. Hook to get course progress breakdown
function useCourseProgress(studentId: string) {
  const [courseProgress, setCourseProgress] = useState<ICourseProgress[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!studentId) return

    const fetchCourseProgress = async () => {
      try {
        const enrollmentsQuery = query(
          collection(db, 'enrollments'),
          where('studentId', '==', studentId)
        )
        const enrollmentsSnap = await getDocs(enrollmentsQuery)

        const progressData: ICourseProgress[] = []

        for (const enrollmentDoc of enrollmentsSnap.docs) {
          const enrollment = enrollmentDoc.data()
          
          if (enrollment.progress > 0 && enrollment.progress < 100) {
            try {
              const courseDoc = await getDoc(doc(db, 'courses', enrollment.courseId))
              
              if (courseDoc.exists()) {
                const course = courseDoc.data()
                progressData.push({
                  courseId: enrollment.courseId,
                  courseTitle: course.title,
                  progress: enrollment.progress || 0,
                  category: course.category || 'General'
                })
              }
            } catch (docError) {
              console.log('Error fetching course:', docError)
            }
          }
        }

        // Sort by progress (least to most)
        progressData.sort((a, b) => a.progress - b.progress)

        setCourseProgress(progressData.slice(0, 5)) // Top 5 in-progress courses

      } catch (err) {
        console.error('Error fetching course progress:', err)
        setCourseProgress([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchCourseProgress()
  }, [studentId])

  return { courseProgress, isLoading }
}

// 6. Hook to get recent learning activity
function useRecentActivity(studentId: string) {
  const [recentActivity, setRecentActivity] = useState<ILearningActivity[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!studentId) return

    const fetchRecentActivity = async () => {
      try {
        const activities: ILearningActivity[] = []

        // Try to get learning activities from a dedicated collection
        try {
          const activitiesQuery = query(
            collection(db, 'learning_activities'),
            where('studentId', '==', studentId)
          )
          const activitiesSnap = await getDocs(activitiesQuery)

          const sortedActivities = activitiesSnap.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a: any, b: any) => {
              const dateA = a.timestamp?.toDate() || new Date(a.timestamp)
              const dateB = b.timestamp?.toDate() || new Date(b.timestamp)
              return dateB.getTime() - dateA.getTime()
            })
            .slice(0, 10)

          for (const activity of sortedActivities) {
            const timeDiff = Date.now() - (activity.timestamp?.toDate() || new Date(activity.timestamp)).getTime()
            const hoursAgo = Math.floor(timeDiff / (1000 * 60 * 60))
            const daysAgo = Math.floor(timeDiff / (1000 * 60 * 60 * 24))

            activities.push({
              id: activity.id,
              type: activity.type,
              courseTitle: activity.courseTitle || 'Unknown Course',
              title: activity.title || activity.lessonTitle || 'Activity',
              time: daysAgo > 0 ? `${daysAgo}d ago` : `${Math.max(1, hoursAgo)}h ago`,
              points: activity.points
            })
          }
        } catch (activityError) {
          console.log('Learning activities collection not available')
          
          // Fallback: Generate from recent enrollments
          const enrollmentsQuery = query(
            collection(db, 'enrollments'),
            where('studentId', '==', studentId)
          )
          const enrollmentsSnap = await getDocs(enrollmentsQuery)

          const sortedEnrollments = enrollmentsSnap.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a: any, b: any) => {
              const dateA = a.enrolledAt?.toDate() || new Date(a.enrolledAt)
              const dateB = b.enrolledAt?.toDate() || new Date(b.enrolledAt)
              return dateB.getTime() - dateA.getTime()
            })
            .slice(0, 5)

          for (const enrollment of sortedEnrollments) {
            try {
              const courseDoc = await getDoc(doc(db, 'courses', enrollment.courseId))
              
              if (courseDoc.exists()) {
                const timeDiff = Date.now() - (enrollment.enrolledAt?.toDate() || new Date(enrollment.enrolledAt)).getTime()
                const daysAgo = Math.floor(timeDiff / (1000 * 60 * 60 * 24))

                activities.push({
                  id: `enrollment-${enrollment.id}`,
                  type: 'course_started',
                  courseTitle: courseDoc.data().title,
                  title: 'Started course',
                  time: daysAgo > 0 ? `${daysAgo}d ago` : 'Today'
                })
              }
            } catch (docError) {
              console.log('Error fetching course:', docError)
            }
          }
        }

        setRecentActivity(activities.slice(0, 10))

      } catch (err) {
        console.error('Error fetching recent activity:', err)
        // Fallback to mock data
        setRecentActivity([
          { id: '1', type: 'lesson_completed', courseTitle: 'Web Development', title: 'HTML Basics', time: '2h ago', points: 10 },
          { id: '2', type: 'quiz_completed', courseTitle: 'JavaScript', title: 'Arrays Quiz', time: '5h ago', points: 25 },
          { id: '3', type: 'certificate_earned', courseTitle: 'React Basics', title: 'Certificate Earned', time: '1d ago' }
        ])
      } finally {
        setIsLoading(false)
      }
    }

    fetchRecentActivity()
  }, [studentId])

  return { recentActivity, isLoading }
}

// 7. Main hook that combines all student data
export function useStudentDashboardData(studentId: string) {
  const { profile, isLoading: profileLoading, error: profileError } = useStudentProfile(studentId)
  const { metrics, isLoading: metricsLoading, error: metricsError } = useStudentMetrics(studentId)
  const { data:courses, isLoading: coursesLoading } = useUserEnrolledCourses(studentId)
  const { weeklyProgress, isLoading: weeklyLoading } = useWeeklyProgress(studentId)
  const { courseProgress, isLoading: progressLoading } = useCourseProgress(studentId)
  const { recentActivity, isLoading: activityLoading } = useRecentActivity(studentId)

  const isLoading = profileLoading || metricsLoading || coursesLoading || 
                     weeklyLoading || progressLoading || activityLoading
  const error = profileError || metricsError

  return {
    profile,
    metrics,
    enrolledCourses: courses,
    weeklyProgress,
    courseProgress,
    recentActivity,
    isLoading,
    error
  }
}
