import { BookOpen, Briefcase, DollarSign, Settings, User } from 'lucide-react'

const navLinks = {
  admin: [
    { icon: BookOpen, label: 'Courses', href: '/admin/courses' },
    { icon: DollarSign, label: 'Billing', href: '/admin/billing' },
    { icon: User, label: 'Profile', href: '/admin/profile' },
    { icon: Settings, label: 'Settings', href: '/admin/settings' },
  ],
  instructor: [
    { icon: BookOpen, label: 'Courses', href: '/instructor/courses' },
    { icon: DollarSign, label: 'Billing', href: '/instructor/billing' },
    { icon: User, label: 'Profile', href: '/instructor/profile' },
    { icon: Settings, label: 'Settings', href: '/instructor/settings' },
  ],
  student: [
    { icon: BookOpen, label: 'Courses', href: '/student/courses' },
    { icon: Briefcase, label: 'Billing', href: '/student/billing' },
    { icon: User, label: 'Profile', href: '/student/profile' },
    { icon: Settings, label: 'Settings', href: '/student/settings' },
  ],
}
export default navLinks
