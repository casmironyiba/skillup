'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import type { IBaseUser } from '@/types/user'
import Linker from './ui/linker'

const API = '/api/admin/users'

// Only the fields this table reads, so it works with whatever user type the parent holds
type UserRow = Pick<IBaseUser, 'id' | 'name' | 'username' | 'email' | 'userType' | 'createdAt'>

interface Props<T extends UserRow> {
  filteredUsers: T[]
  setFilteredUsers: React.Dispatch<React.SetStateAction<T[]>>
}

type Notice = { type: 'success' | 'error'; text: string }

const formatDate = (iso?: string) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString()
}

function AdminUsers<T extends UserRow>({ filteredUsers, setFilteredUsers }: Props<T>) {
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)

  // The notice disappears after 4 seconds
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(t)
  }, [notice])

  const handleDelete = async (user: T) => {
    if (!confirm(`Delete ${user.name || user.email}? This cannot be undone.`)) return

    setDeletingId(user.id)
    try {
      const res = await fetch(`${API}/${user.id}`, { method: 'DELETE' })
      const json = await res.json().catch(() => null)
      if (!res.ok) throw new Error(json?.error || json?.message || 'Failed to delete user')

      // Remove the row locally: no need to reload the whole list
      setFilteredUsers((prev) => prev.filter((u) => u.id !== user.id))
      setNotice({ type: 'success', text: 'User deleted' })
    } catch (e: any) {
      setNotice({ type: 'error', text: e?.message || 'Failed to delete user' })
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="w-full h-full flex justify-between items-center flex-col">
      <Linker href="/admin/adduser" className="text-red-500">
        Add User
      </Linker>

      {notice && (
        <p
          role="status"
          className={`my-2 px-3 py-2 rounded text-sm ${
            notice.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}
        >
          {notice.text}
        </p>
      )}

      <table className="mobileS:w-[100%] mobileS:h-[300px] laptop:text-[1rem] bg-inherit text-[0.7rem] mobileS:min-h[100px] mobileS:max-h-[100%] text-primary-50">
        <thead className="h-[50px] center bg-gray-500">
          <tr>
            <th className="mobileS:h-[40px] mobileS:p-1 laptop:w-[10%] laptop:h-[50px] text-left font-normal">Name</th>
            <th className="h-[40px] p-1 text-left font-normal">Username</th>
            <th className="h-[40px] p-1 text-left font-normal">Email</th>
            <th className="h-[40px] p-1 text-left font-normal">Created</th>
            <th className="h-[40px] p-1 text-left font-normal">Role</th>
            <th className="h-[40px] p-1 text-left font-normal">Action</th>
          </tr>
        </thead>

        <tbody className="h-[100px] p-1 center mobileS:text-[0.4rem] mobileM:text-[0.6rem] laptop:text-[1rem] mobileL:text-[0.8rem]">
          {filteredUsers.length > 0 ? (
            filteredUsers.map((user) => {
              const deleting = deletingId === user.id
              return (
                <tr key={user.id}>
                  <td className="h-[40px] p-1">{user.name || '—'}</td>
                  <td className="h-[40px] p-1">{user.username || '—'}</td>
                  <td className="h-[40px] p-1">
                    <span className="block max-w-[12rem] truncate" title={user.email}>
                      {user.email}
                    </span>
                  </td>
                  <td className="h-[40px] p-1">{formatDate(user.createdAt)}</td>
                  <td className="h-[40px] p-1 capitalize">{user.userType}</td>
                  <td className="h-[40px] p-1">
                    <div className="flex gap-1 w-[100%] h-[100%] justify-around items-center flex-row flex-nowrap">
                      <Link href={`/admin/users/${user.id}`}>View</Link>
                      <button
                        type="button"
                        className="outline-none border-none bg-red-500 laptop:w-[100%] laptop:h-[100%] laptop:text-[0.8rem] disabled:opacity-50"
                        onClick={() => handleDelete(user)}
                        disabled={deletingId !== null}
                      >
                        {deleting ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })
          ) : (
            <tr>
              <td colSpan={6} className="p-4 text-center">
                No users found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export default AdminUsers

