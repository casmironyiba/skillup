import AuthRoleWatcher from "@/hoc/AuthRoleWatcher";
import { AuthProvider } from "@/context/AuthContext";
import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import { Suspense } from "react";
import { Toaster } from "sonner";
import "./globals.css";
import QueryProvider from "@/components/QueryProvider";

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-dm-sans",
});

export const metadata: Metadata = {
  title: {
    default: "TechLinage",
    template: "%s | TechLinage",
  },
  description:
    "Learn practical tech skills with hands-on courses on TechLinage.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body
        className={`${dmSans.className} min-h-screen bg-background text-foreground antialiased`}
      >
      <QueryProvider>
        <AuthProvider>
          <AuthRoleWatcher>
            <Suspense fallback={null}>
              <div className="root-layout min-h-screen">{children}</div>
            </Suspense>
          </AuthRoleWatcher>
          {/* Outside the role watcher so toasts still show while it redirects */}
          <Toaster richColors closeButton />
        </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
