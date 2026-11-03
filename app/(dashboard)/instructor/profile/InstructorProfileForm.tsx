'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { Edit3, Save, Target, GraduationCap, Heart, Award, Languages, Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { ArrayField, FormField2 } from '@/components/ui/form'
import { ProfilePictureUpload } from '@/components/ProfilePictureUpload'

type ListField = 'interests' | 'goals' | 'specializations' | 'certifications' | 'languages'

type ProfileData = {
  name: string
  email: string
  bio: string
  phone: string
  notes: string
  // student
  dateOfBirth: string
  education: string
  interests: string[]
  goals: string[]
  // instructor
  specializations: string[]
  experience: string
  certifications: string[]
  languages: string[]
  timeZone: string
  personalWebsite: string
  linkedinProfile: string
}

type TextField = Exclude<keyof ProfileData, ListField>
type EditMode = { profile: boolean; security: boolean }

interface Props {
  editMode: EditMode
  setEditMode: React.Dispatch<React.SetStateAction<EditMode>>
  showNotification: (message: string, type?: string) => void
}

const EMPTY: ProfileData = {
  name: '', email: '', bio: '', phone: '', notes: '',
  dateOfBirth: '', education: '', interests: [], goals: [],
  specializations: [], experience: '', certifications: [], languages: [],
  timeZone: '', personalWebsite: '', linkedinProfile: '',
}

export const InstructorProfileForm = ({ editMode, setEditMode, showNotification }: Props) => {
  const { userData: authUser, userType, updateUser } = useAuth()
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [saved, setSaved] = useState<ProfileData>(EMPTY) // last version stored in the DB
  const [formData, setFormData] = useState<ProfileData>(EMPTY)

  const isStudent = userType === 'student'
  const isInstructor = userType === 'instructor'

  const loadProfile = useCallback(async () => {
    setFetching(true)
    try {
      const res = await fetch('/api/users/me/profile')
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.profile) throw new Error(data?.error ?? 'Failed to load profile')
      setSaved({ ...EMPTY, ...data.profile })
      setFormData({ ...EMPTY, ...data.profile })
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
      const { email, ...payload } = formData // email is not editable here
      const res = await fetch('/api/users/me/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error ?? 'Failed to update profile')

      setSaved({ ...EMPTY, ...data.profile })
      setFormData({ ...EMPTY, ...data.profile })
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
            <h2 className="text-2xl font-semibold text-gray-900">
              {isInstructor ? 'Instructor Profile' : 'My Profile'}
            </h2>
            <p className="text-gray-600">Manage your profile and preferences</p>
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
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${editMode.profile ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-blue-600 text-white hover:bg-blue-700'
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
            <FormField2 label="Email" value={formData.email} onChange={() => { }} editMode={false} />
            <FormField2
              label="Bio"
              value={formData.bio}
              onChange={(v: any) => handleInputChange('bio', v)}
              editMode={editMode.profile}
              type="textarea"
              placeholder="Tell others about yourself..."
            />
            <FormField2
              label="Phone Number"
              value={formData.phone}
              onChange={(v: any) => handleInputChange('phone', v)}
              editMode={editMode.profile}
              type="tel"
              placeholder="+234 801 234 5678"
            />

            {isStudent && (
              <>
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
                  placeholder="e.g., Bachelor's Degree"
                />
              </>
            )}

            {isInstructor && (
              <>
                <FormField2
                  label="Experience"
                  value={formData.experience}
                  onChange={(v: any) => handleInputChange('experience', v)}
                  editMode={editMode.profile}
                  type="textarea"
                  placeholder="Summarize your teaching and industry experience..."
                />
                <FormField2
                  label="Time Zone"
                  value={formData.timeZone}
                  onChange={(v: any) => handleInputChange('timeZone', v)}
                  editMode={editMode.profile}
                  placeholder="e.g., Africa/Lagos"
                />
                <FormField2
                  label="Personal Website"
                  value={formData.personalWebsite}
                  onChange={(v: any) => handleInputChange('personalWebsite', v)}
                  editMode={editMode.profile}
                  placeholder="https://..."
                />
                <FormField2
                  label="LinkedIn Profile"
                  value={formData.linkedinProfile}
                  onChange={(v: any) => handleInputChange('linkedinProfile', v)}
                  editMode={editMode.profile}
                  placeholder="https://linkedin.com/in/..."
                />
              </>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {isStudent && (
            <>
              <ArrayField
                label="Interests"
                items={formData.interests}
                onAdd={(v: any) => handleArrayAdd('interests', v)}
                onRemove={(i: number) => handleArrayRemove('interests', i)}
                editMode={editMode.profile}
                placeholder="Add interest (e.g., Programming, Design)"
                colorClass="bg-purple-100 text-purple-800"
                showIcon={Heart}
              />
              <ArrayField
                label="Goals"
                items={formData.goals}
                onAdd={(v: any) => handleArrayAdd('goals', v)}
                onRemove={(i: number) => handleArrayRemove('goals', i)}
                editMode={editMode.profile}
                placeholder="Add goal (e.g., Get certified)"
                colorClass="bg-indigo-100 text-indigo-800"
                showIcon={Target}
              />
            </>
          )}

          {isInstructor && (
            <>
              <ArrayField
                label="Specializations"
                items={formData.specializations}
                onAdd={(v: any) => handleArrayAdd('specializations', v)}
                onRemove={(i: number) => handleArrayRemove('specializations', i)}
                editMode={editMode.profile}
                placeholder="Add specialization (e.g., React, Data Science)"
                colorClass="bg-purple-100 text-purple-800"
                showIcon={Target}
              />
              <ArrayField
                label="Certifications"
                items={formData.certifications}
                onAdd={(v: any) => handleArrayAdd('certifications', v)}
                onRemove={(i: number) => handleArrayRemove('certifications', i)}
                editMode={editMode.profile}
                placeholder="Add certification"
                colorClass="bg-indigo-100 text-indigo-800"
                showIcon={Award}
              />
              <ArrayField
                label="Languages"
                items={formData.languages}
                onAdd={(v: any) => handleArrayAdd('languages', v)}
                onRemove={(i: number) => handleArrayRemove('languages', i)}
                editMode={editMode.profile}
                placeholder="Add language (e.g., English, Yoruba)"
                colorClass="bg-green-100 text-green-800"
                showIcon={Languages}
              />
            </>
          )}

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

