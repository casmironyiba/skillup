import { ICourse, IEnrollment } from "@/types/user";
import { doc, getDoc } from "firebase/firestore";
import { db } from "./firebaseConfig";

export function createEnrollmentData(
  userId: string,
  courseId: string,
  studentName: string,
  studentEmail: string
): IEnrollment {
  return {
    userId,
    courseId,
    studentName: studentName || 'Unknown Student',
    studentEmail: studentEmail || '',
    enrolledAt: new Date().toISOString(),
    progress: 0,
    completedLessons: 0,
    lastAccessedAt: new Date().toISOString(),
    status: 'active'
  };
}
// Function to check if student is already enrolled
export async function isStudentEnrolled(courseId: string, userId: string): Promise<boolean> {
  try {
    const courseRef = doc(db, 'courses', courseId);
    const courseSnap = await getDoc(courseRef);

    if (courseSnap.exists()) {
      const courseData = courseSnap.data() as ICourse;
      const enrolledStudents = courseData.enrolledStudents || [];
      return enrolledStudents.some(student => student.userId === userId);
    }

    return false;
  } catch (error) {
    console.error('Error checking enrollment status:', error);
    return false;
  }
}

// Function to get enrolled students for a course
export async function getEnrolledStudents(courseId: string): Promise<IEnrollment[]> {
  try {
    const courseRef = doc(db, 'courses', courseId);
    const courseSnap = await getDoc(courseRef);

    if (courseSnap.exists()) {
      const courseData = courseSnap.data() as ICourse;
      return courseData.enrolledStudents || [];
    }

    return [];
  } catch (error) {
    console.error('Error fetching enrolled students:', error);
    throw error;
  }
}
