"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { DEMO_OTP } from "../constants";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_DEFAULT,
  SESSION_MAX_AGE_REMEMBER,
  isDemoMode,
} from "../auth";
import {
  LOCKOUT_MINUTES,
  MAX_LOGIN_ATTEMPTS,
  getAuthBackend,
  type RequestContext,
} from "../auth-backend";
import {
  generateSessionToken,
  generateVerificationCode,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "../auth-crypto";
import { logActivity } from "../demo/log";
import { getDb } from "../demo/store";
import { sendPasswordResetEmail, sendVerificationCodeEmail } from "../email";
import { LEGAL_DOCUMENTS, TERMS_VERSION } from "../legal";
import { getProfileByEmail } from "../repo";

export type AuthState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Email the reset flow was started for (used to link to the reset page). */
  email?: string;
  demoReset?: boolean;
  /** Submitted text fields echoed back so a failed submit does not clear the form. */
  values?: Record<string, string>;
} | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_TTL_MINUTES = 10;

function isSafeNext(next: string | null | undefined, prefix: string) {
  return Boolean(next && next.startsWith(prefix) && !next.startsWith("//"));
}

function isRedirectError(error: unknown) {
  const digest = (error as { digest?: string } | null)?.digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

async function requestContext(): Promise<RequestContext> {
  try {
    const h = await headers();
    return {
      ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: h.get("user-agent"),
    };
  } catch {
    return { ip: null, userAgent: null };
  }
}

async function startSession(userId: string, email: string, remember: boolean) {
  const backend = getAuthBackend();
  const ctx = await requestContext();
  const token = generateSessionToken();
  const maxAge = remember ? SESSION_MAX_AGE_REMEMBER : SESSION_MAX_AGE_DEFAULT;
  const expiresAt = new Date(Date.now() + maxAge * 1000).toISOString();

  await backend.createSession({
    userId,
    tokenHash: sha256Hex(token),
    remember,
    expiresAt,
    ctx,
  });
  await backend.recordLoginSuccess({ userId, email, ctx });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
}

export async function clearSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      await getAuthBackend().revokeSession(sha256Hex(token));
    } catch {
      // ignore - cookie is cleared below
    }
  }
  store.delete(SESSION_COOKIE);
}

/* ------------------------------------------------------------------ */
/* Login                                                               */
/* ------------------------------------------------------------------ */

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const remember = formData.get("remember") === "on" || formData.get("remember") === "true";
  const next = String(formData.get("next") ?? "");

  const fieldErrors: Record<string, string> = {};
  if (!email) fieldErrors.email = "Enter your email address.";
  else if (!EMAIL_RE.test(email)) fieldErrors.email = "That email address doesn't look right.";
  if (!password) fieldErrors.password = "Enter your password.";
  const values = { email };
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors, values };

  const backend = getAuthBackend();
  let record;
  try {
    record = await backend.findUserByEmail(email);
  } catch {
    return { ok: false, message: "Sign-in is temporarily unavailable. Try again shortly." };
  }

  const genericError = "Incorrect email or password. Check your details and try again.";
  if (!record || !record.passwordHash) return { ok: false, message: genericError, values };

  if (record.lockedUntil && new Date(record.lockedUntil).getTime() > Date.now()) {
    const minutes = Math.max(1, Math.ceil((new Date(record.lockedUntil).getTime() - Date.now()) / 60_000));
    return {
      ok: false,
      message: `Too many failed sign-in attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      values,
    };
  }

  if (!verifyPassword(password, record.passwordHash)) {
    const ctx = await requestContext();
    const locked = await backend.recordLoginFailed({
      userId: record.profile.id,
      email,
      maxAttempts: MAX_LOGIN_ATTEMPTS,
      lockMinutes: LOCKOUT_MINUTES,
      ctx,
    });
    if (locked) {
      return {
        ok: false,
        message: `Too many failed sign-in attempts. This account is locked for ${LOCKOUT_MINUTES} minutes.`,
        values,
      };
    }
    return { ok: false, message: genericError, values };
  }

  const profile = record.profile;
  if (profile.status === "suspended") {
    return { ok: false, message: "This account is suspended. Contact support to resolve the restriction." };
  }
  if (profile.role !== "customer" && profile.status !== "active") {
    return { ok: false, message: "This administrator account is not active." };
  }

  if (isDemoMode()) {
    logActivity({
      userId: profile.id,
      actorName: profile.fullName,
      actorType: profile.role === "customer" ? "customer" : "admin",
      category: "auth",
      action: "Login",
      description: `${profile.role === "customer" ? "Customer" : "Administrator"} signed in.`,
    });
  }

  await startSession(profile.id, profile.email, remember);

  if (profile.role !== "customer") {
    redirect(isSafeNext(next, "/admin") ? next : "/admin");
  }
  if (profile.status === "pending") {
    redirect("/verify-email");
  }
  redirect(isSafeNext(next, "/dashboard") ? next : "/dashboard");
}

export async function demoLoginAction(formData: FormData) {
  if (!isDemoMode()) redirect("/login");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const profile = getProfileByEmail(email);
  if (!profile || profile.status === "suspended") redirect("/login?error=demo-unavailable");

  logActivity({
    userId: profile.id,
    actorName: profile.fullName,
    actorType: profile.role === "customer" ? "customer" : "admin",
    category: "auth",
    action: "Login",
    description: "Signed in with a demo account.",
  });

  await startSession(profile.id, profile.email, true);
  redirect(profile.role === "customer" ? "/dashboard" : "/admin");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

/* ------------------------------------------------------------------ */
/* Registration (referral-gated)                                       */
/* ------------------------------------------------------------------ */

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const country = String(formData.get("country") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");
  const referralCode = String(formData.get("referralCode") ?? "").trim().toUpperCase();
  const terms = formData.get("terms");
  const values = { fullName, email, phone, country };

  const fieldErrors: Record<string, string> = {};
  if (fullName.split(/\s+/).filter(Boolean).length < 2) fieldErrors.fullName = "Enter your first and last name.";
  if (!EMAIL_RE.test(email)) fieldErrors.email = "Enter a valid email address.";
  if (phone.replace(/\D/g, "").length < 8) fieldErrors.phone = "Enter a valid phone number.";
  if (!country) fieldErrors.country = "Select your country.";
  if (password.length < 8) fieldErrors.password = "Use at least 8 characters.";
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) fieldErrors.password = "Include at least one letter and one number.";
  if (password !== confirm) fieldErrors.confirmPassword = "Passwords do not match.";
  if (!referralCode) fieldErrors.referralCode = "An admin referral code is required to create an account.";
  if (!terms) fieldErrors.terms = "You must read and accept the Terms and Conditions, Privacy Policy and Mining Risk Disclosure.";

  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors, values };

  const backend = getAuthBackend();
  const ctx = await requestContext();

  try {
    const existing = await backend.findUserByEmail(email);
    if (existing) {
      return { ok: false, fieldErrors: { email: "An account with this email already exists. Sign in instead." }, values };
    }
    const admin = await backend.findAdminByReferralCode(referralCode);
    if (!admin) {
      return {
        ok: false,
        fieldErrors: { referralCode: "That referral code is not valid. Ask your administrator for their sign-up link." },
        values,
      };
    }

    const profile = await backend.createCustomer({
      fullName,
      email,
      phone,
      country,
      adminId: admin.id,
      passwordHash: hashPassword(password),
      termsVersion: TERMS_VERSION,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });

    // Record acceptance of every legal document shown on the sign-up form.
    for (const doc of LEGAL_DOCUMENTS) {
      if (doc.slug === "terms") continue; // already stored with the signup row
      try {
        await backend.recordTerms({ userId: profile.id, slug: doc.slug, version: doc.version, ctx });
      } catch {
        // acceptance of the Terms is the hard requirement; other docs are best-effort
      }
    }

    const code = isDemoMode() ? DEMO_OTP : generateVerificationCode();
    await backend.issueCode({
      userId: profile.id,
      email,
      purpose: "signup",
      codeHash: sha256Hex(code),
      ttlMinutes: CODE_TTL_MINUTES,
    });

    const sent = await sendVerificationCodeEmail(email, fullName, code);
    if (!sent.delivered && !sent.preview) {
      console.error("[auth] verification email failed:", sent.error);
    }

    await startSession(profile.id, profile.email, true);
    redirect("/verify-email");
  } catch (error) {
    if (isRedirectError(error)) throw error;
    if (error instanceof Error && error.message === "EMAIL_TAKEN") {
      return { ok: false, fieldErrors: { email: "An account with this email already exists. Sign in instead." }, values };
    }
    if (error instanceof Error && error.message === "REFERRAL_INVALID") {
      return {
        ok: false,
        fieldErrors: { referralCode: "That referral code is not valid. Ask your administrator for their sign-up link." },
        values,
      };
    }
    return { ok: false, message: "We couldn't create your account right now. Try again shortly.", values };
  }
}

/* ------------------------------------------------------------------ */
/* Email / OTP verification                                            */
/* ------------------------------------------------------------------ */

function codeErrorMessage(message: string) {
  if (message === "CODE_EXPIRED") return "That code has expired. Request a new code.";
  if (message === "TOO_MANY_ATTEMPTS") return "Too many incorrect attempts. Request a new code.";
  return "That code is incorrect. Check the code and try again.";
}

export async function verifyOtpAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");
  if (code.length !== 6) return { ok: false, message: "Enter the 6-digit verification code." };

  const backend = getAuthBackend();
  let email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (token) {
      const current = await backend.getSessionUser(sha256Hex(token));
      email = current?.email.toLowerCase() ?? "";
    }
  }
  if (!email) return { ok: false, message: "Your session expired. Sign in and try again." };

  try {
    const result = await backend.consumeCode({
      email,
      purpose: "signup",
      codeHash: sha256Hex(code),
    });
    if (!result.ok) return { ok: false, message: codeErrorMessage(result.message) };

    const profile = result.userId
      ? await backend.findProfileById(result.userId)
      : (await backend.findUserByEmail(email))?.profile ?? null;
    if (!profile) return { ok: false, message: "Account not found. Sign in and try again." };
    if (profile.status === "suspended") {
      return { ok: false, message: "This account is suspended. Contact support to resolve the restriction." };
    }

    await startSession(profile.id, profile.email, true);
    redirect(profile.role === "customer" ? "/dashboard" : "/admin");
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return { ok: false, message: "We couldn't verify that code right now. Try again shortly." };
  }
}

export async function resendOtpAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Enter a valid email address." };

  const backend = getAuthBackend();
  try {
    const record = await backend.findUserByEmail(email);
    if (!record) {
      return { ok: true, message: "If that account is waiting for verification, a new code is on its way." };
    }
    if (record.profile.status !== "pending") {
      return { ok: false, message: "This email address is already verified. Sign in instead." };
    }
    const code = isDemoMode() ? DEMO_OTP : generateVerificationCode();
    await backend.issueCode({
      userId: record.profile.id,
      email,
      purpose: "signup",
      codeHash: sha256Hex(code),
      ttlMinutes: CODE_TTL_MINUTES,
    });
    const sent = await sendVerificationCodeEmail(email, record.profile.fullName, code);
    if (!sent.delivered && !sent.preview) {
      return { ok: false, message: "We couldn't send the code right now. Try again shortly." };
    }
    return {
      ok: true,
      message: isDemoMode()
        ? `A new 6-digit code was sent. Demo code: ${DEMO_OTP}`
        : "A new verification code is on its way. It expires in 10 minutes.",
    };
  } catch {
    return { ok: false, message: "We couldn't resend the code. Try again shortly." };
  }
}

/* ------------------------------------------------------------------ */
/* Password reset (email code)                                         */
/* ------------------------------------------------------------------ */

export async function forgotPasswordAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, fieldErrors: { email: "Enter a valid email address." }, values: { email } };

  const backend = getAuthBackend();
  const genericMessage = "If an account exists for that email, a 6-digit reset code is on its way.";
  try {
    const record = await backend.findUserByEmail(email);
    if (record && record.profile.status !== "suspended") {
      const code = isDemoMode() ? DEMO_OTP : generateVerificationCode();
      await backend.issueCode({
        userId: record.profile.id,
        email,
        purpose: "password_reset",
        codeHash: sha256Hex(code),
        ttlMinutes: CODE_TTL_MINUTES,
      });
      const sent = await sendPasswordResetEmail(email, record.profile.fullName, code);
      if (!sent.delivered && !sent.preview) {
        console.error("[auth] reset email failed:", sent.error);
      }
      return {
        ok: true,
        email,
        demoReset: isDemoMode(),
        message: isDemoMode()
          ? `Demo mode: no email is sent. Use code ${DEMO_OTP} on the next step to choose a new password.`
          : genericMessage,
      };
    }
    return { ok: true, email, message: genericMessage };
  } catch {
    return { ok: true, email, message: genericMessage };
  }
}

export async function resetPasswordAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  const fieldErrors: Record<string, string> = {};
  if (!EMAIL_RE.test(email)) fieldErrors.email = "Enter the email address for your account.";
  if (code.length !== 6) fieldErrors.code = "Enter the 6-digit reset code.";
  if (password.length < 8) fieldErrors.password = "Use at least 8 characters.";
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) fieldErrors.password = "Include at least one letter and one number.";
  if (password !== confirm) fieldErrors.confirmPassword = "Passwords do not match.";
  const values = { email };
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors, values };

  const backend = getAuthBackend();
  try {
    const result = await backend.consumeCode({
      email,
      purpose: "password_reset",
      codeHash: sha256Hex(code),
    });
    if (!result.ok || !result.userId) {
      return { ok: false, message: codeErrorMessage(result.message), values };
    }
    await backend.setPassword(result.userId, hashPassword(password));

    const profile = await backend.findProfileById(result.userId);
    if (profile && isDemoMode()) {
      logActivity({
        userId: profile.id,
        actorName: profile.fullName,
        actorType: profile.role === "customer" ? "customer" : "admin",
        category: "security",
        action: "Password reset",
        description: "Password was changed with an email verification code.",
      });
    }
    return { ok: true, message: "Password updated. You can now sign in with your new password." };
  } catch {
    return { ok: false, message: "We couldn't update your password. Request a new reset code.", values };
  }
}

export async function demoHintPassword() {
  return isDemoMode() ? getDb().profiles[0]?.email ?? "" : "";
}
