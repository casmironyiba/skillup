'use client'
import React, { useState } from 'react';
import {
  User,
  MapPin,
  Shield,
  AlertTriangle,
  Check,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import UserProfileForm from '@/components/UserProfileForm'
import UserAddressForm from '@/components/UserAddressForm'
import UserSecurityForm from '@/components/UserSecurityForm'
import {InstructorProfileForm} from './InstructorProfileForm'

const ModernUserProfile = () => {
  const { user: authUser } = useAuth();

  const [user, setUser] = useState(authUser);
  const [activeTab, setActiveTab] = useState('profile');
  const [editMode, setEditMode] = useState({
    profile: false,
    address: false,
    security: false
  });
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [notification, setNotification] = useState<any>(null);

  const showNotification = (message: string, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleDeleteAccount = () => {
    // Mock account deletion
    setShowDeleteModal(false);
    showNotification('Account deletion initiated', 'error');
  };

  interface TabButtonProps {
    id: string;
    label: string;
    icon: any;
    isActive: boolean
  };

  const TabButton = ({ id, label, icon: Icon, isActive }: TabButtonProps) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center gap-3 px-6 py-3 rounded-xl font-medium transition-all duration-200 ${isActive
        ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/25'
        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
        }`}
    >
      <Icon size={20} />
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg flex items-center gap-2 ${ (notification as any).type === 'success'
          ? 'bg-green-500 text-white'
          : 'bg-red-500 text-white'
          }`}>
          <Check size={16} />
          {(notification as any).message}
        </div>
      )}

      <div className="max-w-6xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Profile Settings</h1>
          <p className="text-gray-600">Manage your account settings and preferences</p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 p-2 bg-white rounded-2xl shadow-sm">
          <TabButton
            id="profile"
            label="Profile"
            icon={User}
            isActive={activeTab === 'profile'}
          />
          <TabButton
            id="address"
            label="Address"
            icon={MapPin}
            isActive={activeTab === 'address'}
          />
          <TabButton
            id="security"
            label="Security"
            icon={Shield}
            isActive={activeTab === 'security'}
          />
        </div>

        {/* Content - FIXED: Added props to UserProfileForm */}
        <div className="min-h-[600px]">
          {activeTab === 'profile' && (
            <InstructorProfileForm
              editMode={editMode}
              setEditMode={setEditMode}
              showNotification={showNotification}
            />
          )}
          {activeTab === 'address' && (
            <UserAddressForm
              setUser={setUser}
              showNotification={showNotification}
              editMode={editMode}
              setEditMode={setEditMode}
            />
          )}
          {activeTab === 'security' && (
            <UserSecurityForm
              showNotification={showNotification}
              setShowDeleteModal={setShowDeleteModal}
            />
          )}
        </div>
      </div>

      {/* Delete Account Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <AlertTriangle size={24} className="text-red-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900">Delete Account</h3>
              </div>

              <p className="text-gray-600 mb-6">
                Are you absolutely sure you want to delete your account? This action cannot be undone.
                All your data will be permanently removed from our servers.
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAccount}
                  className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Delete Account
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModernUserProfile;
