import "server-only";

/**
 * Transactional email sender for MineCore.
 *
 * Supports two free-tier-friendly HTTP providers (no extra npm packages):
 *   - Brevo  (BREVO_API_KEY)   free tier: 300 emails/day (~9,000/month)
 *   - Resend (RESEND_API_KEY)  free tier: 3,000 emails/month
 *
 * Set EMAIL_PROVIDER=brevo|resend to force one, or leave it empty to pick
 * whichever key is present. With no key the message is only written to the
 * server log (preview mode, used by demo mode).
 */

export type EmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type EmailResult = {
  delivered: boolean;
  provider: "brevo" | "resend" | "none";
  preview?: boolean;
  error?: string;
};

function parseSender(from: string): { name: string; email: string } {
  const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from);
  if (match) return { name: match[1] || "MineCore", email: match[2] };
  return { name: "MineCore", email: from.trim() };
}

function currentProvider(): "brevo" | "resend" | "none" {
  const forced = (process.env.EMAIL_PROVIDER ?? "").trim().toLowerCase();
  if (forced === "brevo" && process.env.BREVO_API_KEY) return "brevo";
  if (forced === "resend" && process.env.RESEND_API_KEY) return "resend";
  if (process.env.BREVO_API_KEY) return "brevo";
  if (process.env.RESEND_API_KEY) return "resend";
  return "none";
}

export function emailProviderConfigured() {
  return currentProvider() !== "none";
}

export async function sendEmail(input: EmailInput): Promise<EmailResult> {
  const provider = currentProvider();
  const from = process.env.EMAIL_FROM ?? "MineCore <noreply@minecore.io>";

  if (provider === "none") {
    console.info(`[email:preview] to=${input.to} subject="${input.subject}" (no provider key set)`);
    return { delivered: false, provider: "none", preview: true };
  }

  const sender = parseSender(from);

  try {
    if (provider === "brevo") {
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": process.env.BREVO_API_KEY!,
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({
          sender,
          to: [{ email: input.to }],
          subject: input.subject,
          htmlContent: input.html,
          textContent: input.text,
        }),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        return { delivered: false, provider, error: `Brevo ${res.status}: ${body.slice(0, 200)}` };
      }
      return { delivered: true, provider };
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${process.env.RESEND_API_KEY!}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { delivered: false, provider, error: `Resend ${res.status}: ${body.slice(0, 200)}` };
    }
    return { delivered: true, provider };
  } catch (error) {
    return { delivered: false, provider, error: error instanceof Error ? error.message : "Email send failed" };
  }
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] ?? ch);
}

function layout(title: string, intro: string, code: string, footer: string) {
  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,Helvetica,sans-serif;color:#102a46">
  <div style="max-width:560px;margin:0 auto;padding:32px 16px">
    <div style="background:#091b2e;border-radius:18px 18px 0 0;padding:22px 28px">
      <p style="margin:0;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#d9b66f">MineCore</p>
      <h1 style="margin:8px 0 0;font-size:22px;color:#ffffff">${escapeHtml(title)}</h1>
    </div>
    <div style="background:#ffffff;border-radius:0 0 18px 18px;padding:28px;border:1px solid #e4e9f0;border-top:0">
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#3a4a5d">${escapeHtml(intro)}</p>
      <div style="background:#f8fafc;border:1px solid #d9e2ec;border-radius:14px;padding:18px;text-align:center">
        <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#64748b">Your code</p>
        <p style="margin:0;font-family:Consolas,monospace;font-size:32px;font-weight:700;letter-spacing:0.3em;color:#102a46">${escapeHtml(code)}</p>
      </div>
      <p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#64748b">${escapeHtml(footer)}</p>
    </div>
    <p style="margin:16px 0 0;text-align:center;font-size:11px;color:#8794a6">MineCore Infrastructure Ltd. &middot; Estimated mining output is not guaranteed.</p>
  </div>
</body></html>`;
}

export async function sendVerificationCodeEmail(to: string, name: string, code: string) {
  const subject = `${code} is your MineCore verification code`;
  const text = `Hello ${name},\n\nYour MineCore verification code is ${code}.\nIt expires in 10 minutes. If you did not sign up, ignore this email.\n\nMineCore`;
  const html = layout(
    "Verify your email",
    `Hello ${name}, use this code to verify your email address and activate your MineCore account.`,
    code,
    "This code expires in 10 minutes. Never share it with anyone. If you did not create an account, you can ignore this email.",
  );
  return sendEmail({ to, subject, html, text });
}

export async function sendPasswordResetEmail(to: string, name: string, code: string) {
  const subject = `${code} is your MineCore password reset code`;
  const text = `Hello ${name},\n\nYour MineCore password reset code is ${code}.\nIt expires in 10 minutes. If you did not request this, ignore this email.\n\nMineCore`;
  const html = layout(
    "Reset your password",
    `Hello ${name}, use this code to set a new password for your MineCore account.`,
    code,
    "This code expires in 10 minutes. If you did not ask for a password reset, ignore this email and keep your current password.",
  );
  return sendEmail({ to, subject, html, text });
}
