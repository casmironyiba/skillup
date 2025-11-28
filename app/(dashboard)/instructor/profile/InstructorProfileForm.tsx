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

// Instructor Profile Form Component
export const InstructorProfileForm = ({ editMode, setEditMode, showNotification }:{editMode:any,setEditMode:any,showNotification:any}) => {
  const { userData: authUser, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    // Basic Info
    name: '',
    title: '',
    bio: '',
    phone: '',
    
    // Professional Info
    specializations: [],
    experience: '',
    certifications: [],
    languages: [],
    timeZone: 'UTC',
    
    // Social Links
    linkedinProfile: '',
    personalWebsite: '',
    socialMedia: {}
  });

  useEffect(() => {
    if (authUser?.publicMetadata?.userType === 'instructor') {
      const profile = authUser.publicMetadata?.instructorProfile;
      const metadata = authUser.publicMetadata;
      const unsafe = authUser.unsafeMetadata;

      setFormData({
        name: profile?.name || authUser.name || '',
        title: profile?.title || '',
        bio: metadata?.bio || '',
        phone: metadata?.phone || '',
        specializations: metadata?.specializations || [],
        experience: metadata?.experience || '',
        certifications: metadata?.certifications || [],
        languages: metadata?.languages || ['English'],
        timeZone: metadata?.timeZone || 'UTC',
        linkedinProfile: unsafe?.linkedinProfile || '',
        personalWebsite: unsafe?.personalWebsite || '',
        socialMedia: unsafe?.socialMedia || {}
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
      await instructorService.updateInstructorProfile(authUser.uid, {
        name: formData.name,
        title: formData.title
      });

      await instructorService.updateInstructorMetadata(authUser.uid, {
        bio: formData.bio,
        phone: formData.phone,
        specializations: formData.specializations,
        experience: formData.experience,
        certifications: formData.certifications,
        languages: formData.languages,
        timeZone: formData.timeZone
      });

      await instructorService.updateUnsafeMetadata(authUser.uid, {
        linkedinProfile: formData.linkedinProfile,
        personalWebsite: formData.personalWebsite,
        socialMedia: formData.socialMedia
      });

      setEditMode((prev:any) => ({ ...prev, profile: false }));
      showNotification('Profile updated successfully');
      
      const updatedUser = await instructorService.getUserById(authUser.uid);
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
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
            <User size={24} className="text-blue-600" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Instructor Profile</h2>
            <p className="text-gray-600">Manage your professional information</p>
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
                label="Professional Title"
                value={formData.title}
                onChange={(value:any) => handleInputChange('title', value)}
                editMode={editMode.profile}
                placeholder="e.g., Senior Web Developer, UI/UX Designer"
              />

              <FormField2
                label="Bio / Description"
                value={formData.bio}
                onChange={(value:any) => handleInputChange('bio', value)}
                editMode={editMode.profile}
                type="textarea"
                placeholder="Tell students about yourself, your experience, and teaching style..."
              />

              <FormField2
                label="Contact Phone"
                value={formData.phone}
                onChange={(value:any) => handleInputChange('phone', value)}
                editMode={editMode.profile}
                type="tel"
                placeholder="+1 (555) 123-4567"
              />
            </div>
          </div>

          {/* Social Links */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Social Links</h3>
            
            <div className="space-y-4">
              <FormField2
                label="LinkedIn Profile"
                value={formData.linkedinProfile}
                onChange={(value:any) => handleInputChange('linkedinProfile', value)}
                editMode={editMode.profile}
                type="url"
                placeholder="https://linkedin.com/in/yourprofile"
              />

              <FormField2
                label="Personal Website"
                value={formData.personalWebsite}
                onChange={(value:any) => handleInputChange('personalWebsite', value)}
                editMode={editMode.profile}
                type="url"
                placeholder="https://yourwebsite.com"
              />
            </div>
          </div>
        </div>

        {/* Professional Information */}
        <div className="space-y-6">
          <ArrayField
            label="Specializations"
            items={formData.specializations}
            onAdd={(value:any) => handleArrayAdd('specializations', value)}
            onRemove={(index:number) => handleArrayRemove('specializations', index)}
            editMode={editMode.profile}
            placeholder="Add specialization (e.g., React, Node.js, Python)"
            colorClass="bg-blue-100 text-blue-800"
          />

          <ArrayField
            label="Languages"
            items={formData.languages}
            onAdd={(value:any) => handleArrayAdd('languages', value)}
            onRemove={(index:number) => handleArrayRemove('languages', index)}
            editMode={editMode.profile}
            placeholder="Add language (e.g., English, Spanish, French)"
            colorClass="bg-green-100 text-green-800"
          />

          <ArrayField
            label="Certifications"
            items={formData.certifications}
            onAdd={(value:any) => handleArrayAdd('certifications', value)}
            onRemove={(index:number) => handleArrayRemove('certifications', index)}
            editMode={editMode.profile}
            placeholder="Add certification"
            colorClass="bg-yellow-100 text-yellow-800"
            showIcon={Award}
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Experience</label>
              {editMode.profile ? (
                <select
                  value={formData.experience}
                  onChange={(e) => handleInputChange('experience', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select experience</option>
                  <option value="Less than 1 year">Less than 1 year</option>
                  <option value="1-2 years">1-2 years</option>
                  <option value="3-5 years">3-5 years</option>
                  <option value="5-10 years">5-10 years</option>
                  <option value="10+ years">10+ years</option>
                </select>
              ) : (
                <p className="text-gray-900">{formData.experience || 'Not set'}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Timezone</label>
              {editMode.profile ? (
                <select
                  value={formData.timeZone}
                  onChange={(e) => handleInputChange('timeZone', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">Eastern Time</option>
                  <option value="America/Chicago">Central Time</option>
                  <option value="America/Denver">Mountain Time</option>
                  <option value="America/Los_Angeles">Pacific Time</option>
                  <option value="Europe/London">London</option>
                  <option value="Europe/Paris">Paris</option>
                  <option value="Asia/Tokyo">Tokyo</option>
                </select>
              ) : (
                <p className="text-gray-900">{formData.timeZone || 'UTC'}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};



// Instructor Stats Component
// export const InstructorStatsCard = () => {
//   const { user: authUser } = useAuth();
//   const [recentActivity, setRecentActivity] = useState([]);
//   const [loading, setLoading] = useState(true);
//
//   useEffect(() => {
//     const fetchActivity = async () => {
//       if (authUser?.uid) {
//         try {
//           const activity = await instructorService.getRecentActivity(authUser.uid);
//           setRecentActivity(activity);
//         } catch (error) {
//           console.error('Error fetching recent activity:', error);
//         } finally {
//           setLoading(false);
//         }
//       }
//     };
//
//     fetchActivity();
//   }, [authUser]);
//
//   const profile = authUser?.publicMetadata?.instructorProfile;
//   const metrics = authUser?.privateMetadata?.instructorMetrics;
//
//   const statsCards = [
//     {
//       title: 'Total Students',
//       value: profile?.totalStudents?.toLocaleString() || '0',
//       icon: Users,
//       color: 'bg-blue-500',
//       change: `+${metrics?.newStudents || 0} this month`
//     },
//     {
//       title: 'Total Courses',
//       value: profile?.totalCourses || '0',
//       icon: BookOpen,
//       color: 'bg-green-500',
//       change: `${authUser?.coursesCreated?.length || 0} created`
//     },
//     {
//       title: 'Average Rating',
//       value: profile?.rating || '0.0',
//       icon: Star,
//       color: 'bg-yellow-500',
//       change: `${metrics?.totalReviews || 0} reviews`
//     },
//     {
//       title: 'Monthly Earnings',
//       value: `${metrics?.monthlyEarnings?.toLocaleString() || '0'}`,
//       icon: DollarSign,
//       color: 'bg-purple-500',
//       change: `${metrics?.completionRate || 0}% completion rate`
//     },
//     {
//       title: 'Course Views',
//       value: metrics?.courseViews?.toLocaleString() || '0',
//       icon: Eye,
//       color: 'bg-indigo-500',
//       change: 'Total views'
//     },
//     {
//       title: 'Completion Rate',
//       value: `${metrics?.completionRate || 0}%`,
//       icon: Target,
//       color: 'bg-rose-500',
//       change: 'Student completion'
//     }
//   ];
//
//   return (
//     <div className="space-y-6">
//       {/* Stats Grid */}
//       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//         {statsCards.map((stat, index) => (
//           <div key={index} className="bg-white rounded-2xl shadow-sm p-6">
//             <div className="flex items-center justify-between">
//               <div>
//                 <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
//                 <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
//                 <p className="text-xs text-gray-500 mt-1">{stat.change}</p>
//               </div>
//               <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center`}>
//                 <stat.icon size={24} className="text-white" />
//               </div>
//             </div>
//           </div>
//         ))}
//       </div>
//
//       {/* Recent Activity */}
//       <div className="bg-white rounded-2xl shadow-sm p-6">
//         <div className="flex items-center gap-3 mb-6">
//           <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
//             <Activity size={20} className="text-blue-600" />
//           </div>
//           <div>
//             <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
//             <p className="text-sm text-gray-600">Latest student interactions</p>
//           </div>
//         </div>
//
//         {loading ? (
//           <div className="flex items-center justify-center py-8">
//             <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
//           </div>
//         ) : recentActivity.length > 0 ? (
//           <div className="space-y-4">
//             {recentActivity.map((activity, index) => (
//               <div key={activity.id || index} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
//                 <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
//                   {activity.type === 'enrollment' && <Users size={16} className="text-blue-600" />}
//                   {activity.type === 'completion' && <CheckCircle size={16} className="text-green-600" />}
//                   {activity.type === 'review' && <Star size={16} className="text-yellow-600" />}
//                   {activity.type === 'question' && <BookOpen size={16} className="text-purple-600" />}
//                 </div>
//                 <div className="flex-1">
//                   <p className="font-medium text-gray-900">
//                     {activity.student} {activity.type === 'enrollment' && 'enrolled in'}
//                     {activity.type === 'completion' && 'completed'}
//                     {activity.type === 'review' && 'reviewed'}
//                     {activity.type === 'question' && 'asked a question in'}
//                   </p>
//                   <p className="text-sm text-gray-600">{activity.course}</p>
//                   {activity.rating && (
//                     <div className="flex items-center gap-1 mt-1">
//                       <Star size={12} className="text-yellow-500 fill-current" />
//                       <span className="text-sm text-gray-600">{activity.rating}/5</span>
//                     </div>
//                   )}
//                 </div>
//                 <span className="text-xs text-gray-500">
//                   {activity.time?.toDate?.()?.toLocaleDateString() || 'Recent'}
//                 </span>
//               </div>
//             ))}
//           </div>
//         ) : (
//           <div className="text-center py-8">
//             <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
//               <Activity size={24} className="text-gray-400" />
//             </div>
//             <p className="text-gray-600">No recent activity</p>
//             <p className="text-sm text-gray-500">Activity will appear here as students interact with your courses</p>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// Instructor Payout Form Component
// export const InstructorPayoutForm = ({ editMode, setEditMode, showNotification }) => {
//   const { user: authUser } = useAuth();
//   const [loading, setLoading] = useState(false);
//   const [formData, setFormData] = useState({
//     accountId: '',
//     routingNumber: '',
//     accountNumber: '',
//     minimumPayout: 100,
//     autoPayoutEnabled: false,
//     payoutSchedule: 'monthly',
//     taxId: '',
//     w9OnFile: false,
//     taxCountry: 'US'
//   });
//
//   useEffect(() => {
//     if (authUser?.publicMetadata?.userType === 'instructor') {
//       const payoutSettings = authUser?.privateMetadata?.payoutSettings || {};
//       const taxInfo = authUser?.privateMetadata?.taxInfo || {};
//
//       setFormData({
//         accountId: payoutSettings.accountId || '',
//         routingNumber: payoutSettings.routingNumber || '',
//         accountNumber: payoutSettings.accountNumber || '',
//         minimumPayout: payoutSettings.minimumPayout || 100,
//         autoPayoutEnabled: payoutSettings.autoPayoutEnabled || false,
//         payoutSchedule: payoutSettings.payoutSchedule || 'monthly',
//         taxId: taxInfo.taxId || '',
//         w9OnFile: taxInfo.w9OnFile || false,
//         taxCountry: taxInfo.taxCountry || 'US'
//       });
//     }
//   }, [authUser]);
//
//   const handleSave = async () => {
//     if (!authUser?.uid) return;
//     
//     setLoading(true);
//     try {
//       await instructorService.updatePayoutSettings(authUser.uid, {
//         accountId: formData.accountId,
//         routingNumber: formData.routingNumber,
//         accountNumber: formData.accountNumber,
//         minimumPayout: formData.minimumPayout,
//         autoPayoutEnabled: formData.autoPayoutEnabled,
//         payoutSchedule: formData.payoutSchedule
//       });
//
//       await instructorService.updateTaxInfo(authUser.uid, {
//         taxId: formData.taxId,
//         w9OnFile: formData.w9OnFile,
//         taxCountry: formData.taxCountry
//       });
//
//       setEditMode(prev => ({ ...prev, payout: false }));
//       showNotification('Payout settings updated successfully');
//     } catch (error) {
//       console.error('Error updating payout settings:', error);
//       showNotification('Failed to update payout settings', 'error');
//     } finally {
//       setLoading(false);
//     }
//   };
//
//   return (
//     <div className="bg-white rounded-2xl shadow-sm p-6">
//       <div className="flex items-center justify-between mb-6">
//         <div className="flex items-center gap-3">
//           <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
//             <DollarSign size={24} className="text-green-600" />
//           </div>
//           <div>
//             <h2 className="text-2xl font-semibold text-gray-900">Payout Settings</h2>
//             <p className="text-gray-600">Manage your payment and tax information</p>
//           </div>
//         </div>
//         
//         <button
//           onClick={() => {
//             if (editMode.payout) {
//               handleSave();
//             } else {
//               setEditMode(prev => ({ ...prev, payout: true }));
//             }
//           }}
//           disabled={loading}
//           className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
//             editMode.payout
//               ? 'bg-green-600 text-white hover:bg-green-700'
//               : 'bg-blue-600 text-white hover:bg-blue-700'
//           } disabled:opacity-50 disabled:cursor-not-allowed`}
//         >
//           {loading ? (
//             <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
//           ) : editMode.payout ? (
//             <Save size={16} />
//           ) : (
//             <Edit3 size={16} />
//           )}
//           {loading ? 'Saving...' : editMode.payout ? 'Save Changes' : 'Edit Settings'}
//         </button>
//       </div>
//
//       <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
//         {/* Bank Account Info */}
//         <div>
//           <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
//             <Bank size={20} />
//             Bank Account Information
//           </h3>
//           
//           <div className="space-y-4">
//             <FormField
//               label="Account ID / Name"
//               value={formData.accountId}
//               onChange={(value) => setFormData(prev => ({ ...prev, accountId: value }))}
//               editMode={editMode.payout}
//               placeholder="Bank account name or ID"
//             />
//
//             <FormField
//               label="Routing Number"
//               value={formData.routingNumber}
//               onChange={(value) => setFormData(prev => ({ ...prev, routingNumber: value }))}
//               editMode={editMode.payout}
//               placeholder="9-digit routing number"
//             />
//
//             <FormField
//               label="Account Number"
//               value={formData.accountNumber}
//               onChange={(value) => setFormData(prev => ({ ...prev, accountNumber: value }))}
//               editMode={editMode.payout}
//               placeholder="Account number"
//             />
//           </div>
//         </div>
//
//         {/* Payout Preferences */}
//         <div>
//           <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
//             <CreditCard size={20} />
//             Payout Preferences
//           </h3>
//           
//           <div className="space-y-4">
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Payout Amount</label>
//               {editMode.payout ? (
//                 <div className="relative">
//                   <span className="absolute left-3 top-2 text-gray-500">$</span>
//                   <input
//                     type="number"
//                     value={formData.minimumPayout}
//                     onChange={(e) => setFormData(prev => ({ ...prev, minimumPayout: Number(e.target.value) }))}
//                     min={50}
//                     max={1000}
//                     className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
//                   />
//                 </div>
//               ) : (
//                 <p className="text-gray-900">${formData.minimumPayout}</p>
//               )}
//             </div>
//
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">Payout Schedule</label>
//               {editMode.payout ? (
//                 <select
//                   value={formData.payoutSchedule}
//                   onChange={(e) => setFormData(prev => ({ ...prev, payoutSchedule: e.target.value }))}
//                   className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
//                 >
//                   <option value="weekly">Weekly</option>
//                   <option value="monthly">Monthly</option>
//                   <option value="quarterly">Quarterly</option>
//                 </select>
//               ) : (
//                 <p className="text-gray-900 capitalize">{formData.payoutSchedule}</p>
//               )}
//             </div>
//
//             <div>
//               <label className="flex items-center gap-2">
//                 {editMode.payout ? (
//                   <input
//                     type="checkbox"
//                     checked={formData.autoPayoutEnabled}
//                     onChange={(e) => setFormData(prev => ({ ...prev, autoPayoutEnabled: e.target.checked }))}
//                     className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
//                   />
//                 ) : (
//                   <div className={`w-4 h-4 rounded ${formData.autoPayoutEnabled ? 'bg-blue-600' : 'bg-gray-300'}`} />
//                 )}
//                 <span className="text-sm font-medium text-gray-700">Enable automatic payouts</span>
//               </label>
//             </div>
//           </div>
//         </div>
//
//         {/* Tax Information */}
//         <div className="lg:col-span-2">
//           <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
//             <Shield size={20} />
//             Tax Information
//           </h3>
//           
//           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//             <FormField
//               label="Tax ID / SSN"
//               value={formData.taxId}
//               onChange={(value) => setFormData(prev => ({ ...prev, taxId: value }))}
//               editMode={editMode.payout}
//               placeholder="Tax identification number"
//             />
//
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">Tax Country</label>
//               {editMode.payout ? (
//                 <select
//                   value={formData.taxCountry}
//                   onChange={(e) => setFormData(prev => ({ ...prev, taxCountry: e.target.value }))}
//                   className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
//                 >
//                   <option value="US">United States</option>
//                   <option value="CA">Canada</option>
//                   <option value="UK">United Kingdom</option>
//                   <option value="AU">Australia</option>
//                   <option value="DE">Germany</option>
//                   <option value="FR">France</option>
//                 </select>
//               ) : (
//                 <p className="text-gray-900">{formData.taxCountry}</p>
//               )}
//             </div>
//           </div>
//
//           <div className="mt-4">
//             <label className="flex items-center gap-2">
//               {editMode.payout ? (
//                 <input
//                   type="checkbox"
//                   checked={formData.w9OnFile}
//                   onChange={(e) => setFormData(prev => ({ ...prev, w9OnFile: e.target.checked }))}
//                   className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
//                 />
//               ) : (
//                 <div className={`w-4 h-4 rounded ${formData.w9OnFile ? 'bg-blue-600' : 'bg-gray-300'}`} />
//               )}
//               <span className="text-sm font-medium text-gray-700">W-9 form on file</span>
//             </label>
//           </div>
//         </div>
//       </div>
//
//       {/* Security Notice */}
//       <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
//         <div className="flex items-start gap-3">
//           <Shield size={20} className="text-blue-600 mt-0.5" />
//           <div>
//             <h4 className="text-sm font-medium text-blue-900 mb-1">Security Notice</h4>
//             <p className="text-sm text-blue-700">
//               Your payment and tax information is encrypted and stored securely. We never share this information 
//               with third parties except as required for payment processing and tax reporting.
//             </p>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };
