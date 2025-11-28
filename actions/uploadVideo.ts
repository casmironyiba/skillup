import { getStorage, ref, getDownloadURL, uploadBytes } from 'firebase/storage';
import { storage } from '@/lib/helpers/firebaseConfig';
import { v4 as uuidv4 } from 'uuid';

interface UploadVideoParams {
  base64Video: string;
  fileName: string;
  courseId: string;
  sectionId: string;
  chapterId: string;
}

export async function uploadVideoAction({
  base64Video,
  fileName,
  courseId,
  sectionId,
  chapterId,
}: UploadVideoParams) {
  const storageRef = ref(
    storage,
    `courses/${courseId}/sections/${sectionId}/chapters/${chapterId}/${uuidv4()}-${fileName}`
  );

  const videoBuffer = Buffer.from(
    base64Video.replace(/^data:.*;base64,/, ''),
    'base64'
  );

  const snapshot = await uploadBytes(storageRef, videoBuffer, {
    contentType: 'video/mp4', // you can make this dynamic if needed
  });

  const downloadURL = await getDownloadURL(snapshot.ref);
  return { videoUrl: downloadURL };
}

