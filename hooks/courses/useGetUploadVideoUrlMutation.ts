import { useCallback, useEffect, useRef, useState } from 'react'
import { uploadToCloudinary } from '@/lib/uploadToCloudinary'

interface UploadVideoArgs {
  file: File
  courseId: string
  sectionId: string
  chapterId: string
}

export function useGetUploadVideoUrlMutation() {
  const [progress, setProgress] = useState<number>(0)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  // The running upload, so it can be cancelled
  const controllerRef = useRef<AbortController | null>(null)

  // Stop a running upload when the component using this hook goes away
  useEffect(() => {
    return () => controllerRef.current?.abort()
  }, [])

  const uploadVideo = useCallback(async ({ file, courseId, sectionId, chapterId }: UploadVideoArgs) => {
    if (!file.type.startsWith('video/')) {
      const message = 'Please choose a video file.'
      setError(message)
      throw new Error(message)
    }

    // Only one upload at a time: a new one replaces the old one
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    setIsUploading(true)
    setError(null)
    setProgress(0)
    setVideoUrl(null)

    try {
      const url = await uploadToCloudinary(
        file,
        `courses/${courseId}/sections/${sectionId}/chapters/${chapterId}`,
        (loaded) => setProgress(Math.min(100, Math.round((loaded / file.size) * 100))),
        controller.signal
      )

      setProgress(100)
      setVideoUrl(url)
      return url
    } catch (err: any) {
      // A cancelled upload is not an error to show: just reset
      if (err?.name === 'AbortError') {
        if (controllerRef.current === controller) setProgress(0)
      } else {
        setError(err?.message ?? 'Upload failed. Please try again.')
      }
      throw err
    } finally {
      // Only the latest upload may switch the flag off
      if (controllerRef.current === controller) {
        controllerRef.current = null
        setIsUploading(false)
      }
    }
  }, [])

  const cancelUpload = useCallback(() => {
    controllerRef.current?.abort()
  }, [])

  const reset = useCallback(() => {
    controllerRef.current?.abort()
    setProgress(0)
    setVideoUrl(null)
    setError(null)
    setIsUploading(false)
  }, [])

  return {
    uploadVideo,
    cancelUpload,
    reset,
    isUploading,
    progress,
    videoUrl,
    error,
  }
}


