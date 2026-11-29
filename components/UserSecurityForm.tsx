'use client'
import React, { useEffect, useState } from 'react'
import { AlertTriangle, Loader2, Lock, Save, Trash2, Edit3 } from 'lucide-react'

interface Props {
  showNotification: (message: string, type?: string) => void
}

const EMPTY = { current: '', next: '', confirm: '' }
const MIN_LEN = 8

const inputClass =
  'w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'

interface Props {
  showNotification: (message: string, type?: string) => void
  setShowDeleteModal?: (open: boolean) => void
}

export default function UserSecurityForm({ showNotification }: Props) {
  const [hasPassword, setHasPassword] = useState<boolean | null>(null)
  const [passwords, setPasswords] = useState(EMPTY)
  const [showPasswordFields, setShowPasswordFields] = useState(false)
  const [saving, setSaving] = useState(false)

  const [showDelete, setShowDelete] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [confirmText, setConfirmText] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/users/me/password')
        const data = await res.json().catch(() => null)
        if (!res.ok) throw new Error(data?.error ?? 'Failed to load security settings')
        if (!cancelled) setHasPassword(!!data.hasPassword)
      } catch (e: any) {
        if (!cancelled) {
          setHasPassword(false)
          showNotification(e?.message ?? 'Failed to load security settings', 'error')
        }
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const resetPasswordForm = () => {
    setPasswords(EMPTY)
    setShowPasswordFields(false)
  }

  const handlePasswordChange = async () => {
    if (!passwords.current) return showNotification('Enter your current password', 'error')
    if (passwords.next.length < MIN_LEN) {
      return showNotification(`New password must be at least ${MIN_LEN} characters`, 'error')
    }
    if (passwords.next !== passwords.confirm) {
      return showNotification('New passwords do not match', 'error')
    }
    if (passwords.next === passwords.current) {
      return showNotification('New password must be different from the current one', 'error')
    }

    setSaving(true)
    try {
      const res = await fetch('/api/users/me/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: passwords.current, newPassword: passwords.next }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error ?? 'Failed to change password')

      resetPasswordForm()
      showNotification('Password updated successfully!')
    } catch (e: any) {
      showNotification(e?.message ?? 'Failed to change password', 'error')
    } finally {
      setSaving(false)
    }
  }

  const closeDelete = () => {
    if (deleting) return
    setShowDelete(false)
    setDeletePassword('')
    setConfirmText('')
    setDeleteError('')
  }

  const handleDelete = async () => {
    setDeleting(true)
    setDeleteError('')
    try {
      const res = await fetch('/api/users/me', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: confirmText, password: hasPassword ? deletePassword : undefined }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error ?? 'Failed to delete account')

      window.location.href = '/' // full reload so no signed-in state lingers
    } catch (e: any) {
      setDeleteError(e?.message ?? 'Failed to delete account')
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Password Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center">
              <Lock size={20} className="text-white" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Password &amp; Security</h2>
          </div>
          {hasPassword && (
            <button
              type="button"
              onClick={() => (showPasswordFields ? resetPasswordForm() : setShowPasswordFields(true))}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
            >
              <Edit3 size={16} />
              {showPasswordFields ? 'Cancel' : 'Change Password'}
            </button>
          )}
        </div>

        {hasPassword === null && (
          <div className="flex justify-center py-4">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          </div>
        )}

        {hasPassword === false && (
          <p className="text-gray-600">
            Your account signs in with Google, so there is no password to manage here.
          </p>
        )}

        {hasPassword && showPasswordFields && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Current Password</label>
              <input
                type="password"
                autoComplete="current-password"
                value={passwords.current}
                onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                className={inputClass}
                placeholder="Enter current password"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={passwords.next}
                  onChange={(e) => setPasswords({ ...passwords, next: e.target.value })}
                  className={inputClass}
                  placeholder={`At least ${MIN_LEN} characters`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={passwords.confirm}
                  onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                  className={inputClass}
                  placeholder="Confirm new password"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={handlePasswordChange}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {saving ? 'Updating...' : 'Update Password'}
              </button>
              <button
                type="button"
                onClick={resetPasswordForm}
                disabled={saving}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Danger Zone */}
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
            <AlertTriangle size={20} className="text-white" />
          </div>
          <h2 className="text-xl font-semibold text-red-900">Danger Zone</h2>
        </div>

        <p className="text-red-700 mb-4">
          Once you delete your account, there is no going back. Please be certain.
        </p>

        <button
          type="button"
          onClick={() => setShowDelete(true)}
          className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all shadow-lg shadow-red-500/25"
        >
          <Trash2 size={16} />
          Delete Account
        </button>
      </div>

      {/* Delete confirmation modal */}
      {showDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <AlertTriangle size={24} className="text-red-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">Delete Account</h3>
            </div>

            <p className="text-gray-600 mb-4">
              This permanently deletes your profile, notifications and course enrollments. This action
              cannot be undone.
            </p>

            {deleteError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{deleteError}</div>
            )}

            <div className="space-y-4">
              {hasPassword && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Your password</label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    className={inputClass}
                    disabled={deleting}
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type <span className="font-mono font-bold">DELETE</span> to confirm
                </label>
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  className={inputClass}
                  disabled={deleting}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={closeDelete}
                disabled={deleting}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting || confirmText !== 'DELETE' || (hasPassword === true && !deletePassword)}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {deleting && <Loader2 size={16} className="animate-spin" />}
                {deleting ? 'Deleting...' : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
