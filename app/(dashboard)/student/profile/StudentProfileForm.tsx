'use client'
import React, { useState, useEffect } from 'react';
import {
  Edit3,
  Save,
  X,
  User,
  Mail,
  Phone,
  Globe,
  Award,
  BookOpen,
  Clock,
  Star,
  TrendingUp,
  Users,
  DollarSign,
  Eye,
  Target,
  Calendar,
  Activity,
  Plus,
  Trash2,
  CreditCard,
  Bank,
  Shield,
  GraduationCap,
  MapPin,
  Heart,
  Settings,
  Building,
  Lock,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { instructorService, studentService, userService } from '@/lib/firebase-services/user-service';
import { ArrayField, FormField2 } from '@/components/ui/form';


export const StudentProfileForm = ({ editMode, setEditMode, showNotification }:{editMode:any,setEditMode:any,showNotification:any}) => {
  const { userData: authUser, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    phone: '',
    dateOfBirth: '',
    education: '',
    interests: [],
    goals: [],
    socialMedia: {},
    notes: ''
  });

  useEffect(() => {
    if (authUser?.publicMetadata?.userType === 'student') {
      const metadata = authUser.publicMetadata;
      const unsafe = authUser.unsafeMetadata;

      setFormData({
        name: authUser.name || '',
        bio: metadata?.bio || '',
        phone: metadata?.phone || '',
        dateOfBirth: metadata?.dateOfBirth || '',
        education: metadata?.education || '',
        interests: metadata?.interests || [],
        goals: metadata?.goals || [],
        socialMedia: unsafe?.socialMedia || {},
        notes: unsafe?.notes || ''
      });
    }
  }, [authUser]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleArrayAdd = (field:any, value:any) => {
    if (value.trim()) {
      setFormData(prev => ({
        ...prev,
        [field]: [...prev[field], value.trim()]
      }));
    }
  };

  const handleArrayRemove = (field:any, index:any) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };

  const handleSave = async () => {
    if (!authUser?.uid) return;

    setLoading(true);
    try {
      // Update basic user info
      await userService.updateUserBasicInfo(authUser.uid, {
        name: formData.name,
        displayName: formData.name
      });

      // Update student metadata - need to create this method in your service
      await userService.updateUserAddress(authUser.uid, {
        // This method exists, but we need a more general metadata update method
      });

      // For now, we'll use a generic approach
      // You might want to add updateStudentMetadata to your StudentService

      setEditMode((prev:any) => ({ ...prev, profile: false }));
      showNotification('Profile updated successfully');

      const updatedUser = await userService.getUserById(authUser.uid);
      if (updatedUser) {
        updateUser(updatedUser);
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      showNotification('Failed to update profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
            <GraduationCap size={24} className="text-green-600" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Student Profile</h2>
            <p className="text-gray-600">Manage your learning profile and preferences</p>
          </div>
        </div>

        <button
          onClick={() => {
            if (editMode.profile) {
              handleSave();
            } else {
              setEditMode((prev:any) => ({ ...prev, profile: true }));
            }
          }}
          disabled={loading}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${editMode.profile
            ? 'bg-green-600 text-white hover:bg-green-700'
            : 'bg-blue-600 text-white hover:bg-blue-700'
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Personal Information */}
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h3>

            <div className="space-y-4">
              <FormField2
                label="Full Name"
                value={formData.name}
                onChange={(value: any) => handleInputChange('name', value)}
                editMode={editMode.profile}
                placeholder="Enter your full name"
              />

              <FormField2
                label="Bio"
                value={formData.bio}
                onChange={(value: any) => handleInputChange('bio', value)}
                editMode={editMode.profile}
                type="textarea"
                placeholder="Tell others about yourself and your learning journey..."
              />

              <FormField2
                label="Phone Number"
                value={formData.phone}
                onChange={(value: any) => handleInputChange('phone', value)}
                editMode={editMode.profile}
                type="tel"
                placeholder="+1 (555) 123-4567"
              />

              <FormField2
                label="Date of Birth"
                value={formData.dateOfBirth}
                onChange={(value: any) => handleInputChange('dateOfBirth', value)}
                editMode={editMode.profile}
                type="date"
              />

              <FormField2
                label="Education Level"
                value={formData.education}
                onChange={(value: any) => handleInputChange('education', value)}
                editMode={editMode.profile}
                placeholder="e.g., High School, Bachelor's Degree, Master's Degree"
              />
            </div>
          </div>
        </div>

        {/* Learning Preferences */}
        <div className="space-y-6">
          <ArrayField
            label="Interests"
            items={formData.interests}
            onAdd={(value: any) => handleArrayAdd('interests', value)}
            onRemove={(index: number) => handleArrayRemove('interests', index)}
            editMode={editMode.profile}
            placeholder="Add interest (e.g., Programming, Design, Marketing)"
            colorClass="bg-purple-100 text-purple-800"
            showIcon={Heart}
          />

          <ArrayField
            label="Learning Goals"
            items={formData.goals}
            onAdd={(value: any) => handleArrayAdd('goals', value)}
            onRemove={(index: number) => handleArrayRemove('goals', index)}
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
              onChange={(value: any) => handleInputChange('notes', value)}
              editMode={editMode.profile}
              type="textarea"
              placeholder="Any additional information or notes..."
            />
          </div>
        </div>
      </div>
    </div>
  );
};


