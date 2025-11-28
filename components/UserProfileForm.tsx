'use client'
import { FC, useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { updateProfile, User } from 'firebase/auth'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage'
import { db, storage } from "@/lib/firebase-services/firebaseConfig";
import { Camera, User as UserIcon, AlertCircle, Check } from 'lucide-react'
import ProfilePictureUploader from './ProfilePictureUploader'
import  IUser  from '@/types/user'

function Spinner() {
  return (
    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
  )
}

function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000)
    return () => clearTimeout(timer)
  }, [onClose])

  return (
    <div className={`fixed top-4 right-4 p-4 rounded-md shadow-lg z-50 flex items-center gap-2 ${type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
      }`}>
      {type === 'success' ? <Check size={16} /> : <AlertCircle size={16} />}
      {message}
    </div>
  )
}

interface Props {
  editMode: {
    profile: boolean;
    address: boolean;
    security: boolean;
  };
  setEditMode: React.Dispatch<React.SetStateAction<{
    profile: boolean;
    address: boolean;
    security: boolean;
  }>>;
  showNotification: (message: string, type?: string) => void;
}

// Main Profile Form Component
const UserProfileForm: FC<Props> = ({
  editMode = { profile: false, address: false, security: false },
  setEditMode,
  showNotification,
}) => {
  // Get auth data from context
  const {
    firebaseUser,
    // userData,
    country,
    cityState,
    username,
    name,
    photoURL: contextPhotoURL,
    setPhotoURL: setContextPhotoURL
  } = useAuth()

  // Form state
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  // Form fields
  const [formData, setFormData] = useState({
    name: name || '',
    username: username || '',
    phone: '',
    email: firebaseUser?.email || '',
    bio: ''
  })

  // Image upload state
  const [photoURL, setPhotoURL] = useState(contextPhotoURL || "")
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)

  // UI state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  const [hasChanges, setHasChanges] = useState(false)
  const [initialData, setInitialData] = useState<IUser | null>(null)

  // Handle form input changes to prevent keystroke stopping
  const handleFormChange = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Validation
  const validatePhone = (phone: string): boolean => {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/
    return !phone || phoneRegex.test(phone.replace(/\s+/g, ''))
  }

  const validateForm = (): boolean => {
    if (!formData.name.trim()) {
      setToast({ message: 'Name is required', type: 'error' })
      return false
    }
    if (!validatePhone(formData.phone)) {
      setToast({ message: 'Please enter a valid phone number', type: 'error' })
      return false
    }
    return true
  }

  // Check if form has changes
  useEffect(() => {
    if (!initialData) return

    const hasFormChanges =
      formData.name !== (initialData?.name || name || '') ||
      formData.username !== (initialData?.username || username || '') ||
      formData.phone !== (initialData.publicMetadata?.phone || '') ||
      formData.bio !== (initialData.unsafeMetadata?.bio || '')

    setHasChanges(hasFormChanges)
  }, [formData, initialData, name, username])

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !firebaseUser?.uid) return

    // Validate file type and size
    const validTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      setToast({ message: 'Please upload a valid image file (JPEG, PNG, or WebP)', type: 'error' })
      return
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      setToast({ message: 'Image size must be less than 5MB', type: 'error' })
      return
    }

    const fileRef = ref(storage, `profilePictures/${firebaseUser.uid}`)
    const uploadTask = uploadBytesResumable(fileRef, file)

    setUploading(true)
    setUploadProgress(0)

    uploadTask.on(
      "state_changed",
      (snapshot) => {
        const percent = Math.round(
          (snapshot.bytesTransferred / snapshot.totalBytes) * 100
        )
        setUploadProgress(percent)
      },
      (error) => {
        console.error("Upload error:", error)
        setToast({ message: 'Failed to upload image. Please try again.', type: 'error' })
        setUploading(false)
        setUploadProgress(null)
      },
      async () => {
        try {
          const url = await getDownloadURL(uploadTask.snapshot.ref)

          // Update Firebase Auth profile
          if (firebaseUser) {
            await updateProfile(firebaseUser, { photoURL: url })
            await firebaseUser.reload()
          }

          // Update Firestore document
          const userDocRef = doc(db, "users", firebaseUser.uid)
          await updateDoc(userDocRef, { photoURL: url })

          // Update local state and context
          setPhotoURL(url)
          if (setContextPhotoURL) {
            setContextPhotoURL(url)
          }

          setToast({ message: 'Profile picture updated successfully!', type: 'success' })
        } catch (error) {
          console.error("Error updating profile picture:", error)
          setToast({ message: 'Failed to update profile picture', type: 'error' })
        } finally {
          setUploading(false)
          setUploadProgress(null)
        }
      }
    )
  }

  const handleCancel = () => {
    if (!initialData) return

    setFormData({
      name: initialData?.name || name || '',
      username: initialData?.username || username || '',
      phone: initialData.publicMetadata?.phone || '',
      email: firebaseUser?.email || '',
      bio: initialData.unsafeMetadata?.bio || ''
    })

    if (editMode && setEditMode) {
      setEditMode({ ...editMode, profile: false });
    }
    setHasChanges(false)
  }

  const handleSave = async () => {
    if (!validateForm() || !firebaseUser?.uid) return

    setSaving(true)
    try {
      // Update Firebase Auth display name
      if (firebaseUser && formData.name !== firebaseUser.displayName) {
        await updateProfile(firebaseUser, { displayName: formData.name })
        await firebaseUser.reload()
      }

      // Update Firestore document
      const userRef = doc(db, 'users', firebaseUser.uid)
      const userSnap = await getDoc(userRef)
      const existingData = userSnap.exists() ? userSnap.data() as IUser : {
        publicMetadata: {},
        unsafeMetadata: {}
      }

      await updateDoc(userRef, {
        name: formData.name,
        username: formData.username,
        publicMetadata: {
          ...existingData.publicMetadata,
          phone: formData.phone,
        },
        unsafeMetadata: {
          ...existingData.unsafeMetadata,
          bio: formData.bio
        }
      })

      // Refresh initial data
      await fetchUserData()

      setToast({ message: 'Profile updated successfully!', type: 'success' })
      showNotification('Profile updated successfully!', 'success')

      if (setEditMode) {
        setEditMode(prev => ({ ...prev, profile: false }))
      }
      setHasChanges(false)
    } catch (error) {
      console.error('Update failed:', error)
      setToast({ message: 'Failed to update profile. Please try again.', type: 'error' })
      showNotification('Failed to update profile. Please try again.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const fetchUserData = async () => {
    if (!firebaseUser?.uid) return

    try {
      const docSnap = await getDoc(doc(db, 'users', firebaseUser.uid))
      if (docSnap.exists()) {
        const data = docSnap.data() as IUser
        setFormData({
          name: data?.name || name || '',
          username: data?.username || username || '',
          phone: data.publicMetadata?.phone || '',
          email: firebaseUser?.email || '',
          bio: data.unsafeMetadata?.bio || ''
        })
        setInitialData(data)
      }
    } catch (error) {
      console.error('Failed to fetch user data:', error)
      setToast({ message: 'Failed to load profile data', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

   const handleEdit = () => {
    console.log('Edit button clicked!');
    console.log('Current editMode:', editMode);
    
    if (!setEditMode) {
      console.error('setEditMode function not provided by parent component');
      showNotification('Edit functionality not available', 'error');
      return;
    }

    setEditMode(prevMode => ({
      ...prevMode,
      profile: !prevMode.profile
    }));
  };

  // Update photoURL when context photoURL changes
  useEffect(() => {
    setPhotoURL(contextPhotoURL || "")
  }, [contextPhotoURL])

  // Fetch user data when firebaseUser changes
  useEffect(() => {
    if (firebaseUser?.uid) {
      fetchUserData()
    } else {
      setLoading(false)
    }
  }, [firebaseUser?.uid])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="ml-3 text-gray-600">Loading profile...</p>
      </div>
    )
  }

  if (!firebaseUser) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-gray-500">Please log in to view your profile</p>
        </div>
      </div>
    )
  }

  return (
    <>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="relative w-full h-[150px] p-5">
            <div className="relative w-20 h-20 rounded-full overflow-hidden bg-primary-50 flex items-center justify-center">
              {/* Profile photo or default icon */}
              {photoURL ? (
                <ProfilePictureUploader photoURL={photoURL} />
              ) : (
                <UserIcon className="text-purple-500 w-10 h-10" />
              )}

              {/* File input */}
              <input
                id="profile-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageUpload}
                disabled={uploading}
                className="hidden"
              />

              {/* Upload progress overlay */}
              {uploading && uploadProgress !== null && (
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-full">
                  <div className="text-white text-xs font-medium">
                    {uploadProgress}%
                  </div>
                </div>
              )}

              {/* Camera icon */}
              <label
                htmlFor="profile-upload"
                className={`absolute bottom-0 right-0 p-[6px] rounded-full border-2 border-white cursor-pointer z-10 ${uploading
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700'
                  }`}
              >
                <Camera size={16} className="text-white" />
              </label>
            </div>
            <h2 className="text-xl font-semibold mt-3">{formData.username || 'No username'}</h2>
            <p className="text-sm text-gray-500">
              {cityState && country ? `${cityState}, ${country}` : 'Location not set'}
            </p>
          </div>
          <button
            onClick={editMode?.profile ? handleCancel : handleEdit}
            disabled={saving}
            className="text-sm text-red-600 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {editMode?.profile ? 'Cancel' : 'Edit ✎'}
          </button>
        </div>

        <div className="bg-white p-6 rounded-md shadow space-y-4">
          <h3 className="font-semibold">Personal Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-black">
            <div>
              <label className="block text-sm font-medium mb-1">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                className={`w-full border rounded px-2 py-1 ${editMode?.profile ? 'border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500' : 'border-gray-200 bg-gray-50'
                  }`}
                value={formData.name || ''}
                // onChange={(e) => handleFormChange('name', e.target.value)}
                disabled={!editMode?.profile}
                placeholder="Enter your full name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Username</label>
              <input
                className={`w-full border rounded px-2 py-1 ${editMode?.profile ? 'border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500' : 'border-gray-200 bg-gray-50'
                  }`}
                value={formData.username || ''}
                // onChange={(e) => handleFormChange('username', e.target.value)}
                disabled={!editMode?.profile}
                placeholder="Enter your username"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Phone</label>
              <input
                className={`w-full border rounded px-2 py-1 ${editMode?.profile ? 'border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500' : 'border-gray-200 bg-gray-50'
                  } ${!validatePhone(formData.phone) && formData.phone ? 'border-red-300' : ''}`}
                value={formData.phone || ''}
                onChange={(e) => handleFormChange('phone', e.target.value)}
                disabled={!editMode?.profile}
                placeholder="Enter your phone number"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input
                className="w-full border rounded px-2 py-1 border-gray-200 bg-gray-50"
                value={formData.email || ''}
                disabled
                placeholder="Email from authentication"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1">Bio</label>
              <textarea
                className={`w-full border rounded px-2 py-1 resize-vertical min-h-[80px] ${editMode?.profile ? 'border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500' : 'border-gray-200 bg-gray-50'
                  }`}
                value={formData.bio || ''}
                onChange={(e) => handleFormChange('bio', e.target.value)}
                disabled={!editMode?.profile}
                placeholder="Tell us about yourself..."
                maxLength={500}
              />
              {editMode?.profile && (
                <div className="text-xs text-gray-500 mt-1">
                  {(formData.bio || '').length}/500 characters
                </div>
              )}
            </div>
          </div>

          {editMode?.profile && (
            <div className="flex gap-3 pt-4">
              <button
                onClick={handleSave}
                disabled={saving || !hasChanges}
                className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {saving ? <Spinner /> : 'Save Changes'}
              </button>
              {hasChanges && (
                <span className="text-sm text-amber-600 flex items-center gap-1 px-3 py-2">
                  <AlertCircle size={14} />
                  You have unsaved changes
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default UserProfileForm
