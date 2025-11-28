import { collection, getDocs, query, where,getDoc,doc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebaseConfig";
import { adminDB } from './firebaseAdminConfig';
import { ICourse,IUserCourse } from "@/types/user";

// Client-side functions
async function getCourseById(courseId: string): Promise<ICourse | null> {
  try {
    const courseDoc = await getDoc(doc(db, 'courses', courseId));
    if (courseDoc.exists()) {
      return { id: courseDoc.id, ...courseDoc.data() } as ICourse;
    }
    return null;
  } catch (error) {
    console.error('Error fetching course:', error);
    return null;
  }
}
export async function getUserCoursesClient(userId: string): Promise<IUserCourse[]> {
  try {
    const q = query(collection(db, "userCourses"), where("userId", "==", userId));
    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      courseId: doc.id,
      ...doc.data(),
    })) as IUserCourse[];
  } catch (error) {
    console.error("Error fetching user courses (client):", error);
    return [];
  }
}

async function getUserCourses(userId: string): Promise<IUserCourse[]> {
  try {
    const q = query(
      collection(db, 'userCourses'), 
      where('userId', '==', userId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ 
      courseId: doc.id, 
      ...doc.data() 
    })) as IUserCourse[];
  } catch (error) {
    console.error('Error fetching user courses:', error);
    return [];
  }
}

async function hasUserPurchasedCourse(userId: string, courseId: string): Promise<boolean> {
  try {
    const q = query(
      collection(db, 'userCourses'),
      where('userId', '==', userId),
      where('courseId', '==', courseId),
      where('status', '==', 'active')
    );
    const snapshot = await getDocs(q);
    return !snapshot.empty;
  } catch (error) {
    console.error('Error checking course purchase:', error);
    return false;
  }
}

// Server-side functions (for server actions)
async function getCourseByIdServer(courseId: string): Promise<ICourse | null> {
  try {
    const courseDoc = await adminDB.collection('courses').doc(courseId).get();
    if (courseDoc.exists) {
      return { id: courseDoc.id, ...courseDoc.data() } as ICourse;
    }
    return null;
  } catch (error) {
    console.error('Error fetching course server-side:', error);
    return null;
  }
}

async function grantCourseAccess(userId: string, courseId: string, paymentData: {
  paymentId: string;
  amount: number;
}): Promise<void> {
  try {
    await adminDB.collection('userCourses').add({
      userId,
      courseId,
      purchasedAt: serverTimestamp(),
      paymentId: paymentData.paymentId,
      amount: paymentData.amount,
      status: 'active',
    });
  } catch (error) {
    console.error('Error granting course access:', error);
    throw error;
  }
}


export {grantCourseAccess,getUserCourses,hasUserPurchasedCourse,getCourseById,getCourseByIdServer}
