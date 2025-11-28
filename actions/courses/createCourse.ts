import { db } from "@/lib/firebase-services/firebaseConfig"
import { addDoc, collection } from "firebase/firestore"

type CourseData = {
  instructorId: string
  instructorName: string
}

export default async function createCourse(data: CourseData) {
  const docRef = await addDoc(collection(db, 'courses'), {
    ...data,
    createdAt: new Date(),
  })

  return { id: docRef.id }
}
