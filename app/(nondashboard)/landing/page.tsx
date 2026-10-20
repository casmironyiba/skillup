import Landing from "@/app/(nondashboard)/landing/page";
import Footer from "@/components/Footer";
import NonDashboardNavbar from "@/components/navbar/NonDashboardNavbar";

export default function Home() {
  return (
    <div className="relative isolate flex min-h-screen flex-col bg-background text-foreground">
      {/* Ambient light behind the page: violet glow at the top, blue at the bottom left */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_45%_at_50%_0%,rgba(106,71,245,0.22),transparent_70%),radial-gradient(ellipse_50%_35%_at_0%_100%,rgba(47,107,255,0.12),transparent_70%)]"
      />

      <NonDashboardNavbar />

      {/* flex + justify-center keeps the landing's w-3/4 container centered */}
      <main className="flex w-full flex-1 justify-center">
        <Landing />
      </main>

      <Footer />
    </div>
  );
}
