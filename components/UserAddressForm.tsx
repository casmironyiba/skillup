import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase-services/firebaseConfig";
import { IUser } from "@/types/user";
import { User } from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { Edit3, MapPin, Save, X } from "lucide-react";
import { FC, useEffect, useState } from "react";

interface Props {
  user?: IUser | User | null;
  setUser: React.Dispatch<React.SetStateAction<any | null>>;
  editMode: {
    profile: boolean;
    address: boolean;
    security: boolean;
  };
  setEditMode: React.Dispatch<React.SetStateAction<{
    profile: boolean;
    address: boolean;
    security: boolean;
  }>>;
  setNotification?: React.Dispatch<React.SetStateAction<any>>;
  showNotification: (message: string, type?: string) => void;
}

interface AddressData {
  country: string;
  cityState: string;
  postalCode: string;
}

const UserAddressForm: FC<Props> = ({
  user,
  setUser,
  editMode = { profile: false, address: false, security: false }, // Add default value
  setEditMode,
  showNotification
}) => {
  const { user: authUser } = useAuth();
  
  const [addressForm, setAddressForm] = useState<AddressData>({
    country: '',
    cityState: '',
    postalCode: ''
  });

  const [initialData, setInitialData] = useState<AddressData>({
    country: '',
    cityState: '',
    postalCode: ''
  });

  const [saving, setSaving] = useState(false);

  // Handle input changes to prevent the keystroke stopping issue
  const handleInputChange = (field: keyof AddressData, value: string) => {
    setAddressForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Fetch user address data from Firestore
  useEffect(() => {
    if (!authUser) return;
    
    const fetchAddressData = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'users', authUser.uid));
        if (docSnap.exists()) {
          const data = docSnap.data();
          const publicMeta = data.publicMetadata || {};
          
          const addressData: AddressData = {
            country: publicMeta.country || '',
            cityState: publicMeta.cityState || '',
            postalCode: publicMeta.postalCode || ''
          };

          setAddressForm(addressData);
          setInitialData(addressData);
        }
      } catch (error) {
        console.error('Error fetching address data:', error);
        showNotification('Failed to load address data', 'error');
      }
    };

    fetchAddressData();
  }, [authUser, showNotification]);

  const handleAddressSave = async () => {
    if (!authUser) {
      showNotification('User not authenticated', 'error');
      return;
    }

    setSaving(true);

    try {
      const userRef = doc(db, 'users', authUser.uid);
      const userSnap = await getDoc(userRef);
      const existingData = userSnap.data();

      await updateDoc(userRef, {
        publicMetadata: {
          ...existingData?.publicMetadata,
          country: addressForm.country,
          cityState: addressForm.cityState,
          postalCode: addressForm.postalCode,
        }
      });

      // Update local user state
      if (user && setUser) {
        setUser({ 
          ...user, 
          country: addressForm.country,
          cityState: addressForm.cityState,
          postalCode: addressForm.postalCode
        });
      }

      // Update initial data to reflect saved changes
      setInitialData(addressForm);
      
      // Exit edit mode
      setEditMode({ ...editMode, address: false });
      
      showNotification('Address updated successfully!', 'success');
    } catch (error) {
      console.error('Error updating address:', error);
      showNotification('Failed to update address', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    // Reset form to initial data
    setAddressForm(initialData);
    setEditMode({ ...editMode, address: false });
  };

  const handleEdit = () => {
    setEditMode({ ...editMode, address: !editMode.address });
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
            <MapPin size={20} className="text-white" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900">Address Information</h2>
        </div>
        <button
          onClick={editMode?.address ? handleCancel : handleEdit}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
          disabled={saving}
        >
          {editMode?.address ? <X size={16} /> : <Edit3 size={16} />}
          {editMode?.address ? 'Cancel' : 'Edit'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
          <input
            type="text"
            value={addressForm.country || ''}
            onChange={(e) => handleInputChange('country', e.target.value)}
            disabled={!editMode?.address}
            className={`w-full px-4 py-3 rounded-lg border transition-colors ${
              editMode?.address
                ? 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                : 'border-gray-200 bg-gray-50'
            }`}
            placeholder="Enter your country"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">City/State</label>
          <input
            type="text"
            value={addressForm.cityState || ''}
            onChange={(e) => handleInputChange('cityState', e.target.value)}
            disabled={!editMode?.address}
            className={`w-full px-4 py-3 rounded-lg border transition-colors ${
              editMode?.address
                ? 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                : 'border-gray-200 bg-gray-50'
            }`}
            placeholder="Enter your city/state"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Postal Code</label>
          <input
            type="text"
            value={addressForm.postalCode || ''}
            onChange={(e) => handleInputChange('postalCode', e.target.value)}
            disabled={!editMode?.address}
            className={`w-full px-4 py-3 rounded-lg border transition-colors ${
              editMode?.address
                ? 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                : 'border-gray-200 bg-gray-50'
            }`}
            placeholder="Enter postal code"
          />
        </div>
      </div>

      {editMode?.address && (
        <div className="flex justify-end mt-6">
          <button
            onClick={handleAddressSave}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-lg shadow-green-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save size={16} />
            {saving ? 'Saving...' : 'Save Address'}
          </button>
        </div>
      )}
    </div>
  );
};

export default UserAddressForm;

// import { useAuth } from "@/context/AuthContext";
// import { db } from "@/lib/firebase-services/firebaseConfig";
// import { IUser } from "@/types/user";
// import { User } from "firebase/auth";
// import { doc, getDoc, updateDoc } from "firebase/firestore";
// import { Edit3, MapPin, Save, X } from "lucide-react";
// import { FC, useEffect, useState } from "react";
//
// interface Props {
//   user?: IUser | User | null;
//   setUser: React.Dispatch<React.SetStateAction<any | null>>;
//   editMode: {
//     profile: boolean;
//     address: boolean;
//     security: boolean;
//   };
//   setEditMode: React.Dispatch<React.SetStateAction<{
//     profile: boolean;
//     address: boolean;
//     security: boolean;
//   }>>;
//   setNotification?: React.Dispatch<React.SetStateAction<any>>;
//   showNotification: (message: string, type?: string) => void;
// }
//
// interface AddressData {
//   country: string;
//   cityState: string;
//   postalCode: string;
// }
//
// const UserAddressForm: FC<Props> = ({
//   user,
//   setUser,
//   editMode = { profile: false, address: false, security: false }, // Add default value
//   setEditMode,
//   showNotification
// }) => {
//   const { user: authUser } = useAuth();
//   
//   const [addressForm, setAddressForm] = useState<AddressData>({
//     country: '',
//     cityState: '',
//     postalCode: ''
//   });
//
//   const [initialData, setInitialData] = useState<AddressData>({
//     country: '',
//     cityState: '',
//     postalCode: ''
//   });
//
//   const [saving, setSaving] = useState(false);
//
//   // Fetch user address data from Firestore
//   useEffect(() => {
//     if (!authUser) return;
//     
//     const fetchAddressData = async () => {
//       try {
//         const docSnap = await getDoc(doc(db, 'users', authUser.uid));
//         if (docSnap.exists()) {
//           const data = docSnap.data();
//           const publicMeta = data.publicMetadata || {};
//           
//           const addressData: AddressData = {
//             country: publicMeta.country || '',
//             cityState: publicMeta.cityState || '',
//             postalCode: publicMeta.postalCode || ''
//           };
//
//           setAddressForm(addressData);
//           setInitialData(addressData);
//         }
//       } catch (error) {
//         console.error('Error fetching address data:', error);
//         showNotification('Failed to load address data', 'error');
//       }
//     };
//
//     fetchAddressData();
//   }, [authUser, showNotification]);
//
//   const handleAddressSave = async () => {
//     if (!authUser) {
//       showNotification('User not authenticated', 'error');
//       return;
//     }
//
//     setSaving(true);
//
//     try {
//       const userRef = doc(db, 'users', authUser.uid);
//       const userSnap = await getDoc(userRef);
//       const existingData = userSnap.data();
//
//       await updateDoc(userRef, {
//         publicMetadata: {
//           ...existingData?.publicMetadata,
//           country: addressForm.country,
//           cityState: addressForm.cityState,
//           postalCode: addressForm.postalCode,
//         }
//       });
//
//       // Update local user state
//       if (user && setUser) {
//         setUser({ 
//           ...user, 
//           country: addressForm.country,
//           cityState: addressForm.cityState,
//           postalCode: addressForm.postalCode
//         });
//       }
//
//       // Update initial data to reflect saved changes
//       setInitialData(addressForm);
//       
//       // Exit edit mode
//       setEditMode({ ...editMode, address: false });
//       
//       showNotification('Address updated successfully!', 'success');
//     } catch (error) {
//       console.error('Error updating address:', error);
//       showNotification('Failed to update address', 'error');
//     } finally {
//       setSaving(false);
//     }
//   };
//
//   const handleCancel = () => {
//     // Reset form to initial data
//     setAddressForm(initialData);
//     setEditMode({ ...editMode, address: false });
//   };
//
//   const handleEdit = () => {
//     setEditMode({ ...editMode, address: !editMode.address });
//   };
//
//   return (
//     <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
//       <div className="flex items-center justify-between mb-6">
//         <div className="flex items-center gap-3">
//           <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
//             <MapPin size={20} className="text-white" />
//           </div>
//           <h2 className="text-xl font-semibold text-gray-900">Address Information</h2>
//         </div>
//         <button
//           onClick={editMode?.address ? handleCancel : handleEdit}
//           className="flex items-center gap-2 px-4 py-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
//           disabled={saving}
//         >
//           {editMode?.address ? <X size={16} /> : <Edit3 size={16} />}
//           {editMode?.address ? 'Cancel' : 'Edit'}
//         </button>
//       </div>
//
//       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//         <div>
//           <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
//           <input
//             type="text"
//             value={addressForm.country || ''}
//             onChange={(e) => handleInputChange('country', e.target.value)}
//             disabled={!editMode?.address}
//             className={`w-full px-4 py-3 rounded-lg border transition-colors ${
//               editMode?.address
//                 ? 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
//                 : 'border-gray-200 bg-gray-50'
//             }`}
//             placeholder="Enter your country"
//           />
//         </div>
//
//         <div>
//           <label className="block text-sm font-medium text-gray-700 mb-2">City/State</label>
//           <input
//             type="text"
//             value={addressForm.cityState || ''}
//             onChange={(e) => handleInputChange('cityState', e.target.value)}
//             disabled={!editMode?.address}
//             className={`w-full px-4 py-3 rounded-lg border transition-colors ${
//               editMode?.address
//                 ? 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
//                 : 'border-gray-200 bg-gray-50'
//             }`}
//             placeholder="Enter your city/state"
//           />
//         </div>
//
//         <div>
//           <label className="block text-sm font-medium text-gray-700 mb-2">Postal Code</label>
//           <input
//             type="text"
//             value={addressForm.postalCode || ''}
//             onChange={(e) => handleInputChange('postalCode', e.target.value)}
//             disabled={!editMode?.address}
//             className={`w-full px-4 py-3 rounded-lg border transition-colors ${
//               editMode?.address
//                 ? 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
//                 : 'border-gray-200 bg-gray-50'
//             }`}
//             placeholder="Enter postal code"
//           />
//         </div>
//       </div>
//
//       {editMode?.address && (
//         <div className="flex justify-end mt-6">
//           <button
//             onClick={handleAddressSave}
//             disabled={saving}
//             className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-lg shadow-green-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
//           >
//             <Save size={16} />
//             {saving ? 'Saving...' : 'Save Address'}
//           </button>
//         </div>
//       )}
//     </div>
//   );
// };
//
// export default UserAddressForm;


// 'use client'
//
// import { useState, useEffect } from 'react'
// import { useAuth } from '@/context/AuthContext'
// import { doc, getDoc, updateDoc } from 'firebase/firestore'
// import { db } from '@/lib/firebase-services/firebaseConfig'
//
// type PublicMetadata = {
//   country?: string
//   cityState?: string
//   postalCode?: string
// }
//
// export default function AddressForm() {
//   const { user } = useAuth()
//   const [editMode, setEditMode] = useState(false)
//   const [saving, setSaving] = useState(false)
//
//   const [country, setCountry] = useState('')
//   const [cityState, setCityState] = useState('')
//   const [postalCode, setPostalCode] = useState('')
//
//   const [initialData, setInitialData] = useState<PublicMetadata>({})
//
//   useEffect(() => {
//     if (!user) return
//     const fetchData = async () => {
//       const docSnap = await getDoc(doc(db, 'users', user.uid))
//       if (docSnap.exists()) {
//         const data = docSnap.data()
//         setCountry(data.country || '')
//         setCityState(data.cityState || '')
//         setPostalCode(data.postalCode || '')
//         setInitialData(data)
//       }
//     }
//     fetchData()
//   }, [user])
//
//   const handleSave = async () => {
//     if (!user) return
//     setSaving(true)
//
//     try {
//       const userRef = doc(db, 'users', user.uid)
//       const userSnap = await getDoc(userRef)
//       const existingData = userSnap.data()
//
//       await updateDoc(doc(db, 'users', user.uid), {
//         publicMetadata: {
//           ...existingData?.publicMetadata,
//           country,
//           cityState,
//           postalCode,
//         }
//       })
//
//       setEditMode(false)
//       alert('Address updated!')
//     } catch (err) {
//       console.error('Error updating address:', err)
//       alert('Failed to update address')
//     } finally {
//       setSaving(false)
//     }
//   }
//
//
//   const handleCancel = () => {
//     setCountry(initialData.country || '')
//     setCityState(initialData.cityState || '')
//     setPostalCode(initialData.postalCode || '')
//     setEditMode(false)
//   }
//
//   useEffect(() => {
//     if (!user) return
//     const fetchData = async () => {
//       const docSnap = await getDoc(doc(db, 'users', user.uid))
//       if (docSnap.exists()) {
//         const data = docSnap.data()
//         const publicMeta: PublicMetadata = data.publicMetadata || {}
//
//         setCountry(publicMeta.country || '')
//         setCityState(publicMeta.cityState || '')
//         setPostalCode(publicMeta.postalCode || '')
//         setInitialData(publicMeta)
//       }
//     }
//     fetchData()
//   }, [user])
//
//   return (
//     <div className="bg-white p-6 mt-6 rounded-md shadow space-y-4 w-full text-black">
//       <div className="flex items-center justify-between">
//         <h3 className="font-semibold">Address</h3>
//         <button
//           onClick={() => (editMode ? handleCancel() : setEditMode(true))}
//           className="text-sm text-blue-600 hover:underline"
//         >
//           {editMode ? 'Cancel' : 'Edit ✎'}
//         </button>
//       </div>
//
//       <div className="grid grid-cols-2 gap-4">
//         <div>
//           <label className="block text-sm">Country</label>
//           <input
//             className="w-full border rounded px-2 py-1"
//             value={country}
//             onChange={(e) => setCountry(e.target.value)}
//             disabled={!editMode}
//           />
//         </div>
//         <div>
//           <label className="block text-sm">City/State</label>
//           <input
//             className="w-full border rounded px-2 py-1"
//             value={cityState}
//             onChange={(e) => setCityState(e.target.value)}
//             disabled={!editMode}
//           />
//         </div>
//         <div>
//           <label classname="block text-sm">postal code</label>
//           <input
//             classname="w-full border rounded px-2 py-1"
//             value={postalcode}
//             onchange={(e) => setpostalcode(e.target.value)}
//             disabled={!editmode}
//           />
//         </div>
//       </div>
//
//       {editmode && (
//         <button
//           onclick={handlesave}
//           disabled={saving}
//           classname="bg-blue-600 text-white px-6 py-2 mt-4 rounded hover:bg-blue-700 disabled:opacity-50"
//         >
//           {saving ? 'saving...' : 'save changes'}
//         </button>
//       )}
//     </div>
//   )
// }
