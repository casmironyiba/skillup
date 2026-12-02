'use client'
import { IconBadge, PageHeader, Section } from "@/components/Marketing";
import { Button } from "@/components/ui/button";
import {
  ChevronRight,
  Database,
  Eye,
  Globe,
  Lock,
  Shield,
  Users,
} from "lucide-react";
import Link from "next/link";
import React from "react";

// TODO: have these sections reviewed against your actual data practices
// (and applicable law, such as the NDPA in Nigeria) before publishing.
const privacySections = [
  {
    id: "information-collection",
    title: "Information we collect",
    icon: <Database className="h-5 w-5" />,
    content: `We collect information you give us directly, such as when you create an account, enroll in courses, or contact us. This includes:

• Personal information (name, email address, phone number)
• Educational background and preferences
• Payment information (processed securely through third-party providers)
• Course progress and performance data
• Communications with our support team

We also collect some information automatically when you use our platform, including device information, IP address, browser type, and usage patterns, so we can improve our services.`,
  },
  {
    id: "information-use",
    title: "How we use your information",
    icon: <Eye className="h-5 w-5" />,
    content: `We use the information we collect to:

• Provide, maintain, and improve our educational services
• Process transactions and send related information
• Send technical notices, updates, and educational content
• Respond to your comments, questions, and customer service requests
• Tell you about courses, features, and promotional offers
• Monitor and analyze trends, usage, and activity
• Personalize your learning experience and course recommendations
• Detect, investigate, and prevent fraudulent transactions and other illegal activity`,
  },
  {
    id: "information-sharing",
    title: "Information sharing and disclosure",
    icon: <Users className="h-5 w-5" />,
    content: `We don’t sell, trade, or otherwise transfer your personal information to third parties, except in these cases:

• With your consent or at your direction
• With service providers who help us operate our platform
• To comply with laws, regulations, or legal requests
• To protect the rights, property, or safety of TechLinage, our users, or others
• In connection with a merger, acquisition, or sale of assets
• With instructors for course-related communications (limited to necessary information)

All third-party service providers are bound by confidentiality agreements and may not use your information for any other purpose.`,
  },
  {
    id: "data-security",
    title: "Data security",
    icon: <Lock className="h-5 w-5" />,
    content: `We use appropriate technical and organizational measures to protect your personal information from unauthorized access, alteration, disclosure, or destruction. These include:

• Encryption of data in transit and at rest
• Regular security assessments and updates
• Access controls and authentication systems
• Employee training on data protection
• Secure data centers with physical access controls
• Regular backups and disaster recovery procedures

No method of transmission over the internet or electronic storage is completely secure, so we can’t guarantee absolute security.`,
  },
  {
    id: "data-retention",
    title: "Data retention",
    icon: <Database className="h-5 w-5" />,
    content: `We keep your personal information for as long as needed for the purposes in this policy, unless the law requires or permits a longer period. Specifically:

• Account information: kept while your account is active and for a reasonable period afterward
• Course data: kept so you can keep accessing completed courses and certificates
• Communication records: kept for customer service and legal purposes
• Usage data: aggregated and anonymized data may be kept indefinitely for analysis

You can ask us to delete your personal information at any time, subject to legal and contractual obligations.`,
  },
  {
    id: "your-rights",
    title: "Your rights and choices",
    icon: <Shield className="h-5 w-5" />,
    content: `You have several rights over your personal information:

• Access: ask for a copy of the personal information we hold about you
• Correction: ask us to correct inaccurate or incomplete information
• Deletion: ask us to delete your personal information (subject to certain exceptions)
• Portability: ask for a copy of your information in a structured, machine-readable format
• Objection: object to certain types of processing
• Restriction: ask us to restrict processing in certain circumstances

To use these rights, contact us at privacy@techlinage.com. We’ll respond within 30 days.`,
  },
  {
    id: "cookies",
    title: "Cookies and tracking technologies",
    icon: <Globe className="h-5 w-5" />,
    content: `We use cookies and similar technologies to improve your experience on our platform:

• Essential cookies: needed for the platform to work
• Analytics cookies: help us understand how you use the platform
• Preference cookies: remember your settings and preferences
• Marketing cookies: used to show relevant advertisements

You can control cookies through your browser settings, but turning off some cookies may affect how the platform works. We also use third-party analytics services such as Google Analytics to understand user behavior and improve our services.`,
  },
];

const overview = [
  {
    icon: <Lock className="h-5 w-5" />,
    title: "Secure by design",
    description:
      "Your data is encrypted and protected with industry-standard security measures.",
  },
  {
    icon: <Eye className="h-5 w-5" />,
    title: "Transparent use",
    description:
      "We explain how we collect, use, and protect your personal information.",
  },
  {
    icon: <Shield className="h-5 w-5" />,
    title: "Your control",
    description:
      "You can access, correct, and delete your data.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main>
      <PageHeader
        title="Privacy policy"
        description="How we collect, use, and protect your personal information."
        meta="Last updated: January 30, 2025"
      />

      <Section title="Privacy at a glance">
        <div className="grid gap-4 md:grid-cols-3">
          {overview.map((item) => (
            <div key={item.title} className="rounded-xl border bg-card p-6">
              <IconBadge>{item.icon}</IconBadge>
              <h3 className="mt-4 font-semibold">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section muted title="Details">
        <div className="max-w-3xl divide-y rounded-xl border bg-card">
          {privacySections.map((section) => (
            <details key={section.id} id={section.id} className="group">
              <summary className="flex cursor-pointer list-none items-center gap-4 px-6 py-5 [&::-webkit-details-marker]:hidden">
                <span className="text-primary">{section.icon}</span>
                <h3 className="flex-1 font-medium">{section.title}</h3>
                <ChevronRight
                  className="h-5 w-5 text-muted-foreground transition-transform group-open:rotate-90"
                  aria-hidden="true"
                />
              </summary>
              <div className="whitespace-pre-line px-6 pb-6 pl-[4.25rem] text-sm leading-relaxed text-muted-foreground">
                {section.content}
              </div>
            </details>
          ))}
        </div>
      </Section>

      <Section>
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight">
            Questions about your privacy?
          </h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            If you have questions about this policy or how we handle data,
            email{" "}
            <a
              href="mailto:privacy@techlinage.com"
              className="font-medium text-foreground underline underline-offset-4"
            >
              privacy@techlinage.com
            </a>
            .
          </p>
          <Button asChild variant="outline" className="mt-6 h-11 px-6">
            <Link href="/contact">Contact us</Link>
          </Button>
        </div>
      </Section>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          This policy takes effect on the date last updated above. Any changes
          take effect as soon as they’re posted on this page.
        </p>
      </div>
    </main>
  );
}
