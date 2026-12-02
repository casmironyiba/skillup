import type { Metadata } from 'next'
import Landing from './(nondashboard)/landing/page'
import Footer from '@/components/Footer'
import NonDashboardNavbar from '@/components/navbar/NonDashboardNavbar'

export const metadata: Metadata = {
  title: 'codewithcasmir | Learn to build software that ships',
  description:
    'Hands-on courses in web development, backend and enterprise IT, taught by practising instructors.',
}

export default function Home() {
  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-[#0B1020] text-[#E8ECFF]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[#6A47F5] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      {/* Backdrop: one soft violet glow behind the hero and a faint dot grid that fades out downward. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[760px] overflow-hidden">
        <div className="absolute left-1/2 top-[-240px] h-[520px] w-[940px] -translate-x-1/2 rounded-full bg-[#6A47F5]/20 blur-[120px]" />
        <div className="absolute inset-0 [background-image:radial-gradient(#243056_1px,transparent_1px)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      </div>

      <NonDashboardNavbar />

      {/* Plain block layout: Landing manages its own width and centering. */}
      <main id="main" className="flex-1">
        <Landing />
      </main>

      <Footer />
    </div>
  )
}

