import React from 'react';
import Image from 'next/image'

interface UserProps {
  user: IUser;
}

const UserCard: React.FC<UserProps> = ({ user }) => {
  return (
    <div className="w-full h-full bg-primary flex flex-col justify-between items-center p-[5px]">
      <div className="w-full h-[40px] text-center text-white text-[0.8rem]">
        <h1 className=''>User Credentials</h1>
      </div>
      <div className="w-full h-[650px] flex flex-col justify-between items-center flex-wrap">

        <div className="w-[80px] h-[80px] rounded-full">
          <Image src='/images/image4.jpg' alt='user image' className="w-full h-full rounded-full" />
        </div>
      </div>

      <div className="w-full h-[500px] flex flex-row justify-around items-center flex-wrap gap-[20px] text-white text-[0.9rem]">
        <div className="w-full h-[50px] flex justify-center items-center border border-white rounded-[5px]">
          Name: {user?.name}
        </div>

        <div className="w-full h-[50px] flex justify-center items-center border border-white rounded-[5px]">
          {user?.username}
        </div>

        <div className="w-full h-[50px] flex justify-center items-center border border-white rounded-[5px]">
          {user?.email}
        </div>

        <div className="w-full h-[50px] flex justify-center items-center border border-white rounded-[5px]">
          {user?.phone}
        </div>

        <div className="w-full h-[50px] flex justify-center items-center border border-white rounded-[5px]">
          {user?.role}
        </div>

        <div className="w-full h-[50px] flex justify-center items-center border border-white rounded-[5px]">
          {user?.country}
        </div>

        <div className="w-full h-[50px] flex justify-center items-center border border-white rounded-[5px]">
          {user?.role}
        </div>

        <div className="w-full h-[50px] flex justify-center items-center border border-white rounded-[5px]">
          {user?.address}
        </div>
      </div>
    </div >
  );
};

export default UserCard;

