'use client'
import React, { useState } from 'react';
import { User, Shield, Check } from 'lucide-react';
import UserSecurityForm from '@/components/UserSecurityForm'
import { StudentProfileForm } from './StudentProfileForm'

type Notification = { message: string; type: string }

const ModernUserProfile = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const [editMode, setEditMode] = useState({
    profile: false,
    security: false
  });
  const [notification, setNotification] = useState<Notification | null>(null);

  const showNotification = (message: string, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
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
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg flex items-center gap-2 ${
          notification.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
        }`}>
          <Check size={16} />
          {notification.message}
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
          <TabButton id="profile" label="Profile" icon={User} isActive={activeTab === 'profile'} />
          <TabButton id="security" label="Security" icon={Shield} isActive={activeTab === 'security'} />
        </div>

        {/* Content */}
        <div className="min-h-[600px]">
          {activeTab === 'profile' && (
            <StudentProfileForm
              editMode={editMode}
              setEditMode={setEditMode}
              showNotification={showNotification}
            />
          )}
          {activeTab === 'security' && <UserSecurityForm showNotification={showNotification} />}
        </div>
      </div>
    </div>
  );
};

export default ModernUserProfile;

