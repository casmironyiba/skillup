'use client';

import React, { useEffect, useState } from 'react';
import type { UserRole } from '@/types/user';

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'student', label: 'Student' },
  { value: 'instructor', label: 'Instructor' },
  { value: 'admin', label: 'Admin' },
];

interface RoleUser {
  id: string;
  name?: string;
  userType: UserRole;
}

interface UserRoleManagerProps<T extends RoleUser> {
  user: T;
  setUsers: React.Dispatch<React.SetStateAction<T[]>>;
}

/**
 * Changes a user's role through the server. The browser never writes to the database:
 * PATCH /api/admin/users/[id]/role checks that the caller is an admin.
 */
export default function UserRoleManager<T extends RoleUser>({ user, setUsers }: UserRoleManagerProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>(user.userType);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (saving) return;
    setIsOpen(false);
    setError(null);
  };

  const open = () => {
    setSelectedRole(user.userType); // start from the current role every time
    setError(null);
    setIsOpen(true);
  };

  // Esc closes the dialog
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        setIsOpen(false);
        setError(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, saving]);

  const handleConfirm = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userType: selectedRole }),
      });
      const data: { error?: string; user?: { id: string; userType: UserRole } } = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);

      // Only after the server confirmed: update the list with the role it saved
      const saved = data.user?.userType ?? selectedRole;
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, userType: saved } : u)));
      setIsOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the role');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={open}
        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
      >
        Change Role
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`role-title-${user.id}`}
            className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl"
          >
            <h2 id={`role-title-${user.id}`} className="text-lg font-semibold text-slate-900">
              Change role for {user.name || 'this user'}
            </h2>

            <label htmlFor={`role-${user.id}`} className="mt-4 block text-sm font-medium text-slate-700">
              Role
            </label>
            <select
              id={`role-${user.id}`}
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as UserRole)}
              disabled={saving}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>

            {error && (
              <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2.5 text-sm text-red-700">
                {error}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={close}
                disabled={saving}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={saving || selectedRole === user.userType}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

