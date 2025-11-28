import { db } from "@/lib/firebase-services/firebaseConfig";
import { IEnrollment } from "@/types/user";
import { addDoc, arrayUnion, collection, doc, getDocs, increment, query, updateDoc, where } from "firebase/firestore";


export default async function enrollStudentInCourse(courseId: string, studentData: IEnrollment) {
  try {
    // Validate required fields
    if (!courseId) {
      throw new Error('Course ID is required');
    }
    if (!studentData?.userId) {
      throw new Error('Student user ID is required');
    }
    if (!studentData?.studentName) {
      throw new Error('Student name is required');
    }
    if (!studentData?.studentEmail) {
      throw new Error('Student email is required');
    }

    // Clean the data to ensure no undefined values
    // For course document, we can omit courseId since it's redundant
    const { courseId: _, ...enrolledStudentData } = {
      ...studentData,
      enrolledAt: new Date().toISOString(),
      progress: 0,
      completedLessons: 0,
      lastAccessedAt: new Date().toISOString(),
      status: 'active' as const
    };

    const courseRef = doc(db, 'courses', courseId);
    
    // Add to course's enrolledStudents array and increment enrollment count
    await updateDoc(courseRef, {
      enrolledStudents: arrayUnion(enrolledStudentData),
      enrollmentCount: increment(1) // This will increment the count by 1
    });
    
    // Also create enrollment record in separate collection
    const enrollmentsRef = collection(db, 'enrolledCourses'); // Changed collection name to 'enrollments'
    await addDoc(enrollmentsRef, {
      courseId: courseId,
      userId: studentData.userId,
      studentName: studentData.studentName,
      studentEmail: studentData.studentEmail,
      enrolledAt: new Date(), // Use Firestore Timestamp for queries
      progress: 0,
      completedLessons: 0,
      lastAccessedAt: new Date(),
      status: 'active'
    });

    console.log(`Student ${studentData.studentName} enrolled in course ${courseId}`);
    return { 
      success: true, 
      message: 'Student enrolled successfully',
      enrollmentData: enrolledStudentData 
    };
    
  } catch (error) {
    console.error('Error enrolling student:', error);
    throw error;
  }
}

export async function migrateExistingEnrollments() {
  const enrollmentsSnap = await getDocs(collection(db, 'enrolledCourses'));
  
  for (const enrollDoc of enrollmentsSnap.docs) {
    const enrollment = enrollDoc.data();
    
    // Check if courseProgress already exists
    const progressQuery = query(
      collection(db, 'courseProgress'),
      where('userId', '==', enrollment.userId),
      where('courseId', '==', enrollment.courseId)
    );
    const progressSnap = await getDocs(progressQuery);
    
    if (progressSnap.empty) {
      // Create missing courseProgress document
      await addDoc(collection(db, 'courseProgress'), {
        userId: enrollment.userId,
        courseId: enrollment.courseId,
        currentSection: null,
        completedSections: [],
        totalProgress: 0,
        lastWatchedAt: new Date(),
        currentVideoTime: 0,
        currentVideoUrl: '',
        sectionProgress: {}
      });
      console.log(`Created courseProgress for user ${enrollment.userId} in course ${enrollment.courseId}`);
    }
  }
}
