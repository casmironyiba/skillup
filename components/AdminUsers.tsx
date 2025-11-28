import React, { FC, useEffect, useState, useTransition } from 'react'
// import styles from './userspageContent.module.scss'
import Link from 'next/link'
import { deleteUser } from '@/actions/user';
import { updateData } from '@/lib/utils';
import Linker from './ui/linker';

interface Props {
  filteredUsers: IUser[];
  setFilteredUsers: React.Dispatch<React.SetStateAction<IUser[]>>
};

const AdminUsers: FC<Props> = ({ filteredUsers, setFilteredUsers }) => {

  const [isPending, startTransition] = useTransition();
  console.log(filteredUsers)
  const handleDelete = async (userID: string) => {
    if (confirm('Are you sure you want to delete this user?')) {
      startTransition(async () => {
        const response = await deleteUser(userID);
        if (response.success) {
          alert(response.message);
          await updateData(setFilteredUsers)
        } else {
          alert(response.message);
        }
      });
    }
  };

  return (
    <div className="w-full h-full flex justify-between items-center flex-col ">

      <Linker href='/admin/adduser' className='text-red-500'>Add User</Linker>
      <table className='mobileS:w-[100%] mobileS:h-[300px] laptop:text-[1rem] bg-inherit text-[0.7rem] mobileS:min-h[100px] mobileS:max-h-[100%] text-primary-50'>
        <thead className='h-[50px] center bg-gray-500'>
          <tr className=''>
            <td className='mobileS:h-[40px] mobileS:p-1 laptop:w-[10%] laptop:h-[50px]'>Name</td>
            <td className='h-[40px] p-1 '>Username</td>
            <td className='h-[40px] p-1 '>Email</td>
            <td className='h-[40px] p-1 '>Create At</td>
            <td className='h-[40px] p-1 '>Role</td>
            <td className='h-[40px] p-1 '>Action</td>
          </tr>
        </thead>

        <tbody className='h-[100px] p-1 center mobileS:text-[0.4rem] mobileM:text-[0.6rem] laptop:text-[1rem] mobileL:text-[0.8rem]'>
          {filteredUsers?.length > 0 ? (
            filteredUsers.map((user: any) => (
              <tr className='' key={user.id}>
                <td className='h-[40px] p-1 '>{user.name}</td>
                <td className='h-[40px] p-1 '>{user.username}</td>
                <td className='h-[40px] p-1 '>{user.email.length > 10 ? user.email.substr(-12) : user.email}</td>
                <td className='h-[40px] p-1 '>22-04-2024</td>
                <td className='h-[40px] p-1 '>{user.role}</td>
                <td className='h-[40px] p-1 '>
                  <div className='flex gap-1 w-[100%] h-[100%] justify-around items-center flex-row flex-nowrap'>
                    <Link href={`/admin/users/${user.id}`} className=''>
                      View
                    </Link>
                    <button
                      className='outline-none border-none bg-red-500 laptop:w-[100%] laptop:h-[100%] laptop:text-[0.8rem]'
                      onClick={() => {
                        handleDelete(user.id)

                        console.log(user.id)
                      }}
                      disabled={isPending}
                    >
                      {isPending ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </td>
              </tr>

            ))
          ) : (
            <p>No users found.</p>
          )}
        </tbody>
      </table>
    </div>
  )
};

export default AdminUsers; 
