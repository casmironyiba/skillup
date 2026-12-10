// lib/email.ts
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function postWithRetry(url: string, init: RequestInit, attempts = 3): Promise<Response> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(8_000) });
      // Retry only on rate-limit or server errors; return everything else as-is
      if (res.status < 500 && res.status !== 429) return res;
      lastErr = new Error(`Resend responded ${res.status}`);
    } catch (err) {
      lastErr = err; // network error or timeout
    }
    if (i < attempts - 1) await sleep(500 * 2 ** i); // 0.5s, then 1s
  }
  throw lastErr;
}

export const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
const PLATFORM = process.env.NEXT_PUBLIC_PLATFORM_NAME || "CodeWithCasmir";

type Mail = { to: string; subject: string; html: string; text: string };

/**
 * One place that talks to Resend. Returns true when the email was accepted, false otherwise. It never throws.
 * `link` is the action link, logged to the terminal when email can't be sent so you can keep testing:
 *   linkWhenNoKey "always": print it whenever RESEND_API_KEY is missing (verification, as before)
 *   linkWhenNoKey "dev":    only outside production (password reset links are secrets, so never in production logs)
 */
async function deliver(mail: Mail, opts: { link?: string; linkWhenNoKey: "always" | "dev"; label: string }) {
  const apiKey = process.env.RESEND_API_KEY;
  const isDev = process.env.NODE_ENV !== "production";

  if (!apiKey) {
    console.warn(`[email] RESEND_API_KEY not set.`);
    if (opts.link && (opts.linkWhenNoKey === "always" || isDev)) {
      console.warn(`[email] ${opts.label} link for ${mail.to}:\n${opts.link}`);
    }
    return false;
  }
  if (!process.env.EMAIL_FROM) console.warn("[email] EMAIL_FROM is not set, so Resend will reject this send.");

  try {
    const res = await postWithRetry("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from:"CodeWithCasmir <no-reply@yourdomain.com>",
          //process.env.EMAIL_FROM, // e.g. 
        to: mail.to,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      }),
    });

    if (!res.ok) {
      console.error("[email] send failed:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] network error:", err);
    // In dev, still surface the link so you can keep testing the flow
    if (opts.link && isDev) console.warn(`[email] Fallback ${opts.label.toLowerCase()} link for ${mail.to}:\n${opts.link}`);
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/*  Shared look for the newer emails                                          */
/* -------------------------------------------------------------------------- */

function layout(title: string, bodyHtml: string) {
  return `<!doctype html><html><body style="margin:0;background:#f4f5fb;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
    <table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:14px;padding:32px">
      <tr><td><p style="margin:0 0 20px;font-size:14px;font-weight:600;color:#6a47f5">${esc(PLATFORM)}</p>
      <h1 style="margin:0 0 12px;font-size:20px">${esc(title)}</h1>${bodyHtml}</td></tr>
    </table>
    <p style="margin:16px 0 0;font-size:12px;color:#64748b">You received this because of activity on your ${esc(PLATFORM)} account.</p>
  </td></tr></table></body></html>`;
}

/* -------------------------------------------------------------------------- */
/*  Emails                                                                    */
/* -------------------------------------------------------------------------- */

export async function sendVerificationEmail(to: string, name: string, token: string) {
  const link = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/verify-email?token=${token}`;

  return deliver(
    {
      to,
      subject: "Verify your email",
      html: `<p>Hi ${esc(name)},</p>
               <p>Confirm your email to start learning:</p>
               <p><a href="${link}">Verify my email</a></p>
               <p>This link expires in 24 hours.</p>`,
      text: `Hi ${name},\n\nConfirm your email to start learning:\n${link}\n\nThis link expires in 24 hours.`,
    },
    { link, linkWhenNoKey: "always", label: "Verification" }
  );
}

export async function sendPasswordResetEmail(to: string, name: string, link: string, minutes = 60) {
  const hello = name ? `Hi ${name},` : "Hi,";
  return deliver(
    {
      to,
      subject: `Reset your ${PLATFORM} password`,
      text: `${hello}\n\nWe got a request to reset your password. Open this link to choose a new one (it works once and expires in ${minutes} minutes):\n\n${link}\n\nIf you didn't ask for this, you can ignore this email. Your password won't change.`,
      html: layout(
        "Reset your password",
        `<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#334155">${esc(hello)} we got a request to reset your password. The link works once and expires in ${minutes} minutes.</p>
       <p style="margin:0 0 24px"><a href="${esc(link)}" style="display:inline-block;background:#6a47f5;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:10px">Choose a new password</a></p>
       <p style="margin:0 0 8px;font-size:13px;color:#64748b">Or paste this link into your browser:</p>
       <p style="margin:0 0 20px;font-size:12px;word-break:break-all;color:#64748b">${esc(link)}</p>
       <p style="margin:0;font-size:13px;color:#64748b">If you didn't ask for this, you can ignore this email. Your password won't change.</p>`
      ),
    },
    { link, linkWhenNoKey: "dev", label: "Password reset" }
  );
}

export async function sendPasswordChangedEmail(to: string, name: string) {
  const hello = name ? `Hi ${name},` : "Hi,";
  return deliver(
    {
      to,
      subject: `Your ${PLATFORM} password was changed`,
      text: `${hello}\n\nThe password on your account was just changed. If this was you, there's nothing to do.\n\nIf it wasn't you, reset your password right away and contact support.`,
      html: layout(
        "Your password was changed",
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155">${esc(hello)} the password on your account was just changed. If this was you, there's nothing to do.</p>
       <p style="margin:0;font-size:14px;line-height:1.6;color:#334155">If it wasn't you, reset your password right away and contact support.</p>`
      ),
    },
    { linkWhenNoKey: "dev", label: "Password changed" }
  );
}
