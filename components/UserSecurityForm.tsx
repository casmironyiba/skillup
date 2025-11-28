import { AlertTriangle, Edit3, Save, Trash2, Lock } from "lucide-react";
import { FC, useState } from "react";

interface Props {
  showNotification: (message: string, type?: string) => void;
  setShowDeleteModal: React.Dispatch<React.SetStateAction<boolean>>
}
const UserSecurityForm: FC<Props> = ({ showNotification, setShowDeleteModal }) => {

  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
  const [showPasswordFields, setShowPasswordFields] = useState(false);

  const handlePasswordChange = () => {
    if (passwords.new !== passwords.confirm) {
      showNotification('New passwords do not match', 'error');
      return;
    }
    // Mock password change
    setPasswords({ current: '', new: '', confirm: '' });
    setShowPasswordFields(false);
    showNotification('Password updated successfully!');
  };

  return (
    <div className="space-y-6">
      {/* Password Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center">
              <Lock size={20} className="text-white" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Password & Security</h2>
          </div>
          <button
            onClick={() => setShowPasswordFields(!showPasswordFields)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
          >
            <Edit3 size={16} />
            Change Password
          </button>
        </div>

        {showPasswordFields && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Current Password</label>
              <div className="relative">
                <input
                  type="password"
                  value={passwords.current}
                  onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  placeholder="Enter current password"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
                <input
                  type="password"
                  value={passwords.new}
                  onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  placeholder="Enter new password"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
                <input
                  type="password"
                  value={passwords.confirm}
                  onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  placeholder="Confirm new password"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={handlePasswordChange}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all shadow-lg shadow-blue-500/25"
              >
                <Save size={16} />
                Update Password
              </button>
              <button
                onClick={() => {
                  setShowPasswordFields(false);
                  setPasswords({ current: '', new: '', confirm: '' });
                }}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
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
          onClick={() => setShowDeleteModal(true)}
          className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all shadow-lg shadow-red-500/25"
        >
          <Trash2 size={16} />
          Delete Account
        </button>
      </div>
    </div>
  );
}

export default UserSecurityForm

// 'use client';
//
// import React, { useState } from 'react';
// import { reauthenticateWithCredential, EmailAuthProvider, updatePassword, deleteUser } from 'firebase/auth';
// import { useAuth } from "@/context/AuthContext";
//
// export default function SecurityPage() {
//   const { user } = useAuth();
//
//   const [oldPassword, setOldPassword] = useState('');
//   const [newPassword, setNewPassword] = useState('');
//   const [status, setStatus] = useState('');
//   const [showDeleteWarning, setShowDeleteWarning] = useState(false);
//
//   const handleChangePassword = async () => {
//     if (!user || !user.email) return;
//
//     try {
//       // Reauthenticate user
//       const credential = EmailAuthProvider.credential(user.email, oldPassword);
//       await reauthenticateWithCredential(user, credential);
//
//       // Then update password
//       await updatePassword(user, newPassword);
//       setStatus('✅ Password updated!');
//       setOldPassword('');
//       setNewPassword('');
//     } catch (err: any) {
//       setStatus(`❌ ${err.message}`);
//     }
//   };
//
//   const handleDeleteAccount = async () => {
//     if (!user) return;
//
//     try {
//       await deleteUser(user);
//       alert('Account deleted successfully.');
//     } catch (err: any) {
//       alert(`Error: ${err.message}`);
//     }
//   };
//
//   return (
//     <div className="w-full h-[400px] p-2">
//       <h1 className="text-2xl font-bold  flex justify-center items-center mt-5 mb-5 ">Security Settings</h1>
//
//       {/* Change Password */}
//       <div className="h-[200px] bg-white p-4 rounded-md shadow space-y-4">
//         <h2 className="text-lg font-semibold ">Change Password</h2>
//         <div className=' h-[150px] w-[600px] p-2 flex justify-around items-left flex-col'>
//           <div className='h-[50px] flex justify-around items-center '>
//             <input
//               type="password"
//               placeholder="Current password"
//               className="w-[230px] border p-2 rounded text-black"
//               value={oldPassword}
//               onChange={(e) => setOldPassword(e.target.value)}
//             />
//             <input
//               type="password"
//               placeholder="New password"
//               className="w-[230px] border p-2 rounded text-black"
//               value={newPassword}
//               onChange={(e) => setNewPassword(e.target.value)}
//             />
//
//           </div>
//           <button
//             onClick={handleChangePassword}
//             className="bg-blue-600 text-white px-4 py-3 rounded-md mt-2"
//           >
//             Update Password
//           </button>
//           {status && <p className="text-sm text-gray-700 mt-2">{status}</p>}
//         </div>
//       </div>
//       {/* Delete Account */}
//       <div className="h-[120px] space-y-2 shadow mt-5">
//         <h2 className="text-lg font-semibold text-red-600">Delete my account</h2>
//         <button
//           onClick={() => setShowDeleteWarning(true)}
//           className="bg-red-600 text-white px-4 py-2 rounded"
//         >
//           Delete My Account
//         </button>
//       </div>
//
//       {/* Delete Confirmation Modal */}
//       {showDeleteWarning && (
//         <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
//           <div className="bg-white p-6 rounded-lg shadow-md relative w-full max-w-md">
//             {/* Close (X) button */}
//             <button
//               onClick={() => setShowDeleteWarning(false)}
//               className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
//             >
//               ❌
//             </button>
//
//             <h3 className="text-lg font-bold text-red-600 mb-4">Confirm Deletion</h3>
//             <p className="text-sm text-gray-700 mb-6">
//               Are you sure you want to delete your account? This action is irreversible.
//             </p>
//
//             <div className="flex justify-end gap-4">
//               <button
//                 onClick={() => setShowDeleteWarning(false)}
//                 className="px-4 py-2 rounded border"
//               >
//                 Cancel
//               </button>
//               <button
//                 onClick={handleDeleteAccount}
//                 className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700"
//               >
//                 Proceed
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }
//

