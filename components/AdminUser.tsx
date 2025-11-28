import React, { FC } from 'react'
// import styles from './userpageContent.module.scss';
import UserCard from '@/components/UserCard';


interface Props {
  user: any;
}
const AdminUsers: FC<Props> = ({ user }) => {
  return (
    <div className='mobileS:w-[100%] mobileS:h-[100%] bg-gray-500'>
      <UserCard user={user} />
    </div>
  )
};


export default AdminUsers; 


