import { db } from "@/lib/firebase-services/firebaseConfig"
import { convertTimestamps, serializeFirestoreData } from "@/lib/utils"
import { IChapter, ICourse, ICourseProgress, ILearningMaterial, ISection, IUserCourseProgress } from "@/types/user"
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore"

async function getCourseQuery(courseId: string) {
  try {
    const docRef = doc(db, "courses", courseId)
    const docSnap = await getDoc(docRef)

    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as ICourse
    } else {
      return null
    }
  } catch (error) {
    console.error("Error fetching course:", error)
    throw error
  }
}


async function getCoursesQuery(category?: string) {
  const coursesRef = collection(db, "courses");

  const q = category
    ? query(coursesRef, where("category", "==", category))
    : coursesRef;

  const snapshot = await getDocs(q);

  if (snapshot.empty) return [];

  return snapshot.docs.map(doc => {
    const data = doc.data();

    return {
      id: doc.id,
      ...convertTimestamps(data)
    };
  });
}

async function getCourseByIdQuery(courseId: string): Promise<ICourse | null> {
  if (!courseId) return null

  try {
    const courseRef = doc(db, 'courses', courseId)
    const courseSnap = await getDoc(courseRef)

    if (!courseSnap.exists()) return null

    const data = courseSnap.data()

    // Transform the data to match our interfaces
    const transformedSections: ISection[] = (data.sections || []).map((section: any, index: number) => ({
      id: section.id || `section-${index}`,
      title: section.title || section.sectionTitle || 'Untitled Section', // Handle both title and sectionTitle
      description: section.description || '',
      isPublished: section.isPublished || false,
      order: section.order ?? index,
      chapters: (section.chapters || []).map((chapter: any, chapterIndex: number) => ({
        id: chapter.id || `chapter-${chapterIndex}`,
        title: chapter.title || 'Untitled Chapter',
        content: chapter.content,
        video: chapter.video,
        description: chapter.description || '',
        materials: (chapter.materials || []).map((material: any, materialIndex: number) => ({
          id: material.id || `material-${materialIndex}`,
          type: material.type || 'document',
          title: material.title || 'Untitled Material',
          url: material.url || '',
          description: material.description,
          size: material.size,
          isRequired: material.isRequired || false,
          duration: material.duration,
          order: material.order ?? materialIndex
        })),
        isPublished: chapter.isPublished || false,
        freePreview: chapter.freePreview || false,
        type: chapter.type,
        duration: chapter.duration,
        order: chapter.order ?? chapterIndex
      }))
    }))

    return {
      id: courseSnap.id,
      instructorId: data.instructorId || '',
      instructorName: data.instructorName || '',
      title: data.title || '',
      description: data.description || '',
      coursePreview: data.coursePreview || '',
      category: data.category || '',
      image: data.image || '',
      price: data.price || 0,
      level: data.level || 'Beginner',
      status: data.status || 'Draft',
      rejectionReason: data.rejectionReason || '',
      // Convert Firestore timestamps to ISO strings
      lastUpdatedAt: data.lastUpdatedAt?.toDate?.()?.toISOString() || data.lastUpdatedAt || null,
      lastUpdatedBy: data.lastUpdatedBy || null,
      sections: transformedSections,
      enrolledStudents: data.enrolledStudents || [],
      views: data.views,
      // Convert createdAt timestamp
      createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt || null,
      chapters: data.chapters
    }
  } catch (error) {
    console.error('Error fetching course:', error)
    return null
  }
}
// async function getUserCoursesByQuery(userId: string): Promise<ICourse[]> {
//   try {
//     const coursesRef = collection(db, "courses");
//     const q = query(coursesRef, where("instructorId", "==", userId));
//     const snapshot = await getDocs(q);
//     const courses: ICourse[] = [];
//
//     snapshot.forEach((doc) => {
//       const data = doc.data();
//
//       // Convert Firebase Timestamps to plain Date objects
//       const courseData: ICourse = {
//         id: doc.id,
//         ...data,
//         // Convert Firebase Timestamps to Date objects to avoid serialization issues
//         createdAt: data.createdAt?.toDate?.() || new Date(),
//         lastUpdatedAt: data.lastUpdatedAt?.toDate?.() || new Date(),
//         // Handle any other timestamp fields you might have
//         // Add default values for required fields if they might be missing
//         instructorId: data.instructorId || userId,
//         title: data.title || '',
//         description: data.description || '',
//         // Add other required fields with defaults as needed based on your ICourse interface
//       } as ICourse;
//
//       courses.push(courseData);
//     });
//
//     return courses;
//   } catch (error) {
//     console.error("Error fetching user courses:", error);
//     throw error;
//   }
// }

async function getUserEnrolledCoursesQuery(userId: string) {
  try {
    const q = query(
      collection(db, 'courseProgress'),
      where('userId', '==', userId)
    );

    const snapshot = await getDocs(q);

    const enrolledCourses = await Promise.all(
      snapshot.docs.map(async (docSnap) => {
        const data = docSnap.data();
        const courseRef = doc(db, 'courses', data.courseId);
        const courseDoc = await getDoc(courseRef);

        return {
          id: courseDoc.id,
          ...courseDoc.data(),
          progress: data.progress, // optional: attach progress
        };
      })
    );

    return enrolledCourses;
  } catch (error) {
    console.error('Error getting user enrolled courses:', error);
    return [];
  }
}

async function getUserEnrolledCoursesServer(userId: string) {
  console.log('=== START getUserEnrolledCoursesServer ===')
  console.log('1. userId:', userId)
  console.log('2. db exists:', !!db)
  
  try {
    const q = query(collection(db, 'courseProgress'), where('userId', '==', userId))
    console.log('3. Query created successfully')
    
    const snapshot = await getDocs(q)
    console.log('4. Snapshot retrieved, doc count:', snapshot.docs.length)
    console.log('5. Snapshot empty?:', snapshot.empty)
    
    if (snapshot.empty) {
      console.log('6. No course progress documents found - returning empty array')
      return []
    }
    
    console.log('7. Starting to process', snapshot.docs.length, 'documents')
    
    const enrolledCourses = await Promise.all(
      snapshot.docs.map(async (docSnap, index) => {
        console.log(`8.${index} Processing doc:`, docSnap.id)
        const progressData = docSnap.data() as ICourseProgress
        console.log(`9.${index} Progress data courseId:`, progressData.courseId)
        
        const courseRef = doc(db, 'courses', progressData.courseId)
        const courseDoc = await getDoc(courseRef)
        console.log(`10.${index} Course doc exists?:`, courseDoc.exists())
        
        if (!courseDoc.exists()) {
          console.warn(`11.${index} Course ${progressData.courseId} not found - returning null`)
          return null
        }
        
        const courseData = courseDoc.data() as ICourse
        console.log(`12.${index} Course data retrieved:`, courseDoc.id)
        
        // Find current video from learning materials
        let currentVideo: ILearningMaterial | null = null
        let currentChapter: IChapter | null = null
        let currentSection: ISection | null = null
        
        if (courseData.chapters && progressData.currentSection) {
          for (const chapter of courseData.chapters) {
            const section = chapter.sections.find(s => s.id === progressData.currentSection)
            if (section) {
              currentChapter = chapter
              currentSection = section
              currentVideo = section.learningMaterials.find(
                material => material.type === 'video' && material.url
              ) || null
              break
            }
          }
        }
        
        if (!currentVideo && courseData.sections && progressData.currentSection) {
          currentSection = courseData.sections.find(s => s.id === progressData.currentSection) || null
          if (currentSection) {
            currentVideo = currentSection.learningMaterials.find(
              material => material.type === 'video' && material.url
            ) || null
          }
        }
        
        const enrichedCourseData = {
          id: courseDoc.id,
          ...courseData,
          progress: progressData.totalProgress,
          currentChapter,
          currentSection,
          currentVideo,
          progressData: {
            currentSection: progressData.currentSection,
            completedSections: progressData.completedSections,
            totalProgress: progressData.totalProgress,
            lastWatchedAt: progressData.lastWatchedAt,
            currentVideoTime: progressData.currentVideoTime,
            currentVideoUrl: progressData.currentVideoUrl,
            sectionProgress: progressData.sectionProgress
          }
        }
        
        console.log(`13.${index} About to serialize...`)
        const serialized = serializeFirestoreData(enrichedCourseData)
        console.log(`14.${index} Serialized result is null?:`, serialized === null)
        console.log(`15.${index} Serialized result type:`, typeof serialized)
        
        return serialized
      })
    )
    
    console.log('16. All courses processed, array length:', enrolledCourses.length)
    console.log('17. Courses array:', enrolledCourses)
    console.log('18. Null count:', enrolledCourses.filter(c => c === null).length)
    
    const filteredCourses = enrolledCourses.filter(course => course !== null)
    console.log('19. After filtering, count:', filteredCourses.length)
    console.log('20. Filtered courses:', filteredCourses)
    console.log('=== END getUserEnrolledCoursesServer ===')
    
    return filteredCourses
  } catch (err) {
    console.error('ERROR in getUserEnrolledCoursesServer:', err)
    return []
  }
}

// async function getUserEnrolledCoursesServer(userId: string) {
//   try {
//     console.log('Fetching enrolled courses for userId:', userId)
//     
//     const q = query(collection(db, 'courseProgress'), where('userId', '==', userId))
//     const snapshot = await getDocs(q)
//     
//     console.log('Found course progress documents:', snapshot.docs.length)
//     
//     if (snapshot.empty) {
//       console.log('No enrolled courses found for user')
//       return []
//     }
//     
//     const enrolledCourses = await Promise.all(
//       snapshot.docs.map(async (docSnap) => {
//         const progressData = docSnap.data() as ICourseProgress
//         console.log('Processing progress data:', progressData.courseId)
//         
//         const courseRef = doc(db, 'courses', progressData.courseId)
//         const courseDoc = await getDoc(courseRef)
//         
//         if (!courseDoc.exists()) {
//           console.warn(`Course ${progressData.courseId} not found`)
//           return null
//         }
//         
//         const courseData = courseDoc.data() as ICourse
//         console.log('Found course:', courseDoc.id)
//         
//         // ... rest of your code
//         
//         const enrichedCourseData = {
//           id: courseDoc.id,
//           ...courseData,
//           progress: progressData.totalProgress,
//           currentChapter,
//           currentSection,
//           currentVideo,
//           progressData: {
//             currentSection: progressData.currentSection,
//             completedSections: progressData.completedSections,
//             totalProgress: progressData.totalProgress,
//             lastWatchedAt: progressData.lastWatchedAt,
//             currentVideoTime: progressData.currentVideoTime,
//             currentVideoUrl: progressData.currentVideoUrl,
//             sectionProgress: progressData.sectionProgress
//           }
//         }
//         
//         const serialized = serializeFirestoreData(enrichedCourseData)
//         console.log('Serialized course data:', serialized)
//         return serialized
//       })
//     )
//     
//     const filteredCourses = enrolledCourses.filter(course => course !== null)
//     console.log('Returning courses count:', filteredCourses.length)
//     
//     return filteredCourses
//   } catch (err) {
//     console.error('Error fetching enrolled courses:', err)
//     return []
//   }
// }
// async function getUserEnrolledCoursesServer(userId: string) {
//   try {
//     const q = query(collection(db, 'courseProgress'), where('userId', '==', userId))
//     const snapshot = await getDocs(q)
//     const enrolledCourses = await Promise.all(
//       snapshot.docs.map(async (docSnap) => {
//         const progressData = docSnap.data() as ICourseProgress
//         console.log(progressData)
//         const courseRef = doc(db, 'courses', progressData.courseId)
//         const courseDoc = await getDoc(courseRef)
//
//         if (!courseDoc.exists()) {
//           console.warn(`Course ${progressData.courseId} not found`)
//           return null
//         }
//
//         const courseData = courseDoc.data() as ICourse
//
//         // Find current video from learning materials
//         let currentVideo: ILearningMaterial | null = null
//         let currentChapter: IChapter | null = null
//         let currentSection: ISection | null = null
//
//         if (courseData.chapters && progressData.currentSection) {
//           // Find the current chapter and section
//           for (const chapter of courseData.chapters) {
//             const section = chapter.sections.find(s => s.id === progressData.currentSection)
//             if (section) {
//               currentChapter = chapter
//               currentSection = section
//               // Find the current video in learning materials
//               currentVideo = section.learningMaterials.find(
//                 material => material.type === 'video' && material.url
//               ) || null
//               break
//             }
//           }
//         }
//
//         // If no current video found in chapters, check sections array directly
//         if (!currentVideo && courseData.sections && progressData.currentSection) {
//           currentSection = courseData.sections.find(s => s.id === progressData.currentSection) || null
//           if (currentSection) {
//             currentVideo = currentSection.learningMaterials.find(
//               material => material.type === 'video' && material.url
//             ) || null
//           }
//         }
//
//         const enrichedCourseData = {
//           id: courseDoc.id,
//           ...courseData,
//           progress: progressData.totalProgress,
//           currentChapter,
//           currentSection,
//           currentVideo,
//           progressData: {
//             currentSection: progressData.currentSection,
//             completedSections: progressData.completedSections,
//             totalProgress: progressData.totalProgress,
//             lastWatchedAt: progressData.lastWatchedAt,
//             currentVideoTime: progressData.currentVideoTime,
//             currentVideoUrl: progressData.currentVideoUrl,
//             sectionProgress: progressData.sectionProgress
//           }
//         }
//
//         // Serialize the data to convert Firestore Timestamps to strings
//         return serializeFirestoreData(enrichedCourseData)
//       })
//     )
//
//     // Filter out null values (deleted courses)
//     return enrolledCourses.filter(course => course !== null)
//   } catch (err) {
//     console.error('Error fetching enrolled courses:', err)
//     return []
//   }
// }

async function getUserCourseProgressQuery(
  userId: string,
  courseId: string
): Promise<IUserCourseProgress | null> {
  try {
    const q = query(
      collection(db, 'courseProgress'),
      where('userId', '==', userId),
      where('courseId', '==', courseId)
    )

    const snapshot = await getDocs(q)
    if (snapshot.empty) return null

    const data = snapshot.docs[0].data()
    return data as IUserCourseProgress
  } catch (err) {
    console.error('Error fetching course progress:', err)
    return null
  }
}

export {
  getCoursesQuery, getCourseQuery, getCourseByIdQuery, getUserCoursesByQuery, getUserCourseProgressQuery
  , getUserEnrolledCoursesServer, getUserEnrolledCoursesQuery
}
