"use client";
import { useAuth } from "@/context/AuthContext";
import { auth } from "@/lib/firebase-services/firebaseConfig";
// import { auth } from "firebase-admin";
import { signOut } from "firebase/auth";
import { Bell, BookOpen, User, LogOut, Search, Menu, X } from "lucide-react";
import Link from "next/link";
import React, { useState, useEffect, useRef } from "react";

const NonDashboardNavbar = () => {

  const {user,loading,username,userType} = useAuth()
  // comst {} = use
  // const { user, loading, signOut } = auth();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const profileRef = useRef(null);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event:any) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    await signOut(auth);
    setIsProfileOpen(false);
  };

  return (
    <nav className="relative bg-white/80 backdrop-blur-xl border-b border-gray-200/50 shadow-sm z-50">
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-50/30 to-purple-50/30 pointer-events-none" />
      
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Left Section - Brand & Search */}
          <div className="flex items-center space-x-6">
            {/* Brand */}
            <Link 
              href="/" 
              className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent hover:from-blue-700 hover:to-purple-700 transition-all duration-300"
              scroll={false}
            >
              EdRoh
            </Link>

            {/* Desktop Search */}
            <div className="hidden md:block">
              <div className={`relative group transition-all duration-300 ${
                isSearchFocused ? 'scale-105' : ''
              }`}>
                <Link
                  href="/search"
                  className={`flex items-center space-x-3 px-4 py-2.5 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300 min-w-[280px] group ${
                    isSearchFocused ? 'ring-2 ring-blue-500/30 border-blue-300' : ''
                  }`}
                  scroll={false}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                >
                  <Search className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-colors" />
                  <span className="text-gray-600 group-hover:text-gray-800 font-medium">
                    Search courses...
                  </span>
                  <div className="ml-auto">
                    <kbd className="hidden sm:inline-block px-2 py-1 text-xs font-medium text-gray-500 bg-white/60 border border-gray-300/50 rounded-md">
                      ⌘K
                    </kbd>
                  </div>
                </Link>
              </div>
            </div>
          </div>

          {/* Right Section - Actions & Auth */}
          <div className="flex items-center space-x-4">
            
            {/* Mobile Search Button */}
            <Link
              href="/search"
              className="md:hidden p-2.5 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300 hover:scale-105"
              scroll={false}
            >
              <Search className="w-5 h-5 text-gray-600" />
            </Link>

            {/* Notifications */}
            <div className="relative">
              <button className="p-2.5 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300 hover:scale-105 group">
                <Bell className="w-5 h-5 text-gray-600 group-hover:text-blue-600 transition-colors" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-gradient-to-r from-red-500 to-pink-500 rounded-full animate-pulse" />
              </button>
            </div>

            {/* Authentication Section */}
            {loading ? (
              <div className="flex items-center space-x-3">
                <div className="w-20 h-9 bg-gray-200/60 rounded-lg animate-pulse" />
                <div className="w-20 h-9 bg-gray-200/60 rounded-lg animate-pulse" />
              </div>
            ) : user ? (
              /* Authenticated User */
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center space-x-3 px-3 py-2 rounded-xl bg-gradient-to-r from-blue-50 to-purple-50 hover:from-blue-100 hover:to-purple-100 border border-blue-200/50 transition-all duration-300 hover:scale-105 group"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-medium text-sm">
                    {user.photoURL ? (
                      <img src={user.photoURL} alt="Profile" className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      username?.charAt(0).toUpperCase() || 'U'
                    )}
                  </div>
                  <span className="hidden sm:block font-medium text-gray-700 group-hover:text-gray-900">
                    {user.displayName || username}
                  </span>
                </button>

                {/* Profile Dropdown */}
                {isProfileOpen && (
                  <div className="absolute right-0 mt-3 w-56 bg-red/90 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-200/50 py-2 z-50">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="font-medium text-gray-900">{username}</p>
                      <p className="text-sm text-gray-500">{user.email}</p>
                    </div>
                    
                    <Link
                      href= {userType === 'student' ? '/student/settings' :userType==='instructor'? '/instructor/settings': '/admin/settings'}
                      className="flex items-center px-4 py-2.5 text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                      onClick={() => setIsProfileOpen(false)}
                    >
                      <User className="w-4 h-4 mr-3" />
                      Profile Settings
                    </Link>
                    
                    <button
                      onClick={handleSignOut}
                      className="w-full flex items-center px-4 py-2.5 text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors"
                    >
                      <LogOut className="w-4 h-4 mr-3" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Guest User - Login/Signup */
              <div className="flex items-center space-x-3">
                <Link
                  href="/signin/email"
                  className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium transition-colors hover:bg-gray-50/60 rounded-lg"
                  scroll={false}
                >
                  Log in
                </Link>
                <Link
                  href="/signup/email"
                  className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium rounded-xl transition-all duration-300 hover:scale-105 hover:shadow-lg shadow-blue-500/25"
                  scroll={false}
                >
                  Sign up
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2.5 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300"
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5 text-gray-600" />
              ) : (
                <Menu className="w-5 h-5 text-gray-600" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden absolute top-full left-0 right-0 mt-2 mx-4 bg-white/90 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-200/50 py-4 z-40">
            <div className="px-4 space-y-3">
              <Link
                href="/search"
                className="flex items-center space-x-3 px-4 py-3 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 transition-colors"
                scroll={false}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <BookOpen className="w-5 h-5 text-gray-600" />
                <span className="font-medium text-gray-700">Search Courses</span>
              </Link>
              
              {!user && (
                <>
                  <Link
                    href="/signin/email"
                    className="block px-4 py-3 text-gray-700 hover:text-gray-900 font-medium transition-colors rounded-xl hover:bg-gray-50/80"
                    scroll={false}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Log in
                  </Link>
                  <Link
                    href="/signup/email"
                    className="block px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium rounded-xl text-center transition-all duration-300"
                    scroll={false}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default NonDashboardNavbar;

// "use client";
// import { Bell, BookOpen } from "lucide-react";
// import Link from "next/link";
// import React from "react";
//
// const NonDashboardNavbar = () => {
//
//   return (
//     <nav className="nondashboard-navbar">
//       <div className="nondashboard-navbar__container">
//         <div className="nondashboard-navbar__search">
//           <Link href="/" className="nondashboard-navbar__brand" scroll={false}>
//             EdRoh
//           </Link>
//           <div className="flex items-center gap-4">
//             <div className="relative group bg-gray-700">
//               <Link
//                 href="/search"
//                 className="nondashboard-navbar__search-input"
//                 scroll={false}
//               >
//                 <span className="hidden sm:inline">Search Courses</span>
//                 <span className="mobileS:hidden ">Search</span>
//               </Link>
//               <BookOpen
//                 className="nondashboard-navbar__search-icon"
//                 size={18}
//               />
//             </div>
//           </div>
//         </div>
//
//         <div className="nondashboard-navbar__actions">
//           <button className="nondashboard-navbar__notification-button">
//             <span className="nondashboard-navbar__notification-indicator"></span>
//             <Bell className="nondashboard-navbar__notification-icon" />
//           </button>
//
//           <div className="nondashboard-navbar__auth-wrapper">
//             <Link
//               href="/signin/email"
//               className="nondashboard-navbar__auth-button--login"
//               scroll={false}
//             >
//               Log in
//             </Link>
//             <Link
//               href="/signup/email"
//               className="nondashboard-navbar__auth-button--signup"
//               scroll={false}
//             >
//               Sign up
//             </Link>
//           </div>
//         </div>
//       </div>
//     </nav>
//   );
// };
//
// export default NonDashboardNavbar;
//
//
