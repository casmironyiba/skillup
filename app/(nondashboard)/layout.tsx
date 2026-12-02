import Footer from "@/components/Footer";
import NonDashboardNavbar from "@/components/navbar/NonDashboardNavbar";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <NonDashboardNavbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
