'use client'

import { usePathname } from 'next/navigation'
import React from 'react'
import {
  BookOpen,
  Briefcase,
  DollarSign,
  LogOut,
  PanelLeft,
  Settings,
  User,
} from 'lucide-react'
import Loading from '../../Loader'
import Image from 'next/image'
import Link from 'next/link'
import styles from './appSidebar.module.scss' // Import SCSS Module
import { useAuth } from '@/context/AuthContext'
import useSidebar from '@/hooks/useSidebar'
import SidebarHeader from '../../sidebar/SidebarHeader'
import Sidebar from '../../sidebar/Sidebar'
import SidebarFooter from '../../sidebar/SidebarFooter'
import SidebarContent from '../../sidebar/SidebarContent'
import SidebarMenu from '../../sidebar/SidebarMenu'
import SidebarMenuItem from '../../sidebar/SidebarMenuItem'
import  SidebarMenuButton  from '../../sidebar/SidebarMenuButton'
import Logo, { LogoIcon } from '../../Logo'
import getSidebarLinks from '@/lib/helpers/getSidebarLinks'
import { cn } from '@/lib/utils'

const AppSidebar = () => {
  const { user, role, loading } = useAuth()
  const pathname = usePathname()
  const { toggleSidebar } = useSidebar()

  if (loading) return <Loading />
  if (!user) return <div>User not found</div>

  const currentNavLinks = getSidebarLinks(role)
  console.log(currentNavLinks);

  // const userType = (role as 'student' | 'instructor') || 'student'
  // const currentNavLinks = navLinks[userType]

  return (
    <Sidebar
      collapsible='icon'
      style={{ height: '100vh' }}
      className="bg-customgreys-primarybg border-none shadow-lg"
    >
      <SidebarHeader >
        <SidebarMenu className="app-sidebar__menu">
          <SidebarMenuItem>
            <SidebarMenuButton
              size='lg'
              onClick={toggleSidebar}
              className="group hover:bg-customgreys-secondarybg"
            >
              <div className="app-sidebar__logo-container group">
                <div className="app-sidebar__logo-wrapper">
                  <Image
                    src="/logo.svg"
                    alt="logo"
                    width={25}
                    height={20}
                    className="app-sidebar__logo"
                  />
                  <p className="app-sidebar__title">EDROH</p>

                </div>
                <PanelLeft className="app-sidebar__collapse-icon" />
              </div>

            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarMenu className="app-sidebar__nav-menu">
          {currentNavLinks.map((link) => {
            const isActive = pathname.startsWith(link.href)
            return (
              <SidebarMenuItem
                key={link.href}
                className={cn(
                  "app-sidebar__nav-item",
                  isActive && "bg-gray-800"
                )}
              >
                <SidebarMenuButton
                  asChild
                  size="lg"
                  className={cn(
                    "app-sidebar__nav-button",
                    !isActive && "text-customgreys-dirtyGrey"
                  )}
                >
                  <Link
                    href={link.href}
                    className="app-sidebar__nav-link"
                    scroll={false}
                  >

                    <link.icon
                      className={isActive ? "text-white-50" : "text-gray-500"}
                    />

                    <span
                      className={cn(
                        "app-sidebar__nav-text",
                        isActive ? "text-white-50" : "text-gray-500"
                      )}
                    >
                      {link.label}
                    </span>
                  </Link>
                </SidebarMenuButton>
                {isActive && <div className={styles.activeIndicator} />}
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <button onClick={() => { }} className="app-sidebar__signout">
                <LogOut className="mr-2 h-6 w-6" />
                <span>Sign out</span>
              </button>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

export default AppSidebar
