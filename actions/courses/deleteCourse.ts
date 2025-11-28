import { db } from "@/lib/firebase-services/firebaseConfig";
import { deleteDoc, doc } from "firebase/firestore";
import { revalidatePath } from "next/cache";

export default async function deleteCourse(courseId: string) {
  const courseRef = doc(db, "courses", courseId);
  await deleteDoc(courseRef);

  revalidatePath("/instructor/courses");
}
