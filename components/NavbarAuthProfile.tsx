import React from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { User, LogOut, BookOpen, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { IAdminUser, IInstructorUser, IStudentUser } from '@/types/user';

interface NavbarAuthProfileProps {
  user: FirebaseUser;
  userData: IStudentUser|IInstructorUser|IAdminUser;
  userType:string|null;
  username: string | null;
  handleSignOut: () => Promise<void>;
  userInitial: string;
  displayName: string;
  profileRef: React.RefObject<HTMLDivElement>;
  isProfileOpen: boolean;
  setIsProfileOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const NavbarAuthProfile: React.FC<NavbarAuthProfileProps> = ({
  user,
  userData,
  userType,
  username,
  handleSignOut,
  userInitial,
  displayName,
  profileRef,
  isProfileOpen,
  setIsProfileOpen,
}) => {
  const toggleProfile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsProfileOpen(!isProfileOpen);
  };

  // const userType = userType || 'student';
  console.log(userType)

  return (
    <div className="relative animate-[fadeIn_0.5s_ease-out]" ref={profileRef}>
      <button
        onClick={toggleProfile}
        type="button"
        className={`flex items-center space-x-3 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-50 to-purple-50 hover:from-blue-100 hover:to-purple-100 border border-blue-200/50 transition-all duration-300 hover:scale-105 active:scale-95 group ${
          isProfileOpen ? 'ring-2 ring-blue-300/50 scale-95' : ''
        }`}
      >
        <div
          className={`w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-medium text-sm transition-all duration-300 group-hover:scale-110 ${
            isProfileOpen ? 'rotate-6 scale-110' : 'group-hover:rotate-6'
          }`}
        >
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt="Profile"
              className="w-8 h-8 rounded-full object-cover"
            />
          ) : (
            userInitial
          )}
        </div>
        <span className="hidden sm:block font-medium text-gray-700 group-hover:text-gray-900 transition-colors duration-200">
          {displayName}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-gray-500 transition-transform duration-300 ${
            isProfileOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Profile Dropdown */}
      <div
        className={`absolute right-0 mt-3 w-60 bg-red-200 bg-white/95 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-200/50 overflow-hidden z-50 transition-all duration-300 ease-out origin-top-right ${
          isProfileOpen
            ? 'opacity-100 scale-100 translate-y-0 visible'
            : 'opacity-0 scale-95 -translate-y-2 invisible'
        }`}
      >
        <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-blue-50/50 to-purple-50/50">
          <p className="font-medium text-gray-900 flex items-center justify-start gap-2">
            <span className="text-blue-600 text-sm font-semibold">Welcome</span>
            <span className="text-gray-800">{username}</span>
          </p>
          <p className="text-xs text-gray-500 mt-1 capitalize">
            {userType || 'User'}
          </p>
        </div>

        <div className="py-2">
          <Link
            href={
              userType === 'student'
                ? '/student/settings'
                : userType === 'instructor'
                ? '/instructor/settings'
                : '/admin/settings'
            }
            className="flex items-center px-4 py-2.5 text-gray-700 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 hover:text-gray-900 transition-all duration-200 group"
            onClick={() => setIsProfileOpen(false)}
          >
            <User className="w-4 h-4 mr-3 transition-all duration-200 group-hover:scale-110 group-hover:text-blue-600" />
            <span className="transition-transform duration-200 group-hover:translate-x-1">
              Profile Settings
            </span>
          </Link>

          <Link
            href={
              userType === 'student'
                ? '/student/courses'
                : userType === 'instructor'
                ? '/instructor/courses'
                : '/admin/courses'
            }
            className="flex items-center px-4 py-2.5 text-gray-700 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 hover:text-gray-900 transition-all duration-200 group"
            onClick={() => setIsProfileOpen(false)}
          >
            <BookOpen className="w-4 h-4 mr-3 transition-all duration-200 group-hover:scale-110 group-hover:text-purple-600" />
            <span className="transition-transform duration-200 group-hover:translate-x-1">
              My Courses
            </span>
          </Link>

          <div className="border-t border-gray-100 my-2" />

          <button
            onClick={handleSignOut}
            type="button"
            className="w-full flex items-center px-4 py-2.5 text-red-600 hover:bg-red-50 hover:text-red-700 transition-all duration-200 group"
          >
            <LogOut className="w-4 h-4 mr-3 transition-all duration-200 group-hover:scale-110 group-hover:-translate-x-1" />
            <span className="transition-transform duration-200 group-hover:translate-x-1">
              Sign Out
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default NavbarAuthProfile;

