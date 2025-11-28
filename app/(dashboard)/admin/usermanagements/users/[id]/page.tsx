import React from 'react';
import AdminUpdateUser from '@/components/AdminUpdateUser';
import { getData } from '@/lib/utils';

export default async function UserPage({ params }: any) {

  const { id } = await params;
  const users: any = await getData('users');
  const user = users.find((user: IUser) => user.uid === id)
  //getUserById(users, id);
  console.log(user)
  if (!user) {
    return <p>User not found</p>;
  }

  console.log(user)
  return (
    <div className='mobileS:w-full mobileS:h-full bg-primary-100 flex justify-start items-start flex-col flex-nowrap'>
      <AdminUpdateUser id={id}  />
    </div>
  );
}
