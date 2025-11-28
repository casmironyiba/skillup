import { usePathname } from "next/navigation";
import React from "react";
import SidebarContent from '../sidebar/SidebarContent'
  import SidebarFooter from '../sidebar/SidebarFooter'
  import SidebarHeader from '../sidebar/SidebarHeader'
  import SidebarMenu from '../sidebar/SidebarMenu'
  import SidebarMenuButton from '../sidebar/SidebarMenuButton'
  import SidebarMenuItem from '../sidebar/SidebarMenuButton'
  import useSidebar from '@/hooks/useSidebar'
import {
  LogOut,
  PanelLeft,
} from "lucide-react";
import Loading from "../Loader";
import Image from "next/image";
import Link from "next/link";
import navLinks from '../Navlinks'
import styles from './appSidebar.module.scss'
import {useAuth} from "@/context/AuthContext";
import Sidebar from "../sidebar/Sidebar";

const AppSidebar = () => {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const { toggleSidebar } = useSidebar();


  if (loading) return <Loading />;
  if (!user) return <div>User not found</div>;

  const userType =
    (user.publicMetadata.userType as "student" | "teacher") || "student";
  const currentNavLinks = navLinks[userType];

  return (
    <Sidebar
      style={{ height: "100vh" }}
      className={styles.container}
    >
      <SidebarHeader>
        <SidebarMenu className="app-sidebar__menu">
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              onClick={() => toggleSidebar()}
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
            const isActive = pathname.startsWith(link.href);
            return (
              <SidebarMenuItem
                key={link.href}
                className={styles.sidebarMenuItem}
              >
                <SidebarMenuButton
                  asChild
                  size="lg"
                  className={styles.sidebarMenuButton}
                >
                  <Link
                    href={link.href}
                    className={styles.sidebarNavlink}
                    scroll={false}
                  >
                    <link.icon
                      className={styles.icon}
                    />
                    <span
                      className={styles.labelWrapper}
                    >
                      {link.label}
                    </span>
                  </Link>
                </SidebarMenuButton>
                {isActive && <div className={styles.sidebarActiveIndicator} />}
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <button
                className={styles.sidebarSignoutButton}
              >
                <LogOut className={styles.sidebarSignoutIcon} />
                <span>Sign out</span>
              </button>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
