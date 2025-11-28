import { db } from "@/lib/firebase-services/firebaseConfig"
import { serializeFirestoreData } from "@/lib/utils"
import { ICourse, ILearningMaterial, IUserCourseProgress } from "@/types/user"
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore"

async function getCurrentVideoForUser(userId: string, courseId: string): Promise<ILearningMaterial | null> {
  try {
    // Get user's progress for this course
    const progressQuery = query(
      collection(db, 'courseProgress'), 
      where('userId', '==', userId),
      where('courseId', '==', courseId)
    )
    const progressSnapshot = await getDocs(progressQuery)
    
    if (progressSnapshot.empty) {
      console.warn(`No progress found for user ${userId} in course ${courseId}`)
      return null
    }
    
    const progressData = progressSnapshot.docs[0].data() as IUserCourseProgress
    
    // Get course data
    const courseRef = doc(db, 'courses', courseId)
    const courseDoc = await getDoc(courseRef)
    
    if (!courseDoc.exists()) {
      console.warn(`Course ${courseId} not found`)
      return null
    }
    
    const courseData = courseDoc.data() as ICourse
    
    // Find current video
    if (courseData.chapters && progressData.currentSection) {
      for (const chapter of courseData.chapters) {
        const section = chapter.sections.find(s => s.id === progressData.currentSection)
        if (section) {
          const currentVideo = section.learningMaterials.find(
            material => material.type === 'video' && material.url
          )
          if (currentVideo) {
            return serializeFirestoreData(currentVideo)
          }
        }
      }
    }
    
    // Fallback: check sections array directly
    if (courseData.sections && progressData.currentSection) {
      const section = courseData.sections.find(s => s.id === progressData.currentSection)
      if (section) {
        const currentVideo = section.learningMaterials.find(
          material => material.type === 'video' && material.url
        )
        if (currentVideo) {
          return serializeFirestoreData(currentVideo)
        }
      }
    }
    
    return null
  } catch (err) {
    console.error('Error fetching current video:', err)
    return null
  }
}
