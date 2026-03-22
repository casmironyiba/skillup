'use client'
import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Bell, BookOpen, Search, LogOut, User, Settings, ChevronDown } from 'lucide-react'
import { SidebarTrigger } from '@/components/ui/sidebar'
import NotificationBell from "@/components/NotificationBell";
import { cn, getInitial } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { capitalize } from '@/lib/utils'
// import Image from 'next/image'
import NavbarAuthProfile from './NavbarAuthProfile'

const NavBar = ({ isCoursePage }: { isCoursePage: boolean }) => {
  const { user, username, name, signOut, userData,userType } = useAuth()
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
            <div className="animate-[fadeIn_0.8s_ease-out]">
              <NotificationBell />
            </div>

            {/* Authentication Section */}
            {user ? (
              /* Authenticated User */
              <NavbarAuthProfile
                user={user}
                userType={userType}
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
