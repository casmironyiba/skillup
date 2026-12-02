"use client";

import { Button } from "@/components/ui/button";
import { keyDown } from "@/lib/utils";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  UserPlus,
} from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";

type MessageType = "success" | "error" | "";
type FieldName =
  | "name"
  | "username"
  | "email"
  | "password"
  | "confirmPassword"
  | "userType";

async function createUser(input: {
  name: string;
  username: string;
  email: string;
  password: string;
  userType: string;
}) {
  const res = await fetch("/api/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  return {
    status: res.status,
    success: res.ok && data?.success !== false,
    message: data?.message as string | undefined,
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Values match the user model's userType (student / instructor / admin).
const ROLES = [
  { value: "student", label: "Student" },
  { value: "instructor", label: "Instructor" },
  { value: "admin", label: "Admin" },
];

const inputClass =
  "h-12 w-full rounded-xl border border-[#243056] bg-[#0B1020]/70 px-4 text-[15px] text-[#F2F4FF] shadow-[inset_0_2px_8px_rgba(0,0,0,0.45)] outline-none transition placeholder:text-[#55618F] hover:border-[#33428A] focus:border-[#8B6DFF] focus:shadow-[inset_0_2px_8px_rgba(0,0,0,0.45),0_0_0_4px_rgba(139,109,255,0.18)] aria-[invalid=true]:border-[#FF6B8A]";

const emptyForm = {
  name: "",
  username: "",
  email: "",
  password: "",
  confirmPassword: "",
  userType: "",
};

type FieldProps = {
  id: FieldName;
  label: string;
  error: string;
  children: React.ReactNode;
};

const Field = ({ id, label, error, children }: FieldProps) => (
  <div>
    <label htmlFor={id} className="mb-2 block text-sm font-medium text-[#C9D2F5]">
      {label}
    </label>
    {children}
    {error && (
      <p id={`${id}-error`} className="mt-1.5 text-xs text-[#FF9DB0]">
        {error}
      </p>
    )}
  </div>
);

export default function AddUser() {
  const [formData, setFormData] = useState(emptyForm);
  const [touched, setTouched] = useState<Set<FieldName>>(new Set());
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<MessageType>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const roleRef = useRef<HTMLSelectElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Enter moves to the next field
  const nameKeydown = keyDown(usernameRef);
  const usernameKeydown = keyDown(emailRef);
  const emailKeydown = keyDown(passwordRef);
  const passwordKeydown = keyDown(confirmPasswordRef);
  const confirmPasswordKeydown = keyDown(roleRef);
  const roleKeydown = keyDown(buttonRef);

  const handleChange = (field: FieldName, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setTouched((prev) => new Set(prev).add(field));
  };

  const passwordStrength = useMemo(() => {
    const p = formData.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8) s += 25;
    if (p.length >= 12) s += 15;
    if (/[a-z]/.test(p)) s += 15;
    if (/[A-Z]/.test(p)) s += 15;
    if (/[0-9]/.test(p)) s += 15;
    if (/[^a-zA-Z0-9]/.test(p)) s += 15;
    return Math.min(s, 100);
  }, [formData.password]);

  const strength =
    passwordStrength < 40
      ? { label: "Weak", color: "bg-red-500" }
      : passwordStrength < 70
      ? { label: "Medium", color: "bg-yellow-500" }
      : { label: "Strong", color: "bg-green-500" };

  const getError = (field: FieldName): string => {
    if (!touched.has(field)) return "";
    switch (field) {
      case "name":
        return formData.name.trim().length < 2 ? "Name must be at least 2 characters" : "";
      case "username":
        return formData.username.trim().length < 3 ? "Username must be at least 3 characters" : "";
      case "email":
        return EMAIL_RE.test(formData.email) ? "" : "Enter a valid email address";
      case "password":
        return formData.password.length < 8 ? "Password must be at least 8 characters" : "";
      case "confirmPassword":
        return formData.password !== formData.confirmPassword ? "Passwords do not match" : "";
      case "userType":
        return formData.userType ? "" : "Select a role";
    }
  };

  const isFormValid =
    formData.name.trim().length >= 2 &&
    formData.username.trim().length >= 3 &&
    EMAIL_RE.test(formData.email) &&
    formData.password.length >= 8 &&
    formData.password === formData.confirmPassword &&
    !!formData.userType;

  const fieldProps = (field: FieldName) => ({
    id: field,
    "aria-invalid": !!getError(field),
    "aria-describedby": getError(field) ? `${field}-error` : undefined,
    className: inputClass,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setTouched(
      new Set<FieldName>(["name", "username", "email", "password", "confirmPassword", "userType"])
    );

    if (!isFormValid) {
      setMessage("Fix the highlighted fields and try again.");
      setMessageType("error");
      return;
    }

    setIsSubmitting(true);
    setMessage("");
    setMessageType("");

    try {
      const response = await createUser({
        name: formData.name.trim(),
        username: formData.username.trim(),
        email: formData.email.trim(),
        password: formData.password,
        userType: formData.userType,
      });

      if (response.status === 409) {
        setMessage("A user with this email or username already exists.");
        setMessageType("error");
        return;
      }

      if (response.success) {
        setMessage(`${formData.name.trim()} was added as ${formData.userType}.`);
        setMessageType("success");
        setFormData(emptyForm);
        setTouched(new Set());
        nameRef.current?.focus();
      } else {
        setMessage(response.message || "We couldn’t create this user. Try again.");
        setMessageType("error");
      }
    } catch (error: any) {
      console.error("Add user error:", error);
      setMessage(error?.message || "An unexpected error occurred. Try again.");
      setMessageType("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  // Auto-dismiss success messages
  useEffect(() => {
    if (messageType !== "success") return;
    const t = setTimeout(() => {
      setMessage("");
      setMessageType("");
    }, 5000);
    return () => clearTimeout(t);
  }, [message, messageType]);

  const toggleClass =
    "absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-[#7F8BB8] transition-colors hover:text-[#E8ECFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B6DFF]";

  return (
    <div className="w-full max-w-md px-4 py-10">
      <div className="mb-8 flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-[#A78BFF]">
          <UserPlus aria-hidden className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F2F4FF]">Add a user</h1>
          <p className="mt-1 text-sm text-[#8D98C4]">Create an account and choose their role.</p>
        </div>
      </div>

      {message && (
        <div
          role={messageType === "error" ? "alert" : "status"}
          className={`mb-6 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${
            messageType === "success"
              ? "border-[#1F5A44] bg-[#10261E]/80 text-[#9BE3BE]"
              : "border-[#5A2A3A] bg-[#2A1420]/80 text-[#FFB4C2]"
          }`}
        >
          {messageType === "success" ? (
            <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{message}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-2xl border border-[#243056] bg-gradient-to-b from-[#18214A]/80 to-[#0D132E]/85 p-6 shadow-[0_1px_0_rgba(255,255,255,0.07)_inset,0_40px_80px_-40px_rgba(0,0,0,0.8)] sm:p-8"
      >
        <Field id="name" label="Full name" error={getError("name")}>
          <input
            {...fieldProps("name")}
            type="text"
            ref={nameRef}
            value={formData.name}
            onChange={(e) => handleChange("name", e.target.value)}
            onKeyDown={nameKeydown}
            placeholder="John Doe"
            autoComplete="off"
            required
          />
        </Field>

        <Field id="username" label="Username" error={getError("username")}>
          <input
            {...fieldProps("username")}
            type="text"
            ref={usernameRef}
            value={formData.username}
            onChange={(e) => handleChange("username", e.target.value)}
            onKeyDown={usernameKeydown}
            placeholder="johndoe"
            autoComplete="off"
            required
          />
        </Field>

        <Field id="email" label="Email address" error={getError("email")}>
          <input
            {...fieldProps("email")}
            type="email"
            ref={emailRef}
            value={formData.email}
            onChange={(e) => handleChange("email", e.target.value)}
            onKeyDown={emailKeydown}
            placeholder="john@example.com"
            autoComplete="off"
            required
          />
        </Field>

        <Field id="password" label="Password" error={getError("password")}>
          <div className="relative">
            <input
              {...fieldProps("password")}
              type={showPassword ? "text" : "password"}
              ref={passwordRef}
              value={formData.password}
              onChange={(e) => handleChange("password", e.target.value)}
              onKeyDown={passwordKeydown}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              className={`${inputClass} pr-12`}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className={toggleClass}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff aria-hidden className="h-[18px] w-[18px]" /> : <Eye aria-hidden className="h-[18px] w-[18px]" />}
            </button>
          </div>
          {formData.password && (
            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between text-xs text-[#8D98C4]">
                <span>Password strength</span>
                <span>{strength.label}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#243056]">
                <div
                  className={`h-full transition-all duration-300 ${strength.color}`}
                  style={{ width: `${passwordStrength}%` }}
                />
              </div>
            </div>
          )}
        </Field>

        <Field id="confirmPassword" label="Confirm password" error={getError("confirmPassword")}>
          <div className="relative">
            <input
              {...fieldProps("confirmPassword")}
              type={showConfirm ? "text" : "password"}
              ref={confirmPasswordRef}
              value={formData.confirmPassword}
              onChange={(e) => handleChange("confirmPassword", e.target.value)}
              onKeyDown={confirmPasswordKeydown}
              placeholder="Repeat the password"
              autoComplete="new-password"
              className={`${inputClass} pr-12`}
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirm((s) => !s)}
              className={toggleClass}
              aria-label={showConfirm ? "Hide password" : "Show password"}
              aria-pressed={showConfirm}
            >
              {showConfirm ? <EyeOff aria-hidden className="h-[18px] w-[18px]" /> : <Eye aria-hidden className="h-[18px] w-[18px]" />}
            </button>
          </div>
        </Field>

        <Field id="userType" label="Role" error={getError("userType")}>
          <select
            {...fieldProps("userType")}
            ref={roleRef}
            value={formData.userType}
            onChange={(e) => handleChange("userType", e.target.value)}
            onKeyDown={roleKeydown}
            className={`${inputClass} cursor-pointer`}
            required
          >
            <option value="" disabled className="bg-[#0B1020]">
              Select a role
            </option>
            {ROLES.map((r) => (
              <option key={r.value} value={r.value} className="bg-[#0B1020]">
                {r.label}
              </option>
            ))}
          </select>
        </Field>

        <Button
          type="submit"
          ref={buttonRef}
          disabled={isSubmitting || !isFormValid}
          className="mt-2 h-12 w-full rounded-xl bg-gradient-to-b from-[#7B5BFF] to-[#5B38E6] text-[15px] font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,0.3)_inset,0_4px_0_#3A21A6,0_14px_26px_-8px_rgba(106,71,245,0.65)] transition-[transform,box-shadow,filter] hover:brightness-110 active:translate-y-[3px] active:shadow-[0_1px_0_rgba(255,255,255,0.3)_inset,0_1px_0_#3A21A6] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0"
        >
          {isSubmitting ? (
            <>
              <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" />
              Creating user
            </>
          ) : (
            <>
              <UserPlus aria-hidden className="mr-2 h-4 w-4" />
              Create user
            </>
          )}
        </Button>
      </form>
    </div>
  );
}
