
'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
const MAX_MB = 5

async function uploadPhoto(file: File): Promise<string> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) throw new Error('Cloudinary env vars are not set')
  const body = new FormData()
  body.append('file', file)
  body.append('upload_preset', UPLOAD_PRESET)
  body.append('folder', 'profilePhotos')
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body,
  })
  if (!res.ok) throw new Error('Photo upload failed')
  const data = await res.json()
  return data.secure_url as string
}

export default function DashboardPage() {
  const { user, name, photoURL, loading, updateUser } = useAuth()
  const [displayName, setDisplayName] = useState('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)

  // Fill the form once the user is loaded
  useEffect(() => {
    setDisplayName(name || '')
  }, [name])

  // Preview the chosen image and free the object URL afterwards
  useEffect(() => {
    if (!photoFile) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(photoFile)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photoFile])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Please choose an image file.' })
      return
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setMessage({ type: 'error', text: `Image must be under ${MAX_MB}MB.` })
      return
    }
    setMessage(null)
    setPhotoFile(file)
  }

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    const trimmed = displayName.trim()
    if (!trimmed) {
      setMessage({ type: 'error', text: 'Display name cannot be empty.' })
      return
    }

    setSaving(true)
    setMessage(null)
    try {
      const newPhotoURL = photoFile ? await uploadPhoto(photoFile) : undefined

      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed, ...(newPhotoURL && { photoURL: newPhotoURL }) }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.error || 'Failed to update profile')
      }
      const { user: updated } = await res.json()
      updateUser(updated) // refresh context so the rest of the app updates immediately
      setPhotoFile(null)
      setMessage({ type: 'ok', text: 'Profile updated successfully.' })
    } catch (error) {
      console.error('Error updating profile:', error)
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to update profile.',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading || !user) return <p>Loading...</p>

  const avatar = preview || photoURL

  return (
    <div>
      <h1>Welcome, {name || user.email}</h1>

      <form onSubmit={handleProfileUpdate}>
        <h2>Update Profile</h2>

        {avatar && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar} alt="Profile" width={96} height={96} style={{ borderRadius: '50%', objectFit: 'cover' }} />
        )}

        <label>
          Display Name:
          <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </label>
        <br />
        <label>
          Upload Profile Photo:
          <input type="file" accept="image/*" onChange={handleFileChange} />
        </label>
        <br />
        <button type="submit" disabled={saving}>
          {saving ? 'Updating...' : 'Update Profile'}
        </button>

        {message && (
          <p role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</p>
        )}
      </form>
    </div>
  )
}
