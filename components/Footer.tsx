import Link from "next/link";
import React from "react";
import BrandLogo from "@/components/BrandLogo";

// Brand name used for the copyright line.
const BRAND = "Codewithcasmir";

const linkGroups = [
  {
    title: "Learn",
    links: [{ label: "Browse courses", href: "/search" }],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Licensing", href: "/licensing" },
    ],
  },
];

const linkClass =
  "rounded-sm text-sm text-[#B8C1E6] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1020]";

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-[#1C2650] bg-[#0B1020]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="max-w-xs">
            <BrandLogo />
            <p className="mt-4 text-sm leading-relaxed text-[#8D98C4]">
              Learn practical tech skills with hands-on courses.
            </p>
          </div>

          {linkGroups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-sm font-semibold text-[#F2F4FF]">
                {group.title}
              </h2>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[#1C2650] pt-6 text-sm text-[#7F8BB8] sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {year} {BRAND}. All rights reserved.
          </p>
          <p>
            Questions?{" "}
            <Link
              href="/contact"
              className="rounded-sm font-medium text-[#E8ECFF] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF]"
            >
              Contact us
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
