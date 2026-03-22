"use client";
import { useAuth } from "@/context/AuthContext";
import { auth } from "@/lib/firebase-services/firebaseConfig";
import NotificationBell from "@/components/NotificationBell";
import { signOut } from "firebase/auth";
import { Bell, BookOpen, User, LogOut, Search, Menu, X, ChevronDown } from "lucide-react";
import Link from "next/link";
import React, { useState, useEffect, useRef } from "react";
import NavbarAuthProfile from "./NavbarAuthProfile";

const NonDashboardNavbar = () => {
  const { user, loading, userData, username, userType } = useAuth();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  // Compute derived values
  const userInitial = username?.charAt(0).toUpperCase() || user?.displayName?.charAt(0).toUpperCase() || 'U';
  const displayName = user?.displayName || username || 'User';

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile menu when clicking outside
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  const handleSignOut = async () => {
    await signOut(auth);
    setIsProfileOpen(false);
  };

  const toggleMobileMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <>
      <nav className={`sticky top-0 bg-white/80 backdrop-blur-xl border-b border-gray-200/50 z-50 transition-all duration-500 ${
        isScrolled ? 'shadow-lg' : 'shadow-sm'
      }`}>
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-blue-50/30 to-purple-50/30 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* Left Section - Brand & Search */}
            <div className="flex items-center space-x-6">
              {/* Brand */}
              <Link
                href="/"
                className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent hover:from-blue-700 hover:to-purple-700 transition-all duration-300 hover:scale-105 active:scale-95 animate-[fadeInLeft_0.6s_ease-out]"
                scroll={false}
              >
                Techlinage
              </Link>

              {/* Desktop Search */}
              <div className="hidden md:block animate-[fadeInDown_0.7s_ease-out]">
                <div className={`relative group transition-all duration-300 ${
                  isSearchFocused ? 'scale-105' : ''
                }`}>
                  <Link
                    href="/search"
                    className={`flex items-center space-x-3 px-4 py-2.5 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300 min-w-[280px] group active:scale-95 ${
                      isSearchFocused ? 'ring-2 ring-blue-500/30 border-blue-300' : ''
                    }`}
                    scroll={false}
                    onFocus={() => setIsSearchFocused(true)}
                    onBlur={() => setIsSearchFocused(false)}
                  >
                    <Search className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-all duration-300 group-hover:scale-110 group-active:scale-90" />
                    <span className="text-gray-600 group-hover:text-gray-800 font-medium transition-colors duration-200">
                      Search courses...
                    </span>
                    <div className="ml-auto">
                      <kbd className="hidden sm:inline-block px-2 py-1 text-xs font-medium text-gray-500 bg-white/60 border border-gray-300/50 rounded-md transition-all duration-200 group-hover:bg-white group-hover:border-gray-400">
                        ⌘K
                      </kbd>
                    </div>
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Section - Actions & Auth */}
            <div className="flex items-center space-x-4 animate-[fadeInRight_0.6s_ease-out]">

              {/* Mobile Search Button */}
              <Link
                href="/search"
                className="md:hidden p-2.5 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300 hover:scale-110 active:scale-90"
                scroll={false}
              >
                <Search className="w-5 h-5 text-gray-600 transition-transform duration-200" />
              </Link>

              {/* Notifications */}
              <div className="animate-[fadeIn_0.8s_ease-out]">
                <NotificationBell />
              </div>

              {/* Authentication Section */}
              {loading ? (
                <div className="flex items-center space-x-3">
                  <div className="w-20 h-9 bg-gray-200/60 rounded-lg animate-pulse" />
                  <div className="w-20 h-9 bg-gray-200/60 rounded-lg animate-pulse" />
                </div>
              ) : user ? (
                /* Authenticated User */
                <NavbarAuthProfile 
                  user={user}
                  userData={userData}
                  username={username}
                  handleSignOut={handleSignOut}
                  userInitial={userInitial}
                  displayName={displayName}
                  profileRef={profileRef}
                  isProfileOpen={isProfileOpen}
                  setIsProfileOpen={setIsProfileOpen}
                />
              ) : (
                /* Guest User - Login/Signup */
                <div className="flex items-center space-x-3 animate-[fadeIn_0.5s_ease-out]">
                  <Link
                    href="/signin/email"
                    className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium transition-all duration-200 hover:bg-gray-50/60 rounded-lg hover:scale-105 active:scale-95"
                    scroll={false}
                  >
                    Log in
                  </Link>
                  <Link
                    href="/signup/email"
                    className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium rounded-xl transition-all duration-300 hover:scale-105 hover:shadow-lg shadow-blue-500/25 active:scale-95"
                    scroll={false}
                  >
                    Sign up
                  </Link>
                </div>
              )}

              {/* Mobile Menu Button */}
              <button
                onClick={toggleMobileMenu}
                type="button"
                className="md:hidden p-2.5 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300 hover:scale-110 active:scale-90"
              >
                <div className={`transition-transform duration-300 ${isMobileMenuOpen ? 'rotate-90' : 'rotate-0'}`}>
                  {isMobileMenuOpen ? (
                    <X className="w-5 h-5 text-gray-600" />
                  ) : (
                    <Menu className="w-5 h-5 text-gray-600" />
                  )}
                </div>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300 animate-[fadeIn_0.3s_ease-out]"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Menu */}
      <div 
        className={`md:hidden fixed top-[4.5rem] left-0 right-0 mx-4 bg-white/95 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-200/50 z-40 transition-all duration-300 ease-out origin-top ${
          isMobileMenuOpen 
            ? 'opacity-100 scale-100 translate-y-0 visible' 
            : 'opacity-0 scale-95 -translate-y-4 invisible'
        }`}
      >
        <div className="px-4 py-4 space-y-2">
          <Link
            href="/search"
            className="flex items-center space-x-3 px-4 py-3 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 transition-all duration-200 hover:scale-[1.02] active:scale-95 group"
            scroll={false}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <Search className="w-5 h-5 text-gray-600 transition-transform duration-200 group-hover:scale-110" />
            <span className="font-medium text-gray-700">Search Courses</span>
          </Link>

          {user && (
            <Link
              href={userType === 'student' ? '/student/courses' : userType === 'instructor' ? '/instructor/courses' : '/admin/courses'}
              className="flex items-center space-x-3 px-4 py-3 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 transition-all duration-200 hover:scale-[1.02] active:scale-95 group"
              scroll={false}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <BookOpen className="w-5 h-5 text-gray-600 transition-transform duration-200 group-hover:scale-110" />
              <span className="font-medium text-gray-700">My Courses</span>
            </Link>
          )}

          {!user && (
            <>
              <Link
                href="/signin/email"
                className="block px-4 py-3 text-gray-700 hover:text-gray-900 font-medium transition-all duration-200 rounded-xl hover:bg-gray-50/80 hover:scale-[1.02] active:scale-95"
                scroll={false}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Log in
              </Link>
              <Link
                href="/signup/email"
                className="block px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium rounded-xl text-center transition-all duration-300 hover:scale-[1.02] hover:shadow-lg active:scale-95"
                scroll={false}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Custom Animations */}
      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes fadeInLeft {
          from {
            opacity: 0;
            transform: translateX(-20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes fadeInRight {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes fadeInDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </>
  );
};

export default NonDashboardNavbar;

// "use client";
// import { useAuth } from "@/context/AuthContext";
// import { auth } from "@/lib/firebase-services/firebaseConfig";
// import Notifications from "@/components/Notifications";
// import { signOut } from "firebase/auth";
// import { Bell, BookOpen, User, LogOut, Search, Menu, X, ChevronDown } from "lucide-react";
// import Link from "next/link";
// import React, { useState, useEffect, useRef } from "react";
// import NavbarAuthProfile from "./NavbarAuthProfile";
//
// const NonDashboardNavbar = () => {
//   const { user, loading,userData, username, userType } = useAuth();
//   const [isProfileOpen, setIsProfileOpen] = useState(false);
//   const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
//   const [isSearchFocused, setIsSearchFocused] = useState(false);
//   const [isScrolled, setIsScrolled] = useState(false);
//   const profileRef = useRef<HTMLDivElement>(null);
//
//   // Handle scroll effect
//   useEffect(() => {
//     const handleScroll = () => {
//       setIsScrolled(window.scrollY > 10);
//     };
//
//     window.addEventListener('scroll', handleScroll);
//     return () => window.removeEventListener('scroll', handleScroll);
//   }, []);
//
//   // Close profile dropdown when clicking outside
//   useEffect(() => {
//     const handleClickOutside = (event: MouseEvent) => {
//       if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
//         setIsProfileOpen(false);
//       }
//     };
//
//     document.addEventListener('mousedown', handleClickOutside);
//     return () => document.removeEventListener('mousedown', handleClickOutside);
//   }, []);
//
//   // Close mobile menu when clicking outside
//   useEffect(() => {
//     if (isMobileMenuOpen) {
//       document.body.style.overflow = 'hidden';
//     } else {
//       document.body.style.overflow = 'unset';
//     }
//     return () => {
//       document.body.style.overflow = 'unset';
//     };
//   }, [isMobileMenuOpen]);
//
//   const handleSignOut = async () => {
//     await signOut(auth);
//     setIsProfileOpen(false);
//   };
//
//   const toggleProfile = (e: React.MouseEvent) => {
//     e.stopPropagation();
//     setIsProfileOpen(!isProfileOpen);
//   };
//
//   const toggleMobileMenu = (e: React.MouseEvent) => {
//     e.stopPropagation();
//     setIsMobileMenuOpen(!isMobileMenuOpen);
//   };
//
//   return (
//     <>
//       <nav className={`sticky top-0 bg-white/80 backdrop-blur-xl border-b border-gray-200/50 z-50 transition-all duration-500 ${
//         isScrolled ? 'shadow-lg' : 'shadow-sm'
//       }`}>
//         {/* Gradient overlay */}
//         <div className="absolute inset-0  bg-gradient-to-r from-blue-50/30 to-purple-50/30 pointer-events-none" />
//
//         <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//           <div className="flex items-center justify-between h-16">
//
//             {/* Left Section - Brand & Search */}
//             <div className="flex items-center space-x-6">
//               {/* Brand */}
//               <Link
//                 href="/"
//                 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent hover:from-blue-700 hover:to-purple-700 transition-all duration-300 hover:scale-105 active:scale-95 animate-[fadeInLeft_0.6s_ease-out]"
//                 scroll={false}
//               >
//                 Techlinage
//               </Link>
//
//               {/* Desktop Search */}
//               <div className="hidden md:block animate-[fadeInDown_0.7s_ease-out]">
//                 <div className={`relative group transition-all duration-300 ${
//                   isSearchFocused ? 'scale-105' : ''
//                 }`}>
//                   <Link
//                     href="/search"
//                     className={`flex items-center space-x-3 px-4 py-2.5 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300 min-w-[280px] group active:scale-95 ${
//                       isSearchFocused ? 'ring-2 ring-blue-500/30 border-blue-300' : ''
//                     }`}
//                     scroll={false}
//                     onFocus={() => setIsSearchFocused(true)}
//                     onBlur={() => setIsSearchFocused(false)}
//                   >
//                     <Search className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-all duration-300 group-hover:scale-110 group-active:scale-90" />
//                     <span className="text-gray-600 group-hover:text-gray-800 font-medium transition-colors duration-200">
//                       Search courses...
//                     </span>
//                     <div className="ml-auto">
//                       <kbd className="hidden sm:inline-block px-2 py-1 text-xs font-medium text-gray-500 bg-white/60 border border-gray-300/50 rounded-md transition-all duration-200 group-hover:bg-white group-hover:border-gray-400">
//                         ⌘K
//                       </kbd>
//                     </div>
//                   </Link>
//                 </div>
//               </div>
//             </div>
//
//             {/* Right Section - Actions & Auth */}
//             <div className="w-[250px] flex items-center justify-around animate-[fadeInRight_0.6s_ease-out]">
//
//               {/* Mobile Search Button */}
//               <Link
//                 href="/search"
//                 className="md:hidden p-2.5 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300 hover:scale-110 active:scale-90"
//                 scroll={false}
//               >
//                 <Search className="w-5 h-5 text-gray-600 transition-transform duration-200" />
//               </Link>
//
//               {/* Notifications */}
//               <div className="animate-[fadeIn_0.8s_ease-out]">
//                 <Notifications />
//               </div>
//
//               {/* Authentication Section */}
//               {loading ? (
//                 <div className="flex items-center space-x-3">
//                   <div className="w-20 h-9 bg-gray-200/60 rounded-lg animate-pulse" />
//                   <div className="w-20 h-9 bg-gray-200/60 rounded-lg animate-pulse" />
//                 </div>
//               ) : user ? (
//                 /* Authenticated User */
//
//               <NavbarAuthProfile 
//                 user={user}
//                 userData={userData}
//                 username={username}
//                 handleSignOut={handleSignOut}
//                 userInitial={userInitial}
//                 displayName={displayName}
//                 profileRef={profileRef}
//                 isProfileOpen={isProfileOpen}
//                 setIsProfileOpen={setIsProfileOpen}
//
//               />
//
//               ) : (
//                 /* Guest User - Login/Signup */
//                 <div className="flex items-center space-x-3 animate-[fadeIn_0.5s_ease-out]">
//                   <Link
//                     href="/signin/email"
//                     className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium transition-all duration-200 hover:bg-gray-50/60 rounded-lg hover:scale-105 active:scale-95"
//                     scroll={false}
//                   >
//                     Log in
//                   </Link>
//                   <Link
//                     href="/signup/email"
//                     className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium rounded-xl transition-all duration-300 hover:scale-105 hover:shadow-lg shadow-blue-500/25 active:scale-95"
//                     scroll={false}
//                   >
//                     Sign up
//                   </Link>
//                 </div>
//               )}
//
//               {/* Mobile Menu Button */}
//               <button
//                 onClick={toggleMobileMenu}
//                 type="button"
//                 className="md:hidden p-2.5 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300 hover:scale-110 active:scale-90"
//               >
//                 <div className={`transition-transform duration-300 ${isMobileMenuOpen ? 'rotate-90' : 'rotate-0'}`}>
//                   {isMobileMenuOpen ? (
//                     <X className="w-5 h-5 text-gray-600" />
//                   ) : (
//                     <Menu className="w-5 h-5 text-gray-600" />
//                   )}
//                 </div>
//               </button>
//             </div>
//           </div>
//         </div>
//       </nav>
//
//       {/* Mobile Menu Overlay */}
//       {isMobileMenuOpen && (
//         <div 
//           className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300 animate-[fadeIn_0.3s_ease-out]"
//           onClick={() => setIsMobileMenuOpen(false)}
//         />
//       )}
//
//       {/* Mobile Menu */}
//       <div 
//         className={`md:hidden fixed top-[4.5rem] left-0 right-0 mx-4 bg-white/95 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-200/50 z-40 transition-all duration-300 ease-out origin-top ${
//           isMobileMenuOpen 
//             ? 'opacity-100 scale-100 translate-y-0 visible' 
//             : 'opacity-0 scale-95 -translate-y-4 invisible'
//         }`}
//       >
//         <div className="px-4 py-4 space-y-2">
//           <Link
//             href="/search"
//             className="flex items-center space-x-3 px-4 py-3 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 transition-all duration-200 hover:scale-[1.02] active:scale-95 group"
//             scroll={false}
//             onClick={() => setIsMobileMenuOpen(false)}
//           >
//             <Search className="w-5 h-5 text-gray-600 transition-transform duration-200 group-hover:scale-110" />
//             <span className="font-medium text-gray-700">Search Courses</span>
//           </Link>
//
//           {user && (
//             <Link
//               href={userType === 'student' ? '/student/courses' : userType === 'instructor' ? '/instructor/courses' : '/admin/courses'}
//               className="flex items-center space-x-3 px-4 py-3 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 transition-all duration-200 hover:scale-[1.02] active:scale-95 group"
//               scroll={false}
//               onClick={() => setIsMobileMenuOpen(false)}
//             >
//               <BookOpen className="w-5 h-5 text-gray-600 transition-transform duration-200 group-hover:scale-110" />
//               <span className="font-medium text-gray-700">My Courses</span>
//             </Link>
//           )}
//
//           {!user && (
//             <>
//               <Link
//                 href="/signin/email"
//                 className="block px-4 py-3 text-gray-700 hover:text-gray-900 font-medium transition-all duration-200 rounded-xl hover:bg-gray-50/80 hover:scale-[1.02] active:scale-95"
//                 scroll={false}
//                 onClick={() => setIsMobileMenuOpen(false)}
//               >
//                 Log in
//               </Link>
//               <Link
//                 href="/signup/email"
//                 className="block px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium rounded-xl text-center transition-all duration-300 hover:scale-[1.02] hover:shadow-lg active:scale-95"
//                 scroll={false}
//                 onClick={() => setIsMobileMenuOpen(false)}
//               >
//                 Sign up
//               </Link>
//             </>
//           )}
//         </div>
//       </div>
//
//       {/* Custom Animations */}
//       <style jsx>{`
//         @keyframes fadeIn {
//           from {
//             opacity: 0;
//           }
//           to {
//             opacity: 1;
//           }
//         }
//
//         @keyframes fadeInLeft {
//           from {
//             opacity: 0;
//             transform: translateX(-20px);
//           }
//           to {
//             opacity: 1;
//             transform: translateX(0);
//           }
//         }
//
//         @keyframes fadeInRight {
//           from {
//             opacity: 0;
//             transform: translateX(20px);
//           }
//           to {
//             opacity: 1;
//             transform: translateX(0);
//           }
//         }
//
//         @keyframes fadeInDown {
//           from {
//             opacity: 0;
//             transform: translateY(-10px);
//           }
//           to {
//             opacity: 1;
//             transform: translateY(0);
//           }
//         }
//       `}</style>
//     </>
//   );
// };
//
// export default NonDashboardNavbar;
//
//
