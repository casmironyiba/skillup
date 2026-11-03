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

export async function sendVerificationEmail(to: string, name: string, token: string) {
  const link = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/verify-email?token=${token}`;
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.warn(`[email] RESEND_API_KEY not set. Verification link for ${to}:\n${link}`);
    return false;
  }

  try {
    const res = await postWithRetry("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM, // e.g. "CodeWithCasmir <no-reply@yourdomain.com>"
        to,
        subject: "Verify your email",
        html: `<p>Hi ${esc(name)},</p>
               <p>Confirm your email to start learning:</p>
               <p><a href="${link}">Verify my email</a></p>
               <p>This link expires in 24 hours.</p>`,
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
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[email] Fallback verification link for ${to}:\n${link}`);
    }
    return false;
  }
}

