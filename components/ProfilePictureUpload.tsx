'use client'
import React, { useState, useRef } from 'react'
import { Camera, Upload, X, Loader2 } from 'lucide-react'
import Image from 'next/image'
import { useAuth } from '@/context/AuthContext'

interface ProfilePictureUploadProps {
  currentPhotoURL?: string
  onUploadSuccess?: (url: string) => void
  onUploadError?: (error: string) => void
}

const MAX_BYTES = 4 * 1024 * 1024
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export const ProfilePictureUpload: React.FC<ProfilePictureUploadProps> = ({
  currentPhotoURL,
  onUploadSuccess,
  onUploadError,
}) => {
  const { userData: authUser, updateUser } = useAuth()
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [showModal, setShowModal] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const photoURL = previewUrl || currentPhotoURL || authUser?.photoURL

  const reset = () => {
    setShowModal(false)
    setPreviewUrl(null)
    setFile(null)
    setUploading(false)
    setUploadProgress(0)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const fail = (message: string) => {
    onUploadError?.(message)
    reset()
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (!selected) return

    if (!ALLOWED.includes(selected.type)) {
      onUploadError?.('Please select a JPG, PNG, WebP or GIF image')
      e.target.value = ''
      return
    }
    if (selected.size > MAX_BYTES) {
      onUploadError?.('Image size should be less than 4MB')
      e.target.value = ''
      return
    }

    setFile(selected)
    const reader = new FileReader()
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string)
      setShowModal(true)
    }
    reader.readAsDataURL(selected)
  }

  const handleUpload = () => {
    if (!file) return
    setUploading(true)
    setUploadProgress(0)

    const body = new FormData()
    body.append('file', file)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/users/me/photo') // session cookie is sent automatically
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      let data: any = null
      try { data = JSON.parse(xhr.responseText) } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && data?.user) {
        updateUser(data.user)
        onUploadSuccess?.(data.user.photoURL)
        reset()
      } else {
        fail(data?.error ?? 'Failed to upload image. Please try again.')
      }
    }
    xhr.onerror = () => fail('Network error. Please try again.')
    xhr.send(body)
  }

  return (
    <>
      <div className="relative group">
        <div className="relative w-32 h-32 rounded-full overflow-hidden border-4 border-white shadow-lg">
          {photoURL ? (
            <Image src={photoURL} alt="Profile" fill className="object-cover" priority />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
              <span className="text-white text-4xl font-bold">
                {authUser?.name?.charAt(0).toUpperCase() || 'U'}
              </span>
            </div>
          )}

          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-white flex flex-col items-center gap-1"
              disabled={uploading}
            >
              <Camera size={24} />
              <span className="text-xs font-medium">Change Photo</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="absolute bottom-0 right-0 w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Upload profile picture"
        >
          <Camera size={18} />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFileSelect}
          className="hidden"
          disabled={uploading}
        />
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Upload Profile Picture</h3>
              <button
                type="button"
                onClick={reset}
                disabled={uploading}
                className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6">
              <div className="relative w-64 h-64 mx-auto rounded-lg overflow-hidden bg-gray-100">
                {previewUrl && <Image src={previewUrl} alt="Preview" fill className="object-cover" />}
              </div>

              {uploading && (
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">Uploading...</span>
                    <span className="text-sm font-medium text-blue-600">{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-blue-600 h-full transition-all duration-300 ease-out"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={reset}
                  disabled={uploading}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={uploading}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {uploading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload size={16} />
                      Upload
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
