import { ArrayField, FormField2 } from "@/components/ui/form";
import { useAuth } from "@/context/AuthContext";
import { userService } from "@/lib/firebase-services/user-service";
import { AlertCircle, Edit3, Save, Shield, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { ProfilePictureUpload } from "@/components/ProfilePictureUpload";

export const AdminProfileForm = ({ editMode, setEditMode, showNotification }:{editMode:any,setEditMode:any, showNotification:any}) => {
  const { userData: authUser, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    department: '',
    jobTitle: '',
    phone: '',
    permissions: [],
    adminLevel: 'support',
    securityClearance: 'low',
    employeeId: '',
    notes: '',
    flags: []
  });

  useEffect(() => {
    if (authUser?.publicMetadata?.userType === 'admin') {
      const metadata = authUser.publicMetadata;
      const privateData = authUser.privateMetadata;
      const unsafe = authUser.unsafeMetadata;

      setFormData({
        name: authUser.name || '',
        department: metadata?.department || '',
        jobTitle: metadata?.jobTitle || '',
        phone: metadata?.phone || '',
        permissions: authUser.permissions || [],
        adminLevel: authUser.adminLevel || 'support',
        securityClearance: privateData?.securityClearance || 'low',
        employeeId: privateData?.employeeId || '',
        notes: unsafe?.notes || '',
        flags: unsafe?.flags || []
      });
    }
  }, [authUser]);

  const handleInputChange = (field:any, value:any) => {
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

  const handleArrayRemove = (field:any, index:number) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };

  const handleSave = async () => {
    if (!authUser?.uid) return;
    
    setLoading(true);
    try {
      await userService.updateUserBasicInfo(authUser.uid, {
        name: formData.name,
        displayName: formData.name
      });

      // Note: You'll need to implement admin-specific update methods in your service
      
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
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
            <Shield size={24} className="text-red-600" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Admin Profile</h2>
            <p className="text-gray-600">Manage administrative information and permissions</p>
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
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
            editMode.profile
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

      {/* Profile Picture Section */}
      <div className="flex justify-center mb-8">
        <ProfilePictureUpload
          currentPhotoURL={authUser?.photoURL}
          onUploadSuccess={(url) => showNotification('Profile picture updated successfully')}
          onUploadError={(error) => showNotification(error, 'error')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Basic Information */}
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h3>
            
            <div className="space-y-4">
              <FormField2
                label="Full Name"
                value={formData.name}
                onChange={(value:any) => handleInputChange('name', value)}
                editMode={editMode.profile}
                placeholder="Enter your full name"
              />

              <FormField2
                label="Department"
                value={formData.department}
                onChange={(value:any) => handleInputChange('department', value)}
                editMode={editMode.profile}
                placeholder="e.g., Engineering, Customer Support, Content"
              />

              <FormField2
                label="Job Title"
                value={formData.jobTitle}
                onChange={(value:any) => handleInputChange('jobTitle', value)}
                editMode={editMode.profile}
                placeholder="e.g., System Administrator, Content Manager"
              />

              <FormField2
                label="Phone Number"
                value={formData.phone}
                onChange={(value:any) => handleInputChange('phone', value)}
                editMode={editMode.profile}
                type="tel"
                placeholder="+1 (555) 123-4567"
              />

              <FormField2
                label="Employee ID"
                value={formData.employeeId}
                onChange={(value:any) => handleInputChange('employeeId', value)}
                editMode={editMode.profile}
                placeholder="Employee identification number"
              />
            </div>
          </div>
        </div>

        {/* Administrative Settings */}
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Administrative Settings</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Admin Level</label>
                {editMode.profile ? (
                  <select
                    value={formData.adminLevel}
                    onChange={(e) => handleInputChange('adminLevel', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="support">Support</option>
                    <option value="content">Content Manager</option>
                    <option value="moderator">Moderator</option>
                    <option value="finance">Finance</option>
                    <option value="super">Super Admin</option>
                  </select>
                ) : (
                  <p className="text-gray-900 capitalize">{formData.adminLevel}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Security Clearance</label>
                {editMode.profile ? (
                  <select
                    value={formData.securityClearance}
                    onChange={(e) => handleInputChange('securityClearance', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${
                      formData.securityClearance === 'critical' ? 'bg-red-500' :
                      formData.securityClearance === 'high' ? 'bg-orange-500' :
                      formData.securityClearance === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                    }`} />
                    <p className="text-gray-900 capitalize">{formData.securityClearance}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <ArrayField
            label="Permissions"
            items={formData.permissions}
            onAdd={(value:any) => handleArrayAdd('permissions', value)}
            onRemove={(index:number) => handleArrayRemove('permissions', index)}
            editMode={editMode.profile}
            placeholder="Add permission (e.g., user.read, course.write)"
            colorClass="bg-blue-100 text-blue-800"
            showIcon={Lock}
          />

          <ArrayField
            label="System Flags"
            items={formData.flags}
            onAdd={(value:any) => handleArrayAdd('flags', value)}
            onRemove={(index:number) => handleArrayRemove('flags', index)}
            editMode={editMode.profile}
            placeholder="Add system flag"
            colorClass="bg-red-100 text-red-800"
            showIcon={AlertCircle}
          />

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Internal Notes</h3>
            <FormField2
              label="Admin Notes"
              value={formData.notes}
              onChange={(value:any) => handleInputChange('notes', value)}
              editMode={editMode.profile}
              type="textarea"
              placeholder="Internal administrative notes..."
            />
          </div>
        </div>
      </div>
    </div>
  );
};


