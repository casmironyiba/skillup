import { storage } from '@/lib/firebase-services/firebaseConfig'
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage"
import { useState } from "react"

export function useGetUploadVideoUrlMutation() {
  const [progress, setProgress] = useState<number>(0)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const uploadVideo = async ({
    file,
    courseId,
    sectionId,
    chapterId,
  }: {
    file: File
    courseId: string
    sectionId: string
    chapterId: string
  }) => {
    setIsUploading(true)
    setError(null)
    setProgress(0)

    try {
      const path = `courses/${courseId}/sections/${sectionId}/chapters/${chapterId}/${file.name}`
      const storageRef = ref(storage, path)
      const uploadTask = uploadBytesResumable(storageRef, file)

      return new Promise<string>((resolve, reject) => {
        uploadTask.on(
          'state_changed',
          (snapshot) => {
            const percent = (snapshot.bytesTransferred / snapshot.totalBytes) * 100
            setProgress(Math.round(percent))
          },
          (err) => {
            setIsUploading(false)
            setError(err.message)
            reject(err)
          },
          async () => {
            const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref)
            setIsUploading(false)
            setVideoUrl(downloadUrl)
            resolve(downloadUrl)
          }
        )
      })
    } catch (err: any) {
      setIsUploading(false)
      setError(err.message)
      throw err
    }
  }

  return {
    uploadVideo,
    isUploading,
    progress,
    videoUrl,
    error,
  }
}


