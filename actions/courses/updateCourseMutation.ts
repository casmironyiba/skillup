import { db } from "@/lib/firebase-services/firebaseConfig";
import { IChapterProgress } from "@/types/user";
import { doc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";

async function updateCourseMutation(courseId: string, formData: FormData) {
  try {
    const title = formData.get('title')?.toString()
    const description = formData.get('description')?.toString()
    const category = formData.get('category')?.toString()
    const priceRaw = formData.get('price')?.toString()
    const status = formData.get('status')?.toString()
    const sectionsRaw = formData.get('sections')?.toString()

    if (!title || !category || !priceRaw || !status || !sectionsRaw) {
      throw new Error('Missing required fields')
    }

    const price = parseFloat(priceRaw)
    if (isNaN(price)) throw new Error('Invalid price format')

    let sections
    try {
      sections = JSON.parse(sectionsRaw)
    } catch (error) {
      throw new Error('Invalid sections format')
    }

    const courseRef = doc(db, 'courses', courseId)

    await updateDoc(courseRef, {
      title,
      description,
      category,
      price: price * 100, // Store in Kobo or cents
      status,
      sections,
      lastUpdatedAt: serverTimestamp(),
      lastUpdatedBy: 'instructor',
    })

    return { success: true }
  } catch (error) {
    console.error('updateCourse failed:', error)
    throw new Error(error instanceof Error ? error.message : 'Internal Server Error')
  }
}


async function updateUserCourseProgressMutation({
  userId,
  courseId,
  progressData,
}: {
  userId: string;
  courseId: string;
  progressData: { chapters: IChapterProgress[] };
}) {
  try {
    const docRef = doc(db, "userCourseProgress", `${userId}_${courseId}`);

    await setDoc(docRef, {
      userId,
      courseId,
      chapters: progressData.chapters,
      updatedAt: new Date().toISOString(), // optional
    }, { merge: true });

    return { success: true };
  } catch (err) {
    console.error("Error updating user course progress:", err);
    throw new Error("Failed to update user course progress");
  }
}

export { updateCourseMutation, updateUserCourseProgressMutation }
