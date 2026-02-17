'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, updateDoc, deleteDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase-services/firebaseConfig';
import { getUserByUid } from '@/lib/firebase-services/users';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  User,
  Mail,
  Calendar,
  Shield,
  GraduationCap,
  CheckCircle2,
  XCircle,
  Edit,
  Trash2,
  Save,
  X,
  Clock,
  Activity,
  Settings,
  Key,
  Phone,
  BookOpen,
  Heart,
  Cake,
  FileText,
  UserCog,
  AlertCircle,
  Award,
} from 'lucide-react';
import { IUser } from '@/types/user';
import { deleteUser } from '@/actions/user';

export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const userId = params?.id as string;

  const [user, setUser] = useState<IUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedUser, setEditedUser] = useState<Partial<IUser>>({});
  const [activeTab, setActiveTab] = useState<'overview' | 'activity' | 'settings'>('overview');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    async function fetchUser() {
      try {
        const userData = await getUserByUid(userId);
        setUser(userData as IUser);
        setEditedUser(userData as IUser);
      } catch (error) {
        console.error('Error fetching user:', error);
      } finally {
        setIsLoading(false);
      }
    }

    if (userId) {
      fetchUser();
    }
  }, [userId]);

  const handleSave = async () => {
    if (!user) return;

    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        fullName: editedUser?.name || editedUser?.displayName,
        username: editedUser.username,
        email: editedUser.email,
        phoneNumber: editedUser.phoneNumber,
        bio: editedUser.bio,
        interest: editedUser.interest,
        dateOfBirth: editedUser.dateOfBirth,
        educationLevel: editedUser.educationLevel,
        'publicMetadata.userType': editedUser.publicMetadata?.userType,
      });

      setUser({ ...user, ...editedUser });
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating user:', error);
      alert('Failed to update user');
    }
  };

  const handleToggleStatus = async () => {
    if (!user) return;

    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        isActive: !user.isActive,
      });

      setUser({ ...user, isActive: !user.isActive });
    } catch (error) {
      console.error('Error toggling status:', error);
    }
  };

  const handleDelete = async () => {
    if (!user) return;

    try {
      await deleteUser(userId);
      router.push('/admin/usermanagements');
    } catch (error) {
      console.error('Error deleting user:', error);
      alert('Failed to delete user');
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin':
        return <Shield className="w-5 h-5" />;
      case 'instructor':
        return <GraduationCap className="w-5 h-5" />;
      case 'student':
        return <User className="w-5 h-5" />;
      default:
        return <User className="w-5 h-5" />;
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'instructor':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'student':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDate = (date: any) => {
    if (!date) return 'Not provided';

    try {
      if (date instanceof Timestamp) {
        return date.toDate().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
      }
      if (typeof date === 'string') {
        return new Date(date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
      }
      return 'Not provided';
    } catch (error) {
      return 'Invalid date';
    }
  };

  const calculateAge = (birthDate: any) => {
    if (!birthDate) return null;

    try {
      let date: Date;
      if (birthDate instanceof Timestamp) {
        date = birthDate.toDate();
      } else if (typeof birthDate === 'string') {
        date = new Date(birthDate);
      } else {
        return null;
      }

      const today = new Date();
      let age = today.getFullYear() - date.getFullYear();
      const monthDiff = today.getMonth() - date.getMonth();

      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < date.getDate())) {
        age--;
      }

      return age;
    } catch (error) {
      return null;
    }
  };

  if (isLoading) {
    return (
      <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading user details...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">User Not Found</h2>
          <p className="text-gray-600 mb-6">The user you're looking for doesn't exist.</p>
          <Link
            href="/admin/usermanagements"
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to User Management
          </Link>
        </div>
      </div>
    );
  }

  const age = calculateAge(user.dateOfBirth);

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link
              href="/admin/usermanagements"
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors group"
            >
              <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
              <span className="font-medium">Back to Users</span>
            </Link>

            <div className="flex items-center gap-3">
              {!isEditing ? (
                <>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-lg font-medium transition-all"
                  >
                    <Edit className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 hover:bg-red-200 rounded-lg font-medium transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setIsEditing(false);
                      setEditedUser(user);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg font-medium transition-all"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded-lg font-medium transition-all shadow-md"
                  >
                    <Save className="w-4 h-4" />
                    Save Changes
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Profile Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
            {/* Avatar */}
            <div className="relative">
              <div className="w-24 h-24 rounded-full overflow-hidden ring-4 ring-white shadow-lg">
                {user.photoURL ? (
                  <Image
                    fill
                    src={user.photoURL}
                    className="object-cover"
                    alt={user.fullName || user.username || 'User'}
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center">
                    <User className="w-12 h-12 text-white" />
                  </div>
                )}
              </div>
              <button
                onClick={handleToggleStatus}
                className={`absolute -bottom-1 -right-1 w-8 h-8 rounded-full border-4 border-white shadow-lg flex items-center justify-center cursor-pointer transition-all hover:scale-110 ${user.isActive ? 'bg-green-500' : 'bg-gray-400'
                  }`}
                title={user.isActive ? 'Click to deactivate' : 'Click to activate'}
              >
                {user.isActive ? (
                  <CheckCircle2 className="w-4 h-4 text-white" />
                ) : (
                  <XCircle className="w-4 h-4 text-white" />
                )}
              </button>
            </div>

            {/* User Info */}
            <div className="flex-1">
              {isEditing ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={editedUser.fullName || ''}
                    onChange={(e) =>
                      setEditedUser({ ...editedUser, fullName: e.target.value })
                    }
                    className="text-2xl font-bold text-gray-900 border-b-2 border-blue-500 outline-none bg-transparent w-full max-w-md"
                    placeholder="Full Name"
                  />
                  <input
                    type="text"
                    value={editedUser.username || ''}
                    onChange={(e) =>
                      setEditedUser({ ...editedUser, username: e.target.value })
                    }
                    className="text-lg text-gray-600 border-b border-gray-300 outline-none bg-transparent w-full max-w-md"
                    placeholder="Username"
                  />
                  <input
                    type="email"
                    value={editedUser.email || ''}
                    onChange={(e) =>
                      setEditedUser({ ...editedUser, email: e.target.value })
                    }
                    className="text-gray-600 border-b border-gray-300 outline-none bg-transparent w-full max-w-md"
                    placeholder="Email"
                  />
                </div>
              ) : (
                <>
                  <h1 className="text-3xl font-bold text-gray-900 mb-1">
                    {user.fullName || user.username || 'Unnamed User'}
                  </h1>
                  <p className="text-lg text-gray-600 mb-2">
                    @{user.username || 'no-username'}
                  </p>
                  <p className="text-gray-600 flex items-center gap-2 mb-3">
                    <Mail className="w-4 h-4" />
                    {user.email}
                  </p>
                </>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {/* Role Badge */}
                {isEditing ? (
                  <select
                    value={editedUser.publicMetadata?.userType || 'student'}
                    onChange={(e) =>
                      setEditedUser({
                        ...editedUser,
                        publicMetadata: {
                          ...editedUser.publicMetadata,
                          userType: e.target.value as 'admin' | 'instructor' | 'student',
                        },
                      })
                    }
                    className="px-3 py-1.5 border-2 border-blue-500 rounded-lg text-sm font-medium outline-none cursor-pointer"
                  >
                    <option value="student">Student</option>
                    <option value="instructor">Instructor</option>
                    <option value="admin">Admin</option>
                  </select>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border ${getRoleBadgeColor(
                      user.publicMetadata?.userType
                    )}`}
                  >
                    {getRoleIcon(user.publicMetadata?.userType)}
                    {user.publicMetadata?.userType}
                  </span>
                )}

                {/* Status Badge */}
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${user.isActive
                    ? 'bg-green-100 text-green-800 border border-green-200'
                    : 'bg-gray-100 text-gray-600 border border-gray-200'
                    }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${user.isActive ? 'bg-green-500' : 'bg-gray-400'
                      }`}
                  ></span>
                  {user.isActive ? 'Active' : 'Inactive'}
                </span>

                {/* Education Level Badge */}
                {user.educationLevel && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-100 text-indigo-800 rounded-full text-sm font-medium border border-indigo-200">
                    <Award className="w-4 h-4" />
                    {user.educationLevel}
                  </span>
                )}

                {/* Age Badge */}
                {age && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-pink-100 text-pink-800 rounded-full text-sm font-medium border border-pink-200">
                    <Cake className="w-4 h-4" />
                    {age} years old
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-6">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-2 px-4 py-4 font-medium transition-all border-b-2 ${activeTab === 'overview'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
            >
              <User className="w-4 h-4" />
              Overview
            </button>
            <button
              onClick={() => setActiveTab('activity')}
              className={`flex items-center gap-2 px-4 py-4 font-medium transition-all border-b-2 ${activeTab === 'activity'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
            >
              <Activity className="w-4 h-4" />
              Activity
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-4 py-4 font-medium transition-all border-b-2 ${activeTab === 'settings'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
            >
              <Settings className="w-4 h-4" />
              Settings
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Info */}
            <div className="lg:col-span-2 space-y-6">
              {/* Personal Information */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200">
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Personal Information
                  </h2>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Full Name */}
                    <div>
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5" />
                        Full Name
                      </label>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editedUser.fullName || ''}
                          onChange={(e) =>
                            setEditedUser({ ...editedUser, fullName: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Enter full name"
                        />
                      ) : (
                        <p className="text-gray-900 font-medium">
                          {user.fullName || 'Not provided'}
                        </p>
                      )}
                    </div>

                    {/* Username */}
                    <div>
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5" />
                        Username
                      </label>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editedUser.username || ''}
                          onChange={(e) =>
                            setEditedUser({ ...editedUser, username: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Enter username"
                        />
                      ) : (
                        <p className="text-gray-900 font-medium">
                          {user.username || 'Not provided'}
                        </p>
                      )}
                    </div>

                    {/* Email */}
                    <div>
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5" />
                        Email Address
                      </label>
                      {isEditing ? (
                        <input
                          type="email"
                          value={editedUser.email || ''}
                          onChange={(e) =>
                            setEditedUser({ ...editedUser, email: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Enter email"
                        />
                      ) : (
                        <p className="text-gray-900 font-medium break-all">
                          {user.email || 'Not provided'}
                        </p>
                      )}
                    </div>

                    {/* Phone Number */}
                    <div>
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5" />
                        Phone Number
                      </label>
                      {isEditing ? (
                        <input
                          type="tel"
                          value={editedUser.phoneNumber || ''}
                          onChange={(e) =>
                            setEditedUser({ ...editedUser, phoneNumber: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Enter phone number"
                        />
                      ) : (
                        <p className="text-gray-900 font-medium">
                          {user.phoneNumber || 'Not provided'}
                        </p>
                      )}
                    </div>

                    {/* Date of Birth */}
                    <div>
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                        <Cake className="w-3.5 h-3.5" />
                        Date of Birth
                      </label>
                      {isEditing ? (
                        <input
                          type="date"
                          value={
                            editedUser.dateOfBirth instanceof Timestamp
                              ? editedUser.dateOfBirth.toDate().toISOString().split('T')[0]
                              : editedUser.dateOfBirth || ''
                          }
                          onChange={(e) =>
                            setEditedUser({ ...editedUser, dateOfBirth: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      ) : (
                        <p className="text-gray-900 font-medium">
                          {formatDate(user.dateOfBirth)}
                          {age && <span className="text-sm text-gray-500 ml-2">({age} years)</span>}
                        </p>
                      )}
                    </div>

                    {/* Education Level */}
                    <div>
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5" />
                        Education Level
                      </label>
                      {isEditing ? (
                        <select
                          value={editedUser.educationLevel || ''}
                          onChange={(e) =>
                            setEditedUser({ ...editedUser, educationLevel: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Select education level</option>
                          <option value="High School">High School</option>
                          <option value="Associate Degree">Associate Degree</option>
                          <option value="Bachelor's Degree">Bachelor's Degree</option>
                          <option value="Master's Degree">Master's Degree</option>
                          <option value="Doctorate">Doctorate</option>
                          <option value="Professional Degree">Professional Degree</option>
                          <option value="Other">Other</option>
                        </select>
                      ) : (
                        <p className="text-gray-900 font-medium">
                          {user.educationLevel || 'Not provided'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bio & Interests */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 bg-gradient-to-r from-purple-50 to-pink-50 border-b border-gray-200">
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Heart className="w-5 h-5" />
                    About & Interests
                  </h2>
                </div>
                <div className="p-6 space-y-6">
                  {/* Bio */}
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      Bio
                    </label>
                    {isEditing ? (
                      <textarea
                        value={editedUser.bio || ''}
                        onChange={(e) =>
                          setEditedUser({ ...editedUser, bio: e.target.value })
                        }
                        rows={4}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                        placeholder="Write a short bio..."
                      />
                    ) : (
                      <div className="p-4 bg-gray-50 rounded-lg border-l-4 border-purple-500">
                        <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                          {user.bio || 'No bio provided'}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Interests */}
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5" />
                      Interests
                    </label>
                    {isEditing ? (
                      <textarea
                        value={editedUser.interest || ''}
                        onChange={(e) =>
                          setEditedUser({ ...editedUser, interest: e.target.value })
                        }
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                        placeholder="List interests (e.g., Reading, Technology, Sports)..."
                      />
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {user.interest ? (
                          user.interest.split(',').map((interest, index) => (
                            <span
                              key={index}
                              className="px-3 py-1.5 bg-blue-100 text-blue-800 rounded-full text-sm font-medium border border-blue-200"
                            >
                              {interest.trim()}
                            </span>
                          ))
                        ) : (
                          <p className="text-gray-500 italic">No interests listed</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Account Information */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 bg-gradient-to-r from-green-50 to-emerald-50 border-b border-gray-200">
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Account Information
                  </h2>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                        <Key className="w-3.5 h-3.5" />
                        User ID
                      </label>
                      <p className="text-gray-900 font-mono text-sm break-all bg-gray-50 p-2 rounded">
                        {user.uid}
                      </p>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                        <Key className="w-3.5 h-3.5" />
                        Document ID
                      </label>
                      <p className="text-gray-900 font-mono text-sm break-all bg-gray-50 p-2 rounded">
                        {user.id}
                      </p>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Account Status
                      </label>
                      <p className="text-gray-900 font-medium">
                        {user.isActive ? (
                          <span className="inline-flex items-center gap-1.5 text-green-600">
                            <CheckCircle2 className="w-4 h-4" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-gray-600">
                            <XCircle className="w-4 h-4" />
                            Inactive
                          </span>
                        )}
                      </p>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5" />
                        Email Verified
                      </label>
                      <p className="text-gray-900 font-medium">
                        {user.emailVerified ? (
                          <span className="inline-flex items-center gap-1.5 text-green-600">
                            <CheckCircle2 className="w-4 h-4" />
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-gray-600">
                            <XCircle className="w-4 h-4" />
                            Not Verified
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Quick Stats */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 bg-gradient-to-r from-yellow-50 to-orange-50 border-b border-gray-200">
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Activity className="w-5 h-5" />
                    Quick Stats
                  </h2>
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Reports Filed</span>
                    <span className="text-lg font-bold text-gray-900">0</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Last Login</span>
                    <span className="text-sm font-medium text-gray-900">N/A</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Member Since</span>
                    <span className="text-sm font-medium text-gray-900">N/A</span>
                  </div>
                  {age && (
                    <div className="flex items-center justify-between p-3 bg-pink-50 rounded-lg border border-pink-200">
                      <span className="text-sm text-pink-600 font-medium">Age</span>
                      <span className="text-lg font-bold text-pink-900">{age} years</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-gray-200">
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Settings className="w-5 h-5" />
                    Quick Actions
                  </h2>
                </div>
                <div className="p-6 space-y-3">
                  <button
                    onClick={handleToggleStatus}
                    className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${user.isActive
                      ? 'bg-red-100 text-red-700 hover:bg-red-200'
                      : 'bg-green-100 text-green-700 hover:bg-green-200'
                      }`}
                  >
                    {user.isActive ? (
                      <>
                        <XCircle className="w-4 h-4" />
                        Deactivate Account
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Activate Account
                      </>
                    )}
                  </button>

                  <button className="w-full flex items-center gap-2 px-4 py-3 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-lg font-medium transition-all">
                    <Mail className="w-4 h-4" />
                    Send Email
                  </button>

                  <button className="w-full flex items-center gap-2 px-4 py-3 bg-purple-100 text-purple-700 hover:bg-purple-200 rounded-lg font-medium transition-all">
                    <Key className="w-4 h-4" />
                    Reset Password
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
            <Activity className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">Activity Log</h3>
            <p className="text-gray-600">User activity tracking coming soon</p>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
            <Settings className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">Advanced Settings</h3>
            <p className="text-gray-600">Additional user settings coming soon</p>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md transform transition-all animate-scaleIn">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Delete User</h2>
                  <p className="text-sm text-gray-500">This action cannot be undone</p>
                </div>
              </div>
            </div>

            <div className="p-6">
              <p className="text-gray-700 mb-4">
                Are you sure you want to delete <strong>{user.fullName || user.username}</strong>? This will
                permanently remove their account and all associated data.
              </p>
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-800 font-medium">
                  ⚠️ Warning: This action is irreversible
                </p>
              </div>
            </div>

            <div className="p-6 bg-gray-50 rounded-b-2xl flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-all shadow-md hover:shadow-lg"
              >
                Delete User
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes scaleIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }

        .animate-scaleIn {
          animation: scaleIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}

