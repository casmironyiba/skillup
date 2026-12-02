'use client'
import { IconBadge, PageHeader, Section } from "@/components/Marketing";
import { Button } from "@/components/ui/button";
import {
  Award,
  BookOpen,
  Globe,
  Lightbulb,
  Shield,
  Target,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React from "react";

// TODO: replace every placeholder below (stats, testimonials, team, timeline)
// with real, verifiable information before publishing.
const stats = [
  { value: "50,000+", label: "Active students" },
  { value: "1,200+", label: "Courses" },
  { value: "450+", label: "Expert instructors" },
  { value: "95%", label: "Completion rate" },
];

const values = [
  {
    icon: <Lightbulb className="h-5 w-5" />,
    title: "Innovation",
    description:
      "We keep our curriculum current with industry trends and emerging technologies.",
  },
  {
    icon: <Users className="h-5 w-5" />,
    title: "Community",
    description:
      "We build a collaborative learning environment where students and instructors grow together.",
  },
  {
    icon: <Globe className="h-5 w-5" />,
    title: "Accessibility",
    description:
      "We make quality tech education available to learners everywhere, whatever their background.",
  },
  {
    icon: <Shield className="h-5 w-5" />,
    title: "Quality",
    description:
      "We hold course content, instruction, and the student experience to a high standard.",
  },
];

const milestones = [
  {
    year: "2018",
    event: "TechLinage founded",
    description: "Started with a vision to make tech education accessible.",
  },
  {
    year: "2019",
    event: "First 1,000 students",
    description: "Reached our first major enrollment milestone.",
  },
  {
    year: "2020",
    event: "Global expansion",
    description: "Launched courses in multiple languages and time zones.",
  },
  {
    year: "2022",
    event: "Corporate partnerships",
    description: "Partnered with tech companies for job placement.",
  },
  {
    year: "2024",
    event: "AI integration",
    description: "Launched AI-powered personalized learning paths.",
  },
  {
    year: "2025",
    event: "50,000+ students",
    description: "Celebrated a growing global learning community.",
  },
];

const teamMembers = [
  {
    name: "Dr. Alex Thompson",
    role: "Founder and CEO",
    image:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&h=300&fit=crop&crop=face",
    bio: "Former Google engineer with 15+ years in tech education.",
  },
  {
    name: "Maria Garcia",
    role: "Head of Curriculum",
    image:
      "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&h=300&fit=crop&crop=face",
    bio: "Ex-Apple product manager and expert in educational technology.",
  },
  {
    name: "David Kim",
    role: "CTO",
    image:
      "https://images.unsplash.com/photo-1519244703995-f4e0f30006d5?w=300&h=300&fit=crop&crop=face",
    bio: "Former Netflix architect who specializes in scalable learning platforms.",
  },
];

const testimonials = [
  {
    name: "Sarah Johnson",
    role: "Full Stack Developer",
    company: "Google",
    image:
      "https://images.unsplash.com/photo-1494790108755-2616b2d8e0f1?w=150&h=150&fit=crop&crop=face",
    text: "TechLinage transformed my career. The hands-on projects and expert mentorship helped me land my dream job.",
  },
  {
    name: "Michael Chen",
    role: "Data Scientist",
    company: "Microsoft",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
    text: "The AI and ML courses are comprehensive. I went from beginner to building production models in six months.",
  },
  {
    name: "Emily Rodriguez",
    role: "UX Designer",
    company: "Adobe",
    image:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face",
    text: "Outstanding design courses with real-world projects. The community support made all the difference.",
  },
];

export default function AboutPage() {
  return (
    <main>
      <PageHeader
        title="Practical tech education, open to everyone"
        description="TechLinage helps learners become tech professionals through hands-on projects, expert instructors, and a supportive global community."
      >
        <Button asChild className="h-11 px-6">
          <Link href="/search">Explore courses</Link>
        </Button>
        <Button asChild variant="outline" className="h-11 px-6">
          <Link href="/contact">Contact us</Link>
        </Button>
      </PageHeader>

      <Section>
        <dl className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dd className="text-3xl font-semibold tracking-tight sm:text-4xl">
                {stat.value}
              </dd>
              <dt className="mt-1 text-sm text-muted-foreground">
                {stat.label}
              </dt>
            </div>
          ))}
        </dl>
      </Section>

      <Section muted>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Our mission
            </h2>
            <p className="mt-4 max-w-prose leading-relaxed text-muted-foreground">
              We believe quality tech education should be available to everyone,
              wherever they are and whatever their background. We’re closing
              the skills gap in the tech industry with practical, world-class
              education that prepares learners for real-world work.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                { icon: Target, text: "Industry-aligned curriculum" },
                { icon: BookOpen, text: "Hands-on learning" },
                { icon: Award, text: "Career support and mentorship" },
              ].map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-sm">
                  <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <Image
            src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&h=600&fit=crop"
            alt="Students learning together"
            className="h-72 w-full rounded-xl border object-cover sm:h-96"
            loading="lazy"
          />
        </div>
      </Section>

      <Section
        title="What we value"
        description="These principles shape every course and every interaction on the platform."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((value) => (
            <div key={value.title} className="rounded-xl border bg-card p-6">
              <IconBadge>{value.icon}</IconBadge>
              <h3 className="mt-4 font-semibold">{value.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {value.description}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        muted
        title="Our journey"
        description="How we grew from a small startup to a global learning platform."
      >
        <ol className="max-w-2xl space-y-8 border-l pl-6">
          {milestones.map((m) => (
            <li key={m.year} className="relative">
              <span
                className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-background"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-muted-foreground">
                {m.year}
              </p>
              <h3 className="mt-0.5 font-semibold">{m.event}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {m.description}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        title="Leadership"
        description="Led by people with decades of experience in technology and education."
      >
        <div className="grid gap-4 md:grid-cols-3">
          {teamMembers.map((member) => (
            <div key={member.name} className="rounded-xl border bg-card p-6">
              <Image
                src={member.image}
                alt={member.name}
                className="h-20 w-20 rounded-full border object-cover"
                loading="lazy"
              />
              <h3 className="mt-4 font-semibold">{member.name}</h3>
              <p className="text-sm text-primary">{member.role}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {member.bio}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        muted
        title="Student stories"
        description="What graduates say about learning with us."
      >
        <div className="grid gap-4 md:grid-cols-3">
          {testimonials.map((t) => (
            <figure
              key={t.name}
              className="flex flex-col rounded-xl border bg-card p-6"
            >
              <blockquote className="flex-1 text-sm leading-relaxed">
                “{t.text}”
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <Image
                  src={t.image}
                  alt=""
                  className="h-10 w-10 rounded-full object-cover"
                  loading="lazy"
                />
                <div>
                  <p className="text-sm font-medium">{t.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {t.role}, {t.company}
                  </p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <Section>
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight">
            Start learning today
          </h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Join thousands of learners building their tech careers with
            TechLinage.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild className="h-11 px-6">
              <Link href="/search">Explore courses</Link>
            </Button>
            <Button asChild variant="outline" className="h-11 px-6">
              <Link href="/contact">Contact us</Link>
            </Button>
          </div>
        </div>
      </Section>
    </main>
  );
}
