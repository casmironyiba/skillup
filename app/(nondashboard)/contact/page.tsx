"use client";

import { IconBadge, PageHeader, Section } from "@/components/Marketing";
import { Button } from "@/components/ui/button";
import {
  Building2,
  Check,
  Clock,
  Globe,
  HelpCircle,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Users,
} from "lucide-react";
import React, { useRef, useState } from "react";
import { toast } from "sonner";

// TODO: replace the placeholder contact details below with real ones.
const contactMethods = [
  {
    icon: <Mail className="h-5 w-5" />,
    title: "Email support",
    description: "Course access, technical issues, and general questions.",
    contact: "support@techlinage.com",
    href: "mailto:support@techlinage.com",
    responseTime: "Replies within 24–48 hours",
  },
  {
    icon: <Phone className="h-5 w-5" />,
    title: "Phone support",
    description: "Talk to our support team directly.",
    contact: "+1 (555) 123-4567",
    href: "tel:+15551234567",
    responseTime: "Mon–Fri, 9 AM–6 PM EST",
  },
  {
    icon: <MessageCircle className="h-5 w-5" />,
    title: "Live chat",
    description: "Get quick help from inside the platform.",
    contact: "Available when you’re signed in",
    href: undefined,
    responseTime: "Real-time responses",
  },
];

const departments = [
  {
    icon: <HelpCircle className="h-5 w-5" />,
    title: "General support",
    description: "Course access, account issues, billing questions",
    email: "support@techlinage.com",
  },
  {
    icon: <Users className="h-5 w-5" />,
    title: "Student success",
    description: "Learning guidance, career advice, mentorship",
    email: "success@techlinage.com",
  },
  {
    icon: <Building2 className="h-5 w-5" />,
    title: "Business and enterprise",
    description: "Corporate training, bulk licenses, partnerships",
    email: "business@techlinage.com",
  },
  {
    icon: <Globe className="h-5 w-5" />,
    title: "Media and press",
    description: "Press inquiries, media kits, company information",
    email: "press@techlinage.com",
  },
];

// TODO: replace the placeholder offices with real locations.
const officeLocations = [
  {
    city: "San Francisco",
    address: "123 Tech Street, Suite 400",
    postal: "San Francisco, CA 94105",
    phone: "+1 (555) 123-4567",
    isHeadquarters: true,
  },
  {
    city: "New York",
    address: "456 Learning Ave, Floor 12",
    postal: "New York, NY 10001",
    phone: "+1 (555) 234-5678",
    isHeadquarters: false,
  },
  {
    city: "London",
    address: "789 Education Lane",
    postal: "London, UK EC1A 1BB",
    phone: "+44 20 7123 4567",
    isHeadquarters: false,
  },
];

const faqItems = [
  {
    question: "How do I reset my password?",
    answer:
      "Select “Forgot password” on the sign-in page and follow the instructions we email you.",
  },
  {
    question: "Can I get a refund for my course?",
    answer:
      "Yes. We offer a 30-day money-back guarantee on all courses. Contact support to request a refund.",
  },
  {
    question: "How do I access my certificates?",
    answer:
      "After you finish a course, your certificate appears in the Certificates section of your profile.",
  },
  {
    question: "Do you offer corporate training?",
    answer:
      "Yes. We build custom training programs for teams. Contact our business team to learn about enterprise packages.",
  },
];

const categories = [
  { value: "general", label: "General inquiry" },
  { value: "support", label: "Technical support" },
  { value: "billing", label: "Billing question" },
  { value: "partnership", label: "Partnership" },
  { value: "feedback", label: "Feedback" },
];

const MAX_MESSAGE = 5000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass =
  "h-11 w-full rounded-md border bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-destructive";

const emptyForm = {
  name: "",
  email: "",
  subject: "",
  category: "general",
  message: "",
};

type FormData = typeof emptyForm;
type Errors = Partial<Record<keyof FormData, string>>;

type FieldProps = {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
};

const Field = ({ id, label, error, children }: FieldProps) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className="text-sm font-medium">
      {label}
    </label>
    {children}
    {error && (
      <p id={`${id}-error`} className="text-xs text-destructive">
        {error}
      </p>
    )}
  </div>
);

function validate(data: FormData): Errors {
  const errors: Errors = {};
  if (data.name.trim().length < 2) errors.name = "Enter your name";
  if (!EMAIL_RE.test(data.email.trim())) errors.email = "Enter a valid email address";
  if (data.subject.trim().length < 3) errors.subject = "Add a short subject";
  if (data.message.trim().length < 10) errors.message = "Write at least 10 characters so we can help";
  return errors;
}

export default function ContactPage() {
  const [formData, setFormData] = useState<FormData>(emptyForm);
  const [errors, setErrors] = useState<Errors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formError, setFormError] = useState("");
  const openedAt = useRef(Date.now()); // lets the server spot bots that submit instantly
  const honeypot = useRef<HTMLInputElement>(null); // real people never see or fill this

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // clear a field's error as soon as the person starts fixing it
    if (errors[name as keyof FormData]) setErrors((prev) => ({ ...prev, [name]: undefined }));
    if (formError) setFormError("");
  };

  const fieldProps = (id: keyof FormData) => ({
    id,
    name: id,
    value: formData[id],
    onChange: handleChange,
    "aria-invalid": !!errors[id],
    "aria-describedby": errors[id] ? `${id}-error` : undefined,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const found = validate(formData);
    if (Object.keys(found).length) {
      setErrors(found);
      setFormError("Please fix the highlighted fields.");
      // move focus to the first problem so keyboard and screen-reader users land on it
      const first = (["name", "email", "subject", "message"] as const).find((k) => found[k]);
      if (first) document.getElementById(first)?.focus();
      return;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          website: honeypot.current?.value ?? "",
          elapsed: Date.now() - openedAt.current,
        }),
      });
      const body = await res.json().catch(() => ({}));

      if (res.status === 400 && body?.errors) {
        setErrors(body.errors);
        setFormError(body.message || "Please fix the highlighted fields.");
        return;
      }
      if (!res.ok) throw new Error(body?.message || "Request failed");

      setIsSubmitted(true);
      setFormData(emptyForm);
      setErrors({});
    } catch (error) {
      console.error("Contact form error:", error);
      const message =
        error instanceof Error && error.message !== "Request failed"
          ? error.message
          : "We couldn’t send your message. Try again in a moment.";
      setFormError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main>
      <PageHeader
        title="Contact us"
        description="Questions about courses, help with your account, or interested in working together? Tell us what you need and we’ll point you to the right person."
      />

      <Section title="Ways to reach us">
        <div className="grid gap-4 md:grid-cols-3">
          {contactMethods.map((method) => (
            <div key={method.title} className="rounded-xl border bg-card p-6">
              <IconBadge>{method.icon}</IconBadge>
              <h3 className="mt-4 font-semibold">{method.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {method.description}
              </p>
              {method.href ? (
                <a
                  href={method.href}
                  className="mt-4 block text-sm font-medium underline-offset-4 hover:underline"
                >
                  {method.contact}
                </a>
              ) : (
                <p className="mt-4 text-sm font-medium">{method.contact}</p>
              )}
              <p className="mt-1 text-sm text-muted-foreground">
                {method.responseTime}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        muted
        title="Send us a message"
        description="We read every message and reply by email."
      >
        <div className="max-w-2xl rounded-xl border bg-card p-6 sm:p-8">
          {isSubmitted ? (
            <div
              role="status"
              className="flex flex-col items-center py-6 text-center"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 ring-8 ring-emerald-500/5">
                <Check className="h-8 w-8 text-emerald-500" aria-hidden="true" />
              </div>
              <h3 className="mt-6 text-xl font-semibold tracking-tight">
                Message sent
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Thanks for getting in touch. We’ll reply within 24–48 hours.
              </p>
              <Button
                variant="outline"
                className="mt-6 h-11"
                onClick={() => {
                  setIsSubmitted(false);
                  openedAt.current = Date.now();
                }}
              >
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {formError && (
                <p
                  role="alert"
                  className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                >
                  {formError}
                </p>
              )}

              {/* Spam trap: hidden from people and from assistive tech, bots tend to fill it */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label htmlFor="website">Leave this field empty</label>
                <input
                  id="website"
                  ref={honeypot}
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  defaultValue=""
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="name" label="Full name" error={errors.name}>
                  <input
                    {...fieldProps("name")}
                    type="text"
                    required
                    maxLength={80}
                    autoComplete="name"
                    className={inputClass}
                  />
                </Field>
                <Field id="email" label="Email address" error={errors.email}>
                  <input
                    {...fieldProps("email")}
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="subject" label="Subject" error={errors.subject}>
                  <input
                    {...fieldProps("subject")}
                    type="text"
                    required
                    maxLength={150}
                    className={inputClass}
                  />
                </Field>
                <Field id="category" label="Category">
                  <select
                    id="category"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    {categories.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field id="message" label="Message" error={errors.message}>
                <textarea
                  {...fieldProps("message")}
                  rows={6}
                  required
                  maxLength={MAX_MESSAGE}
                  className="w-full resize-none rounded-md border bg-background px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-destructive"
                />
                <p className="text-right text-xs text-muted-foreground">
                  {formData.message.length}/{MAX_MESSAGE}
                </p>
              </Field>

              <Button
                type="submit"
                className="h-11 w-full sm:w-auto sm:min-w-40"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending
                  </>
                ) : (
                  "Send message"
                )}
              </Button>
            </form>
          )}
        </div>
      </Section>

      <Section
        title="Contact by department"
        description="Go straight to the team that can help."
      >
        <div className="grid gap-4 md:grid-cols-2">
          {departments.map((dept) => (
            <div
              key={dept.title}
              className="flex gap-4 rounded-xl border bg-card p-6"
            >
              <IconBadge>{dept.icon}</IconBadge>
              <div className="min-w-0">
                <h3 className="font-semibold">{dept.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {dept.description}
                </p>
                <a
                  href={`mailto:${dept.email}`}
                  className="mt-3 inline-block break-all text-sm font-medium underline-offset-4 hover:underline"
                >
                  {dept.email}
                </a>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section
        muted
        title="Our offices"
        description="Visit us or call your local team."
      >
        <div className="grid gap-4 md:grid-cols-3">
          {officeLocations.map((office) => (
            <div key={office.city} className="rounded-xl border bg-card p-6">
              <div className="flex items-center gap-2">
                <MapPin
                  className="h-4 w-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <h3 className="font-semibold">{office.city}</h3>
                {office.isHeadquarters && (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    Headquarters
                  </span>
                )}
              </div>
              <address className="mt-3 text-sm not-italic leading-relaxed text-muted-foreground">
                {office.address}
                <br />
                {office.postal}
              </address>
              <a
                href={`tel:${office.phone.replace(/[^+\d]/g, "")}`}
                className="mt-3 block text-sm font-medium underline-offset-4 hover:underline"
              >
                {office.phone}
              </a>
              <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" aria-hidden="true" />
                Mon–Fri, 9 AM–6 PM
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Frequently asked questions"
        description="Quick answers to common questions."
      >
        <div className="max-w-3xl divide-y rounded-xl border bg-card">
          {faqItems.map((faq) => (
            <details key={faq.question} className="group px-6 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                {faq.question}
                <span
                  aria-hidden="true"
                  className="text-muted-foreground transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </Section>

      <Section>
        {/* TODO: replace with a real urgent-support number, or remove this block */}
        <div className="max-w-3xl rounded-xl border border-destructive/30 bg-destructive/5 p-6 sm:p-8">
          <h2 className="text-lg font-semibold tracking-tight">
            Urgent problem?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            For critical technical issues that block your learning, or urgent
            account problems, call our urgent support line. It’s available
            around the clock.
          </p>
          <Button asChild className="mt-4 h-11">
            <a href="tel:+15559114357">Call +1 (555) 911-HELP</a>
          </Button>
        </div>
      </Section>
    </main>
  );
}

