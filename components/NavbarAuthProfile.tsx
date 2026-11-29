'use client';

import React from 'react';
import Image, { type ImageLoaderProps } from 'next/image';
import Link from 'next/link';
import { User, LogOut, BookOpen, ChevronDown } from 'lucide-react';
import type { IUser, UserRole } from '@/types/user';

interface NavbarAuthProfileProps {
  /** The signed-in user from your own API/session. The Firebase `user` prop is gone: the photo comes from here. */
  userData: IUser;
  /** Optional: defaults to userData.userType. */
  userType?: UserRole | null;
  /** Optional: defaults to the user's username, then name. */
  username?: string | null;
  handleSignOut: () => Promise<void>;
  userInitial: string;
  displayName: string;
  // `| null` matches what useRef<HTMLDivElement>(null) returns in React 19, and still works in React 18
  profileRef: React.RefObject<HTMLDivElement | null>;
  isProfileOpen: boolean;
  setIsProfileOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const BASE_PATH: Record<UserRole, string> = {
  student: '/student',
  instructor: '/instructor',
  admin: '/admin',
};

const cloudinaryAvatar = ({ src, width }: ImageLoaderProps) =>
  src.replace('/upload/', `/upload/c_fill,g_face,w_${width},h_${width},q_auto,f_auto/`);

// Cloudinary photos are resized by Cloudinary; other hosts (for example Google) are shown as they are,
// so no remotePatterns are needed in next.config.
function Avatar({ src }: { src: string }) {
  const props = { alt: 'Profile', width: 32, height: 32, className: 'w-8 h-8 rounded-full object-cover' };
  return src.includes('res.cloudinary.com') && src.includes('/upload/') ? (
    <Image {...props} src={src} loader={cloudinaryAvatar} alt='img'/>
  ) : (
    <Image {...props} src={src} unoptimized alt='img'/>
  );
}

const NavbarAuthProfile: React.FC<NavbarAuthProfileProps> = ({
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
  // One source of truth for the role: never fall through to the admin links for an unknown role
  const role: UserRole = userType ?? userData.userType;
  const base = BASE_PATH[role];
  const shownName = username ?? userData.username ?? userData.name ?? displayName;

  const toggleProfile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsProfileOpen((open) => !open);
  };

  const signOut = () => {
    setIsProfileOpen(false);
    void handleSignOut();
  };

  return (
    <div className="relative animate-[fadeIn_0.5s_ease-out]" ref={profileRef as any}>
      <button
        onClick={toggleProfile}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isProfileOpen}
        className={`flex items-center space-x-3 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-50 to-purple-50 hover:from-blue-100 hover:to-purple-100 border border-blue-200/50 transition-all duration-300 hover:scale-105 active:scale-95 group ${
          isProfileOpen ? 'ring-2 ring-blue-300/50 scale-95' : ''
        }`}
      >
        <div
          className={`w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-medium text-sm transition-all duration-300 group-hover:scale-110 ${
            isProfileOpen ? 'rotate-6 scale-110' : 'group-hover:rotate-6'
          }`}
        >
          {userData.photoURL ? <Avatar src={userData.photoURL} /> : userInitial}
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
        role="menu"
        className={`absolute right-0 mt-3 w-60 bg-white/95 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-200/50 overflow-hidden z-50 transition-all duration-300 ease-out origin-top-right ${
          isProfileOpen
            ? 'opacity-100 scale-100 translate-y-0 visible'
            : 'opacity-0 scale-95 -translate-y-2 invisible'
        }`}
      >
        <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-blue-50/50 to-purple-50/50">
          <p className="font-medium text-gray-900 flex items-center justify-start gap-2">
            <span className="text-blue-600 text-sm font-semibold">Welcome</span>
            <span className="text-gray-800">{shownName}</span>
          </p>
          <p className="text-xs text-gray-500 mt-1 capitalize">{role}</p>
        </div>

        <div className="py-2">
          <Link
            href={`${base}/settings`}
            role="menuitem"
            className="flex items-center px-4 py-2.5 text-gray-700 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 hover:text-gray-900 transition-all duration-200 group"
            onClick={() => setIsProfileOpen(false)}
          >
            <User className="w-4 h-4 mr-3 transition-all duration-200 group-hover:scale-110 group-hover:text-blue-600" />
            <span className="transition-transform duration-200 group-hover:translate-x-1">Profile Settings</span>
          </Link>

          <Link
            href={`${base}/courses`}
            role="menuitem"
            className="flex items-center px-4 py-2.5 text-gray-700 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 hover:text-gray-900 transition-all duration-200 group"
            onClick={() => setIsProfileOpen(false)}
          >
            <BookOpen className="w-4 h-4 mr-3 transition-all duration-200 group-hover:scale-110 group-hover:text-purple-600" />
            <span className="transition-transform duration-200 group-hover:translate-x-1">My Courses</span>
          </Link>

          <div className="border-t border-gray-100 my-2" />

          <button
            onClick={signOut}
            type="button"
            role="menuitem"
            className="w-full flex items-center px-4 py-2.5 text-red-600 hover:bg-red-50 hover:text-red-700 transition-all duration-200 group"
          >
            <LogOut className="w-4 h-4 mr-3 transition-all duration-200 group-hover:scale-110 group-hover:-translate-x-1" />
            <span className="transition-transform duration-200 group-hover:translate-x-1">Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default NavbarAuthProfile;

