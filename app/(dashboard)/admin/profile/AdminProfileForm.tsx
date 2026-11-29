'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { Edit3, Save, Shield, Lock, Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { FormField2 } from '@/components/ui/form'
import { ProfilePictureUpload } from '@/components/ProfilePictureUpload'

type AdminProfileData = {
  name: string
  email: string
  phone: string
  department: string
  jobTitle: string
  notes: string
  adminLevel: string // read-only
  permissions: string[] // read-only
}

type EditableField = 'name' | 'phone' | 'department' | 'jobTitle' | 'notes'
type EditMode = { profile: boolean; security: boolean }

interface Props {
  editMode: EditMode
  setEditMode: React.Dispatch<React.SetStateAction<EditMode>>
  showNotification: (message: string, type?: string) => void
}

const EMPTY: AdminProfileData = {
  name: '', email: '', phone: '', department: '', jobTitle: '',
  notes: '', adminLevel: '', permissions: [],
}

const LEVEL_LABEL: Record<string, string> = {
  support: 'Support',
  content: 'Content Manager',
  moderator: 'Moderator',
  finance: 'Finance',
  super: 'Super Admin',
}

export const AdminProfileForm = ({ editMode, setEditMode, showNotification }: Props) => {
  const { userData: authUser, updateUser } = useAuth()
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [saved, setSaved] = useState<AdminProfileData>(EMPTY) // last version stored in the DB
  const [formData, setFormData] = useState<AdminProfileData>(EMPTY)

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

  const handleInputChange = (field: EditableField, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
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
      // Only the self-editable fields are sent; level and permissions are not changeable here
      const { name, phone, department, jobTitle, notes } = formData
      const res = await fetch('/api/users/me/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, department, jobTitle, notes }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error ?? 'Failed to update profile')

      setSaved({ ...EMPTY, ...data.profile })
      setFormData({ ...EMPTY, ...data.profile })
      if (data.user) updateUser(data.user)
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
        <Loader2 className="w-8 h-8 animate-spin text-red-600" />
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
            <Shield size={24} className="text-red-600" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Admin Profile</h2>
            <p className="text-gray-600">Manage your administrative information</p>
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
          <h3 className="text-lg font-semibold text-gray-900">Basic Information</h3>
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
              label="Department"
              value={formData.department}
              onChange={(v: any) => handleInputChange('department', v)}
              editMode={editMode.profile}
              placeholder="e.g., Engineering, Customer Support, Content"
            />
            <FormField2
              label="Job Title"
              value={formData.jobTitle}
              onChange={(v: any) => handleInputChange('jobTitle', v)}
              editMode={editMode.profile}
              placeholder="e.g., System Administrator, Content Manager"
            />
            <FormField2
              label="Phone Number"
              value={formData.phone}
              onChange={(v: any) => handleInputChange('phone', v)}
              editMode={editMode.profile}
              type="tel"
              placeholder="+234 801 234 5678"
            />
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Access</h3>
            <div className="space-y-4">
              <div>
                <p className="block text-sm font-medium text-gray-700 mb-2">Admin Level</p>
                <p className="text-gray-900">
                  {LEVEL_LABEL[formData.adminLevel] ?? (formData.adminLevel || 'Not set')}
                </p>
              </div>

              <div>
                <p className="block text-sm font-medium text-gray-700 mb-2">Permissions</p>
                {formData.permissions.length === 0 ? (
                  <p className="text-sm text-gray-500">No specific permissions assigned</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {formData.permissions.map(p => (
                      <span
                        key={p}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                      >
                        <Lock size={12} />
                        {p}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <p className="text-xs text-gray-500">
                Your level and permissions can only be changed by a super admin.
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Internal Notes</h3>
            <FormField2
              label="Admin Notes"
              value={formData.notes}
              onChange={(v: any) => handleInputChange('notes', v)}
              editMode={editMode.profile}
              type="textarea"
              placeholder="Internal administrative notes..."
            />
          </div>
        </div>
      </div>
    </div>
  )
}
