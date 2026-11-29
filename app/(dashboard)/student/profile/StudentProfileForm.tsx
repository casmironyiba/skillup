'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { Edit3, Save, Target, GraduationCap, Heart, Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { ArrayField, FormField2 } from '@/components/ui/form'
import { ProfilePictureUpload } from '@/components/ProfilePictureUpload'

type StudentProfileData = {
  name: string
  email: string
  bio: string
  phone: string
  dateOfBirth: string
  education: string
  interests: string[]
  goals: string[]
  notes: string
}

type TextField = 'name' | 'bio' | 'phone' | 'dateOfBirth' | 'education' | 'notes'
type ListField = 'interests' | 'goals'
type EditMode = { profile: boolean; security: boolean }

interface Props {
  editMode: EditMode
  setEditMode: React.Dispatch<React.SetStateAction<EditMode>>
  showNotification: (message: string, type?: string) => void
}

const EMPTY: StudentProfileData = {
  name: '', email: '', bio: '', phone: '', dateOfBirth: '',
  education: '', interests: [], goals: [], notes: '',
}

// Keep only the fields this form owns, whatever else the API returns
const toForm = (p: any): StudentProfileData => ({
  name: p?.name ?? '',
  email: p?.email ?? '',
  bio: p?.bio ?? '',
  phone: p?.phone ?? '',
  dateOfBirth: p?.dateOfBirth ?? '',
  education: p?.education ?? '',
  interests: p?.interests ?? [],
  goals: p?.goals ?? [],
  notes: p?.notes ?? '',
})

export const StudentProfileForm = ({ editMode, setEditMode, showNotification }: Props) => {
  const { userData: authUser, updateUser } = useAuth()
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [saved, setSaved] = useState<StudentProfileData>(EMPTY) // last version stored in the DB
  const [formData, setFormData] = useState<StudentProfileData>(EMPTY)

  const loadProfile = useCallback(async () => {
    setFetching(true)
    try {
      const res = await fetch('/api/users/me/profile')
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.profile) throw new Error(data?.error ?? 'Failed to load profile')
      setSaved(toForm(data.profile))
      setFormData(toForm(data.profile))
    } catch (error: any) {
      console.error('Error loading profile:', error)
      showNotification(error?.message ?? 'Failed to load profile', 'error')
    } finally {
      setFetching(false)
    }
  }, [showNotification])

  useEffect(() => {
    loadProfile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleInputChange = (field: TextField, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleArrayAdd = (field: ListField, value: string) => {
    const v = value.trim()
    if (!v) return
    setFormData(prev =>
      prev[field].some(x => x.toLowerCase() === v.toLowerCase()) || prev[field].length >= 20
        ? prev
        : { ...prev, [field]: [...prev[field], v] }
    )
  }

  const handleArrayRemove = (field: ListField, index: number) => {
    setFormData(prev => ({ ...prev, [field]: prev[field].filter((_, i) => i !== index) }))
  }

  const handleCancel = () => {
    setFormData(saved)
    setEditMode(prev => ({ ...prev, profile: false }))
  }

  const handleSave = async () => {
    if (!formData.name.trim()) {
      showNotification('Name is required', 'error')
      return
    }

    setLoading(true)
    try {
      const { name, bio, phone, dateOfBirth, education, interests, goals, notes } = formData
      const res = await fetch('/api/users/me/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, bio, phone, dateOfBirth, education, interests, goals, notes }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error ?? 'Failed to update profile')

      setSaved(toForm(data.profile))
      setFormData(toForm(data.profile))
      if (data.user) updateUser(data.user) // keeps the name in the header etc. in sync
      setEditMode(prev => ({ ...prev, profile: false }))
      showNotification('Profile updated successfully')
    } catch (error: any) {
      console.error('Error updating profile:', error)
      showNotification(error?.message ?? 'Failed to update profile', 'error')
    } finally {
      setLoading(false)
    }
  }

  if (fetching) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-6 flex justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-green-600" />
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
            <GraduationCap size={24} className="text-green-600" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Student Profile</h2>
            <p className="text-gray-600">Manage your learning profile and preferences</p>
          </div>
        </div>

        <div className="flex gap-2">
          {editMode.profile && (
            <button
              type="button"
              onClick={handleCancel}
              disabled={loading}
              className="px-4 py-2 rounded-lg font-medium border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={() => (editMode.profile ? handleSave() : setEditMode(prev => ({ ...prev, profile: true })))}
            disabled={loading}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              editMode.profile ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-blue-600 text-white hover:bg-blue-700'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : editMode.profile ? (
              <Save size={16} />
            ) : (
              <Edit3 size={16} />
            )}
            {loading ? 'Saving...' : editMode.profile ? 'Save Changes' : 'Edit Profile'}
          </button>
        </div>
      </div>

      <div className="flex justify-center mb-8">
        <ProfilePictureUpload
          currentPhotoURL={authUser?.photoURL}
          onUploadSuccess={() => showNotification('Profile picture updated successfully')}
          onUploadError={(error) => showNotification(error, 'error')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-gray-900">Personal Information</h3>
          <div className="space-y-4">
            <FormField2
              label="Full Name"
              value={formData.name}
              onChange={(v: any) => handleInputChange('name', v)}
              editMode={editMode.profile}
              placeholder="Enter your full name"
            />
            <FormField2 label="Email" value={formData.email} onChange={() => {}} editMode={false} />
            <FormField2
              label="Bio"
              value={formData.bio}
              onChange={(v: any) => handleInputChange('bio', v)}
              editMode={editMode.profile}
              type="textarea"
              placeholder="Tell others about yourself and your learning journey..."
            />
            <FormField2
              label="Phone Number"
              value={formData.phone}
              onChange={(v: any) => handleInputChange('phone', v)}
              editMode={editMode.profile}
              type="tel"
              placeholder="+234 801 234 5678"
            />
            <FormField2
              label="Date of Birth"
              value={formData.dateOfBirth}
              onChange={(v: any) => handleInputChange('dateOfBirth', v)}
              editMode={editMode.profile}
              type="date"
            />
            <FormField2
              label="Education Level"
              value={formData.education}
              onChange={(v: any) => handleInputChange('education', v)}
              editMode={editMode.profile}
              placeholder="e.g., High School, Bachelor's Degree, Master's Degree"
            />
          </div>
        </div>

        <div className="space-y-6">
          <ArrayField
            label="Interests"
            items={formData.interests}
            onAdd={(v: any) => handleArrayAdd('interests', v)}
            onRemove={(i: number) => handleArrayRemove('interests', i)}
            editMode={editMode.profile}
            placeholder="Add interest (e.g., Programming, Design, Marketing)"
            colorClass="bg-purple-100 text-purple-800"
            showIcon={Heart}
          />
          <ArrayField
            label="Learning Goals"
            items={formData.goals}
            onAdd={(v: any) => handleArrayAdd('goals', v)}
            onRemove={(i: number) => handleArrayRemove('goals', i)}
            editMode={editMode.profile}
            placeholder="Add learning goal (e.g., Build a web app, Get certified)"
            colorClass="bg-indigo-100 text-indigo-800"
            showIcon={Target}
          />
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Additional Notes</h3>
            <FormField2
              label="Personal Notes"
              value={formData.notes}
              onChange={(v: any) => handleInputChange('notes', v)}
              editMode={editMode.profile}
              type="textarea"
              placeholder="Any additional information or notes..."
            />
          </div>
        </div>
      </div>
    </div>
  )
}

