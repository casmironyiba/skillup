'use client'
import { IconBadge, PageHeader, Section } from "@/components/Marketing";
import { Button } from "@/components/ui/button";
import { Building2, Check, Crown, Users, X } from "lucide-react";
import Link from "next/link";
import React from "react";

// TODO: confirm prices, features, and terms match what you actually offer.
// TODO: set each plan's href to your real signup or checkout route.
const licenseTypes = [
  {
    id: "individual",
    name: "Individual",
    icon: <Users className="h-5 w-5" />,
    price: "$29",
    period: "/month",
    description: "For individual learners and professionals.",
    features: [
      "Access to all courses and learning materials",
      "Personal progress tracking and certificates",
      "Community forum access",
      "Mobile app access",
      "Offline content download",
      "Email support",
      "30-day money-back guarantee",
    ],
    restrictions: [
      "For personal use only",
      "No sharing of account credentials",
      "No commercial redistribution",
    ],
    popular: false,
    cta: "Get started",
    href: "/search",
  },
  {
    id: "team",
    name: "Team",
    icon: <Building2 className="h-5 w-5" />,
    price: "$99",
    period: "/month, up to 10 users",
    description: "For small teams and startups.",
    features: [
      "Everything in Individual",
      "Team dashboard and analytics",
      "Bulk user management",
      "Custom learning paths",
      "Priority email support",
      "Team collaboration tools",
      "Progress reporting",
      "SSO integration",
    ],
    restrictions: [
      "Limited to specified team members",
      "Usage monitoring applies",
      "No reselling rights",
    ],
    popular: true,
    cta: "Get started",
    href: "/search",
  },
  {
    id: "enterprise",
    name: "Enterprise",
    icon: <Crown className="h-5 w-5" />,
    price: "Custom",
    period: "pricing",
    description: "For large organizations.",
    features: [
      "Everything in Team",
      "Unlimited users",
      "Custom branding and white-labeling",
      "Advanced analytics and reporting",
      "Dedicated account manager",
      "Custom integrations",
      "On-premises deployment option",
      "Service level agreements (SLA)",
      "24/7 phone support",
    ],
    restrictions: [
      "Contract-based terms",
      "Compliance requirements",
      "Usage audits may apply",
    ],
    popular: false,
    cta: "Contact sales",
    href: "/contact",
  },
];

const usageGuidelines = [
  {
    title: "Permitted uses",
    allowed: true,
    items: [
      "Personal skill development and career advancement",
      "Educational purposes in accredited institutions",
      "Internal training within a licensed organization",
      "Portfolio development and showcasing completed projects",
      "Reference material for work-related tasks",
    ],
  },
  {
    title: "Prohibited uses",
    allowed: false,
    items: [
      "Redistributing or reselling course content",
      "Sharing login credentials with unauthorized users",
      "Commercial use beyond your license scope",
      "Reverse engineering or copying platform features",
      "Creating derivative training programs for sale",
    ],
  },
];

const intellectualProperty = [
  {
    title: "Course content",
    description:
      "All course materials, including videos, text, code samples, and assessments, are protected by copyright and remain the intellectual property of TechLinage and our instructors.",
  },
  {
    title: "Student work",
    description:
      "You keep ownership of original work you create while taking courses, but grant TechLinage a license to use anonymized examples for educational purposes.",
  },
  {
    title: "Certificates",
    description:
      "Digital certificates issued by TechLinage are authentic credentials that verify course completion. They cannot be altered or reproduced.",
  },
  {
    title: "Platform technology",
    description:
      "The TechLinage learning platform, including its design, functionality, and underlying technology, is proprietary and protected by intellectual property laws.",
  },
];

const agreementSummary = [
  {
    title: "Duration and renewal",
    body: "Licenses are valid for the subscription period and renew automatically unless cancelled. You can cancel anytime with 30 days’ notice.",
  },
  {
    title: "Compliance",
    body: "License holders must follow all terms and conditions. Violations may lead to account suspension or termination.",
  },
  {
    title: "Support and updates",
    body: "All licenses include platform updates, new course releases, and customer support based on your plan.",
  },
  {
    title: "Changes to terms",
    body: "TechLinage may change license terms with 30 days’ advance notice to active subscribers.",
  },
];

export default function LicensingPage() {
  return (
    <main>
      <PageHeader
        title="Licensing and terms"
        description="Choose the license that fits how you learn. Every plan includes our full course library and learning platform."
      />

      <Section
        title="Choose your license"
        description="Pick the plan that matches your goals and organization size."
      >
        <div className="grid gap-6 lg:grid-cols-3">
          {licenseTypes.map((license) => (
            <div
              key={license.id}
              className={`relative flex flex-col rounded-xl border bg-card p-6 sm:p-8 ${
                license.popular ? "border-primary ring-1 ring-primary" : ""
              }`}
            >
              {license.popular && (
                <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                  Most popular
                </span>
              )}

              <IconBadge>{license.icon}</IconBadge>
              <h3 className="mt-4 text-lg font-semibold">{license.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {license.description}
              </p>
              <p className="mt-6">
                <span className="text-4xl font-semibold tracking-tight">
                  {license.price}
                </span>{" "}
                <span className="text-sm text-muted-foreground">
                  {license.period}
                </span>
              </p>

              <Button
                asChild
                variant={license.popular ? "default" : "outline"}
                className="mt-6 h-11 w-full"
              >
                <Link href={license.href}>{license.cta}</Link>
              </Button>

              <h4 className="mt-8 text-sm font-medium">What’s included</h4>
              <ul className="mt-3 space-y-2.5">
                {license.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500"
                      aria-hidden="true"
                    />
                    <span className="text-muted-foreground">{feature}</span>
                  </li>
                ))}
              </ul>

              <h4 className="mt-8 text-sm font-medium">Usage terms</h4>
              <ul className="mt-3 space-y-2.5">
                {license.restrictions.map((restriction) => (
                  <li
                    key={restriction}
                    className="flex items-start gap-3 text-sm"
                  >
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/60"
                      aria-hidden="true"
                    />
                    <span className="text-muted-foreground">{restriction}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section
        muted
        title="Usage guidelines"
        description="What you can and can’t do with your TechLinage license."
      >
        <div className="grid gap-6 md:grid-cols-2">
          {usageGuidelines.map((guideline) => (
            <div
              key={guideline.title}
              className="rounded-xl border bg-card p-6 sm:p-8"
            >
              <h3 className="font-semibold">{guideline.title}</h3>
              <ul className="mt-4 space-y-3">
                {guideline.items.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm">
                    {guideline.allowed ? (
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500"
                        aria-hidden="true"
                      />
                    ) : (
                      <X
                        className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
                        aria-hidden="true"
                      />
                    )}
                    <span className="text-muted-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Intellectual property"
        description="Who owns what: course content, your work, and the platform."
      >
        <div className="grid gap-4 md:grid-cols-2">
          {intellectualProperty.map((item) => (
            <div key={item.title} className="rounded-xl border bg-card p-6">
              <h3 className="font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section muted title="License agreement summary">
        <dl className="grid max-w-3xl gap-8 sm:grid-cols-2">
          {agreementSummary.map((item) => (
            <div key={item.title}>
              <dt className="font-medium">{item.title}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {item.body}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section>
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight">
            Need a custom license?
          </h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            If you have specific requirements, our team can build a plan for
            your organization.
          </p>
          <Button asChild className="mt-6 h-11 px-6">
            <Link href="/contact">Contact sales</Link>
          </Button>
        </div>
      </Section>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          This page summarizes key licensing terms. For the complete terms,
          read the full license agreement. Last updated: January 30, 2025.
        </p>
      </div>
    </main>
  );
}
