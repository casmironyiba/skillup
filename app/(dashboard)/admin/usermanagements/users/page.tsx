'use client'
import { useEffect, useState } from "react";
import { db } from "@/lib/firebaseConfig";
import { getData } from "@/lib/utils";
import { doc, updateDoc } from "firebase/firestore";
import Link from "next/link";
import { deleteUser } from "@/actions/user";
import { Search, ToggleLeft, ToggleRight, Trash2, User, UserCog, UserPlus } from "lucide-react";
import { TooltipIcon } from "@/components/ui/tooltip";
import Image from 'next/image'

export default function UserManagementPage() {
  const [users, setUsers] = useState<any | null>([]);
  const [search, setSearch] = useState('');

  // NEW:
  const [isOpen, setIsOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>("instructor");

  useEffect(() => {
    (async () => {
      const currentUsers = await getData('users') as IUser[];
      setUsers(currentUsers);
    })();
  }, []);

  const activateToggle = async (id: any, isActive: any) => {
    await updateDoc(doc(db, "users", id), { isActive: !isActive });

    setUsers((prev: any) =>
      prev?.map((u: any) => (u.id === id ? { ...u, isActive: !isActive } : u))
    );
  };

  // NEW promote to arbitrary role
  const promote = async (id: string, newUserType: "instructor" | "admin" | "student") => {
    await updateDoc(doc(db, "users", id), { 'publicMetadata.userType': newUserType });

    setUsers((prev: IUser[] | undefined) =>
      prev?.map((u) => (u.id === id ? { ...u, publicMetadata: { ...u.publicMetadata, userType: newUserType } } : u))
    );
  };

  const handleConfirm = async () => {
    if (selectedId) {
      await promote(selectedId, selectedRole as "instructor" | "admin" | "student");
      setIsOpen(false);
    }
  };

  const handleDelete = async (id: any) => {
    if (confirm("Are you sure you want to delete this user?")) {
      await deleteUser(id);
      setUsers((prev: any) => prev?.filter((u: any) => u.id !== id));
    }
  };

  const filtered: IUser[] = users?.filter((u: IUser) =>
    u.displayName?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.publicMetadata?.userType?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className=" w-full bg-primary-50 ">
      <div className='tablet:w-full tablet:h-[150px] flex justify-around items-center flex-col flex-nowrap bg-light '>
        <div className='tablet:w-full tablet:h-[50px] text-black flex justify-between items-center p-5'>
          <h1 className="text-2xl font-semibold mb-4 flex justify-center items-center pt-2">User Management</h1>
          <Link href='/admin/adduser' className="flex items-center gap-2 text-[1rem] font-bold text-black p-2.5 bg-blue-500 rounded bg-blue-600 hover:bg-blue-700 text-primary-50 shadow-lg ">

            <UserPlus size={18} />
            Add User
          </Link>
        </div>

        <div className='tablet:w-[200px] tablet:h-[40px] bg-primary-50 mb-2 ml-auto m-3 pl-2 rounded-md flex justify-around items-center flex-nowrap shadow-custom'>
          <Search size={17} className='text-black font-bold' />
          <input
            className="border w-[85%] h-full font-medium text-black  border-none outline-none rounded-lg text-left text-[1rem]"
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <table className="min-w-full table-fixed ">
        <thead className='h-[50px] w-full'>
          <tr className="bg-white text-black text-[1.1rem]">
            <th className="px-4 py-2 w-[20%] text-left">Pictures</th>
            <th className="px-4 py-2 w-[20%] text-left">Username</th>
            <th className="px-4 py-2 w-[20%] text-left">Email</th>
            <th className="px-4 py-2 w-[20%] text-left">Role</th>
            <th className="px-4 py-2 w-[20%] text-left">Status</th>
            <th className="px-4 py-2 w-[20%] text-left">Actions</th>
          </tr>
        </thead>


        <tbody className=''>
          {filtered?.map((user: any) => (
            <tr key={user.id} className='text-[1rem] text-blue-500'>

              <td className="px-4 py-2 w-[20%] h-full truncate ">
                <div className='w-[60px] h-[60px] bg-black p-0 rounded-[50%] flex justify-center items-center relative'>
                  {user.photoURL ? <Image fill src={user.photoURL} className='rounded-[50%]' alt='profile picture' /> : <User />}

                </div>
              </td>
              <td className="px-4 py-2 w-[20%] truncate">
                <Link className="text-blue-500 underline " href={`/admin/usermanagements/users/${user.id}`}>
                  {user.username}
                </Link>
              </td>
              <td className="px-4 py-2 w-[20%] truncate">{user.email}</td>
              <td className="px-4 py-2 w-[20%] truncate">{user.publicMetadata.userType}</td>
              <td className="px-4 py-2 w-[20%] truncate">{user.isActive ? "Active" : "Inactive"}</td>
              <td className="px-4 py-2 space-x-2 flex items-center">
                <TooltipIcon label={user.isActive ? "Deactivate" : "Activate"}>
                  <button
                    onClick={() => activateToggle(user.id, user.isActive)}
                    className="text-blue-500 hover:text-blue-700"
                  >
                    {user.isActive ? <ToggleLeft size={20} /> : <ToggleRight size={20} />}
                  </button>
                </TooltipIcon>

                <TooltipIcon label="Change Role">
                  <button
                    onClick={() => {
                      setSelectedId(user.id);
                      setSelectedRole(user.publicMetadata.userType || "instructor");
                      setIsOpen(true);
                    }}
                    className="text-green-500 hover:text-green-700"
                  >
                    <UserCog size={20} />
                  </button>
                </TooltipIcon>

                <TooltipIcon label="Delete">
                  <button
                    onClick={() => handleDelete(user.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 size={20} />
                  </button>
                </TooltipIcon>
              </td>
            </tr>
          ))}
        </tbody>
      </table>


      {/* Modal for changing role */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            top: '0',
            left: '0',
            bottom: '0',
            right: '0',
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <div style={{ background: 'white', padding: '20px', borderRadius: '8px', width: '400px', height: '200px', display: 'flex', justifyContent: 'space-around', alignItems: 'center', flexFlow: 'column nowrap', }}>
            <h2 className='w-[80%] text-black text-[1.2rem] border-b border-black pb-3 text-center text-purple-500'>Please kindly select role</h2>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className='w-[200px] h-[30px] text-black'
            >
              <option value="instructor">Instructor</option>
              <option value="admin">Admin</option>
              <option value="student">Student</option>
            </select>

            <div className='w-[50%] flex justify-around items-center flex-row flex-nowrap'>
              <button onClick={handleConfirm} className='bg-red-500 px-4 py-1 rounded-sm text-primary-50'>Confirm</button>
              <button onClick={() => setIsOpen(false)} className='bg-blue-500 px-4 py-1 rounded-sm text-primary-50'>Cancel</button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

//
// 'use client';
//
// import { useEffect, useState } from "react";
// import { collection, getDocs, updateDoc, deleteDoc, doc } from "firebase/firestore";
// import { db } from "@/lib/firebaseConfig";
// import Link from "next/link";
// import { getData } from "@/lib/utils";
//
// export default function UserManagementPage() {
//   const [users, setUsers] = useState<any | null>([]);
//
//   const [search, setSearch] = useState('');
//   // console.log(users)
//
//   useEffect(() => {
//     (async () => {
//       const currentUsers = await getData('users') as IUser[]
//       console.log(currentUsers)
//       setUsers(currentUsers)
//       // const snapshot = await getDocs(collection(db, "users"));
//       // setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
//     })();
//   }, []);
//
//   const activateToggle = async (id: any, isActive: any) => {
//     await updateDoc(doc(db, "users", id), { isActive: !isActive });
//     // console.log()
//     setUsers((prev: any) =>
//       prev?.map((u: any) => (u.id === id ? { ...u, isActive: !isActive } : u))
//
//     );
//
//     // setUsers(users.map((user) => user.id === id ? {...users,isActive:!isActive} : user))
//   };
//
//   const promote = async (id: any) => {
//     await updateDoc(doc(db, "users", id), { role: "instructor" });
//
//     setUsers((prev: any) =>
//       prev.map((u: any) => (u.id === id ? { ...u, role: "instructor" } : u))
//     );
//   };
//
//   const handleDelete = async (id: any) => {
//     if (confirm("Are you sure you want to delete this user?")) {
//       await deleteDoc(doc(db, "users", id));
//       setUsers((prev: any) => prev.filter((u: any) => u.id !== id));
//     }
//   };
//
//   const filtered: IUser[] = users?.filter((u: IUser) =>
//     u.displayName?.toLowerCase().includes(search.toLowerCase()) ||
//     u.email?.toLowerCase().includes(search.toLowerCase()) ||
//     u.publicMetadata.userType?.toLowerCase().includes(search.toLowerCase())
//   );
//
//   return (
//     <div className="p-6">
//       <h1 className="text-2xl font-semibold mb-4">User Management</h1>
//       <input
//         className="border px-2 py-1 mb-4"
//         placeholder="Search by name or email"
//         value={search}
//         onChange={(e) => setSearch(e.target.value)}
//       />
//       <table className="min-w-full table-auto">
//         <thead>
//           <tr className="bg-gray-100">
//             <th className="px-4 py-2">Name</th>
//             <th className="px-4 py-2">Email</th>
//             <th className="px-4 py-2">Role</th>
//             <th className="px-4 py-2">Status</th>
//             <th className="px-4 py-2">Actions</th>
//           </tr>
//         </thead>
//         <tbody>
//           {filtered?.map((user: IUser) => (
//             <tr key={user.id}>
//               <td className="px-4 py-2">
//                 <Link
//                   className="text-blue-500 underline"
//                   href={`/admin/users/${user.id}`}
//                 >
//                   {user.displayName || user.name}
//                 </Link>
//               </td>
//               <td className="px-4 py-2">{user.email}</td>
//               <td className="px-4 py-2">{user.publicMetadata.userType}</td>
//               <td className="px-4 py-2">
//                 {user.isActive ? "Active" : "Inactive"}
//               </td>
//               <td className="px-4 py-2 space-x-2">
//                 <button
//                   onClick={() => activateToggle(user.id, user.isActive)}
//                   className="px-2 py-1 bg-blue-500 text-gray-50 rounded">
//                   {user.isActive ? "Deactivate" : "Activate"}
//                 </button>
//
//                 {user.publicMetadata.userType !== "instructor" && (
//                   <button
//                     onClick={() => promote(user.id)}
//                     className="px-2 py-1 bg-green-500 text-gray-50 rounded">
//                     Promote
//                   </button>)
//                 }
//                 <button
//                   onClick={() => handleDelete(user.id)}
//                   className="px-2 py-1 bg-red-500 text-gray-50 rounded">
//                   Delete
//                 </button>
//               </td>
//             </tr>)
//           )}
//
//         </tbody>
//       </table>
//     </div>
//   )
// }
//
//
// 'use client'
// import React, { useState, useEffect, ChangeEvent } from 'react'
// import { getData } from '@/lib/utils'
// import IUser from '@/types/IUser'
// import Linker from '@/components/ui/linker'
// import AdminUsers from '@/components/AdminUsers'
//
// export default function Page() {
//   const [users, setUsers] = useState<IUser[] | any>(undefined)
//   const [filteredUsers, setFilteredUsers] = useState<IUser[] | any>([])
//   const [error, setError] = useState<string | null>(null)
//   const [loading, setLoading] = useState<boolean>(false)
//
//   useEffect(() => {
//     const fetchUsers = async () => {
//       try {
//         const fetchedUsers = await getData('users')
//         setUsers(fetchedUsers)
//         setFilteredUsers(fetchedUsers)
//         // console.log(users)
//       } catch (error) {
//         console.error('Error fetching users:', error)
//         setError('Error fetching users')
//       }
//     }
//
//     fetchUsers()
//   }, [])
//
//   const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
//     e.preventDefault()
//     const query = e.target.value.toLowerCase()
//     const filteredUsers = users?.filter(
//       (user: IUser) =>
//         user.name?.toLowerCase().includes(query) ||
//         user.username?.toLowerCase().includes(query) ||
//         user.email?.toLowerCase().includes(query),
//     )
//     setFilteredUsers(filteredUsers)
//   }
//
//   if (error) {
//     return <p>{error}</p>
//   }
//
//   return (
//     <div className='mobileS:w-[100%] mobileS:h-[100%] bg-primary-50 flex justify-start items-center flex-col flex-nowrap bg-primary-50 gap-2.5'>
//       <div className='w-[100%] h-[100vh] bg-primary-500 flex justify-center items-center rounded-sm'>
//
//         <AdminUsers
//           filteredUsers={filteredUsers}
//           setFilteredUsers={setFilteredUsers}
//         />
//       </div>
//     </div>
//   )
// }
