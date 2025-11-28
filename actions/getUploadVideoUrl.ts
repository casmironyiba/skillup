'use server';

import { getStorage, ref, getDownloadURL, uploadBytesResumable } from 'firebase/storage';
import { storage } from '@/lib/helpers/firebaseConfig';
import { v4 as uuidv4 } from 'uuid';

interface UploadRequest {
  courseId: string;
  sectionId: string;
  chapterId: string;
  fileName: string;
  fileType: string;
}

export default async function getUploadVideoUrl({
  courseId,
  sectionId,
  chapterId,
  fileName,
  fileType,
}: UploadRequest): Promise<{ videoPath: string; videoUrl: string }> {
  try {
    const uniqueFileName = `${uuidv4()}-${fileName}`;
    const videoPath = `courses/${courseId}/sections/${sectionId}/chapters/${chapterId}/${uniqueFileName}`;
    const fileRef = ref(storage, videoPath);

    const downloadUrl = await getDownloadURL(fileRef); // You may delay this until after actual upload

    return {
      videoPath,
      videoUrl: downloadUrl,
    };
  } catch (error: any) {
    console.error("Error generating upload path:", error);
    throw new Error('Failed to generate upload path.');
  }
}
