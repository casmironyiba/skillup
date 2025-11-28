'use client'
import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Bell, BookOpen, Search, LogOut, User, Settings, ChevronDown } from 'lucide-react'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { cn, getInitial } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { capitalize } from '@/lib/utils'
import Image from 'next/image'

const NavBar = ({ isCoursePage }: { isCoursePage: boolean }) => {
  const { user, username, name, signOut,userData } = useAuth()
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [notifications, setNotifications] = useState(3) // Mock notification count
  const profileRef = useRef(null)

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: any) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSignOut = async () => {
    try {
      await signOut()
      setIsProfileOpen(false)
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  const displayName = capitalize(user?.displayName) || capitalize(username) || capitalize(name)
  const userInitial = getInitial(user?.displayName || name || username)

  return (
    <nav className="relative bg-white/85 backdrop-blur-xl border-b border-gray-200/60 shadow-sm z-50">
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-50/20 via-transparent to-purple-50/20 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Left Section */}
          <div className="flex items-center space-x-4">
            {/* Sidebar Trigger */}
            <div className="tablet:hidden">
              <SidebarTrigger className="p-2 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300 hover:scale-105" />
            </div>

            {/* Search */}
            <div className="relative group">
              <div className={`transition-all duration-300 ${isSearchFocused ? 'scale-105' : ''
                }`}>
                <Link
                  href="/search"
                  className={cn(
                    "flex items-center space-x-3 px-4 py-2.5 rounded-xl border transition-all duration-300 min-w-[200px] sm:min-w-[280px] group hover:scale-[1.02]",
                    isCoursePage
                      ? "bg-gray-100/80 hover:bg-gray-200/80 border-gray-300/50"
                      : "bg-gray-50/80 hover:bg-gray-100/80 border-gray-200/50",
                    isSearchFocused ? 'ring-2 ring-blue-500/30 border-blue-300' : ''
                  )}
                  scroll={false}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                >
                  <Search className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-colors flex-shrink-0" />
                  <span className="text-gray-600 group-hover:text-gray-800 font-medium">
                    <span className="hidden sm:inline">Search Courses</span>
                    <span className="sm:hidden">Search</span>
                  </span>
                  <div className="ml-auto hidden sm:block">
                    <kbd className="px-2 py-1 text-xs font-medium text-gray-500 bg-white/60 border border-gray-300/50 rounded-md">
                      ⌘K
                    </kbd>
                  </div>
                </Link>
                <BookOpen className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-colors pointer-events-none sm:hidden" />
              </div>
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center space-x-4">

            {/* Notifications */}
            <div className="relative">
              <button className="p-2.5 rounded-xl bg-gray-50/80 hover:bg-gray-100/80 border border-gray-200/50 transition-all duration-300 hover:scale-105 group">
                <Bell className="w-5 h-5 text-gray-600 group-hover:text-blue-600 transition-colors" />
                {notifications > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold rounded-full flex items-center justify-center animate-pulse">
                    {notifications > 9 ? '9+' : notifications}
                  </span>
                )}
              </button>
            </div>

            {/* Authentication Section */}
            {user ? (
              /* Authenticated User */
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center space-x-3 px-3 py-2 rounded-xl bg-gradient-to-r from-blue-50/80 to-purple-50/80 hover:from-blue-100/80 hover:to-purple-100/80 border border-blue-200/60 transition-all duration-300 hover:scale-105 group"
                >
                  {/* User Avatar */}
                  <div className="relative">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm shadow-md">
                      {user?.photoURL ? (
                        <img
                          // width={32}
                          // height={32}
                          src={user?.photoURL}
                          alt="Profile"
                          className="w-8 h-8 rounded-full object-cover"
                        />
                      ) : (
                        userInitial
                      )}
                    </div>
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                  </div>

                  {/* Username */}
                  <div className="hidden sm:flex items-center space-x-1">
                    <span className="font-medium text-gray-700 group-hover:text-gray-900 transition-colors">
                      {displayName}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${isProfileOpen ? 'rotate-180' : ''
                      }`} />
                  </div>
                </button>

                {/* Profile Dropdown */}
                {isProfileOpen && (
                  <div className="absolute right-0 mt-3 w-64 bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200/60 py-2 z-50 transform origin-top-right animate-in fade-in-0 zoom-in-95 duration-200">

                    {/* User Info Header */}
                    <div className="px-4 py-3 border-b border-gray-100/80">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold shadow-md">
                          {user?.photoURL ? (
                            <Image
                              src={user.photoURL}
                              alt="Profile"
                              width={40}
                              height={40}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                          ) : (
                            username?.charAt(0).toUpperCase() || 'U'
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{displayName}</p>
                          <p className="text-sm text-gray-500">{user?.email}</p>
                        </div>
                      </div>
                    </div>

                    {/* Menu Items */}
                    <div className="py-2">
                      <Link
                        href={`/${userData.publicMetadata.userType}/settings`}
                        className="flex items-center px-4 py-2.5 text-gray-700 hover:bg-gray-50/80 hover:text-gray-900 transition-all duration-200 group"
                        onClick={() => setIsProfileOpen(false)}
                      >
                        <User className="w-4 h-4 mr-3 text-gray-500 group-hover:text-blue-500 transition-colors" />
                        <span className="font-medium">Profile Settings</span>
                      </Link>

                      <Link
                        href="/dashboard"
                        className="flex items-center px-4 py-2.5 text-gray-700 hover:bg-gray-50/80 hover:text-gray-900 transition-all duration-200 group"
                        onClick={() => setIsProfileOpen(false)}
                      >
                        <Settings className="w-4 h-4 mr-3 text-gray-500 group-hover:text-blue-500 transition-colors" />
                        <span className="font-medium">Dashboard</span>
                      </Link>

                      <div className="border-t border-gray-100/80 mt-2 pt-2">
                        <button
                          onClick={handleSignOut}
                          className="w-full flex items-center px-4 py-2.5 text-red-600 hover:bg-red-50/80 hover:text-red-700 transition-all duration-200 group rounded-lg mx-2"
                        >
                          <LogOut className="w-4 h-4 mr-3 group-hover:translate-x-1 transition-transform" />
                          <span className="font-medium">Sign Out</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Guest User - Login/Signup */
              <div className="flex items-center space-x-3">
                <Link
                  href="/signin/email"
                  className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium transition-all duration-300 hover:bg-gray-50/60 rounded-xl"
                  scroll={false}
                >
                  Log in
                </Link>
                <Link
                  href="/signup/email"
                  className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold rounded-xl transition-all duration-300 hover:scale-105 hover:shadow-lg shadow-blue-500/25"
                  scroll={false}
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}

export default NavBar
