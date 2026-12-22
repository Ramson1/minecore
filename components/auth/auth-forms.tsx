"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  MailCheck,
  ShieldCheck,
} from "lucide-react";

import { SubmitButton } from "@/components/controls";
import { Alert, Checkbox, Field, Input, Select, buttonClasses } from "@/components/ui";
import {
  demoLoginAction,
  forgotPasswordAction,
  loginAction,
  registerAction,
  resendOtpAction,
  resetPasswordAction,
  verifyOtpAction,
  type AuthState,
} from "@/lib/actions/auth";

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

export const COUNTRIES = [
  "Nigeria",
  "Ghana",
  "Kenya",
  "South Africa",
  "United Kingdom",
  "United States",
  "Canada",
  "United Arab Emirates",
  "Germany",
  "India",
  "Other",
];

function FormError({ state }: { state: AuthState }) {
  if (!state || state.ok || !state.message) return null;
  return (
    <Alert tone="error" className="mb-1">
      {state.message}
    </Alert>
  );
}

function FormSuccess({ state, children }: { state: AuthState; children?: ReactNode }) {
  if (!state || !state.ok) return null;
  return (
    <Alert tone="success" icon={CheckCircle2} className="mb-1">
      {children ?? state.message}
    </Alert>
  );
}

function PasswordInput({
  id,
  name,
  autoComplete,
  placeholder,
  invalid,
  onChange,
  value,
}: {
  id: string;
  name: string;
  autoComplete: string;
  placeholder?: string;
  invalid?: boolean;
  onChange?: (v: string) => void;
  value?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        name={name}
        type={show ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        invalid={invalid}
        className="pr-12"
        required
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        value={value}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute right-1.5 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[9px] text-muted transition-colors hover:bg-[#eef3f8] hover:text-ink"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Login                                                               */
/* ------------------------------------------------------------------ */

export interface DemoAccountCard {
  email: string;
  label: string;
  description: string;
  role: string;
}

export function LoginForm({
  next,
  demo,
  demoAccounts,
}: {
  next?: string;
  demo: boolean;
  demoAccounts: DemoAccountCard[];
}) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(loginAction, null);
  const fe = state?.fieldErrors ?? {};

  return (
    <div>
      <form action={formAction} className="space-y-4" noValidate>
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <FormError state={state} />

        <Field label="Email address" htmlFor="login-email" error={fe.email} required>
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            defaultValue={state?.values?.email}
            invalid={Boolean(fe.email)}
            required
          />
        </Field>

        <Field label="Password" htmlFor="login-password" error={fe.password} required>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            placeholder="Your password"
            invalid={Boolean(fe.password)}
          />
        </Field>

        <div className="flex items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-2">
            <input type="checkbox" name="remember" defaultChecked className="h-4 w-4 rounded border-[#c3cedb] accent-[#174b78]" />
            Keep me signed in
          </label>
          <Link href="/forgot-password" className="text-[13px] font-semibold text-royal hover:text-navy">
            Forgot password?
          </Link>
        </div>

        <SubmitButton variant="gold" size="lg" className="w-full" pendingText="Signing in…">
          Sign in <ArrowRight className="h-4 w-4" />
        </SubmitButton>
      </form>

      {demo && demoAccounts.length > 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-[#d7c5a3] bg-[#fbf7ef] p-4">
          <div className="flex items-start gap-2">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-goldink" aria-hidden="true" />
            <div>
              <p className="text-[12.5px] font-bold text-[#5c4720]">Demo mode - one-click sign in</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-[#7a6338]">
                Seeded demo accounts with sample data. Password for all accounts:{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11.5px] text-ink">MineCore#2026</code>
              </p>
            </div>
          </div>
          <div className="mt-3.5 grid gap-2">
            {demoAccounts.map((a) => (
              <form key={a.email} action={demoLoginAction}>
                <input type="hidden" name="email" value={a.email} />
                <button
                  type="submit"
                  className="group flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border border-[#e6d8bf] bg-white px-3.5 py-2 text-left shadow-[0_1px_2px_rgba(9,27,46,0.04)] transition hover:border-[#c9a86b] hover:shadow-[0_10px_22px_-16px_rgba(16,42,70,0.5)]"
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[13.5px] font-bold text-ink">{a.label}</span>
                      <span className="shrink-0 rounded-full bg-[#eef3f8] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#4b596b]">
                        {a.role}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-[11.5px] text-muted">
                      {a.email} &middot; {a.description}
                    </span>
                  </span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[#b58a4a] transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              </form>
            ))}
          </div>
        </div>
      )}

      <p className="mt-6 text-center text-[13.5px] text-muted">
        New to MineCore?{" "}
        <Link href="/register" className="font-semibold text-royal hover:text-navy">
          Create an account
        </Link>{" "}
        with an administrator referral code.
      </p>

      {pending && (
        <span className="sr-only" aria-live="polite">
          Signing you in.
        </span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Register                                                            */
/* ------------------------------------------------------------------ */

function passwordScore(pw: string): number {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  return score;
}

function StrengthBar({ password }: { password: string }) {
  if (!password) return null;
  const score = passwordScore(password);
  const tone = score <= 1 ? "bg-[#D94C4C]" : score === 2 ? "bg-[#E5A13B]" : "bg-[#16A36A]";
  return (
    <div className="grid grid-cols-4 gap-1" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`h-0.5 rounded-full ${i < score ? tone : "bg-[#e6eaf0]"}`} />
      ))}
    </div>
  );
}

export function RegisterForm({
  referralCode,
  adminName,
}: {
  referralCode: string;
  adminName: string;
}) {
  const [state, formAction] = useActionState<AuthState, FormData>(registerAction, null);
  const fe = state?.fieldErrors ?? {};
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [country, setCountry] = useState("");

  // React resets form controls after a server action. Restore the chosen
  // country in the DOM so the user does not have to pick it again.
  useEffect(() => {
    if (!state || !country) return;
    const el = document.getElementById("reg-country") as HTMLSelectElement | null;
    if (el && el.value !== country) el.value = country;
  }, [state, country]);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="referralCode" value={referralCode} />
      <FormError state={state} />

      <div className="flex items-start gap-2.5 rounded-2xl border border-[#b7e2cd] bg-[#ecf8f2] px-3.5 py-3 text-[12.5px] leading-relaxed text-[#0f6a46]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          You are registering under <strong className="font-bold">{adminName}</strong> with referral code{" "}
          <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11.5px] font-semibold text-ink">
            {referralCode}
          </code>
          . They will be your account&apos;s administrator.
        </div>
      </div>

      <Field label="Full name" htmlFor="reg-name" error={fe.fullName} required>
        <Input
          id="reg-name"
          name="fullName"
          type="text"
          autoComplete="name"
          placeholder="Amara Johnson"
          defaultValue={state?.values?.fullName}
          invalid={Boolean(fe.fullName)}
          required
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email address" htmlFor="reg-email" error={fe.email} required>
          <Input
            id="reg-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            defaultValue={state?.values?.email}
            invalid={Boolean(fe.email)}
            required
          />
        </Field>
        <Field label="Phone number" htmlFor="reg-phone" error={fe.phone} required>
          <Input
            id="reg-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+234 800 000 0000"
            defaultValue={state?.values?.phone}
            invalid={Boolean(fe.phone)}
            required
          />
        </Field>
      </div>

      <Field label="Country of residence" htmlFor="reg-country" error={fe.country} required>
        <Select
          id="reg-country"
          name="country"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          invalid={Boolean(fe.country)}
          required
        >
          <option value="" disabled>
            Select your country
          </option>
          {COUNTRIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Password"
          htmlFor="reg-password"
          error={fe.password}
          hint="At least 8 characters, with a letter and a number."
          required
        >
          <PasswordInput
            id="reg-password"
            name="password"
            autoComplete="new-password"
            placeholder="Create a password"
            invalid={Boolean(fe.password)}
            onChange={setPassword}
            value={password}
          />
        </Field>
        <Field label="Confirm password" htmlFor="reg-confirm" error={fe.confirmPassword} required>
          <PasswordInput
            id="reg-confirm"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Repeat your password"
            invalid={Boolean(fe.confirmPassword)}
            onChange={setConfirmPassword}
            value={confirmPassword}
          />
        </Field>
      </div>

      <StrengthBar password={password} />

      <div>
        <Checkbox
          name="terms"
          required
          label={
            <>
              I agree to the{" "}
              <Link
                href="/legal/terms"
                className="font-semibold text-royal underline underline-offset-2"
                target="_blank"
                rel="noopener noreferrer"
              >
                Terms of Service
              </Link>
              ,{" "}
              <Link
                href="/legal/privacy"
                className="font-semibold text-royal underline underline-offset-2"
                target="_blank"
                rel="noopener noreferrer"
              >
                Privacy Policy
              </Link>{" "}
              and{" "}
              <Link
                href="/legal/mining-risk-disclosure"
                className="font-semibold text-royal underline underline-offset-2"
                target="_blank"
                rel="noopener noreferrer"
              >
                Mining Risk Disclosure
              </Link>
              . I understand estimated output is not guaranteed and I may lose the rental cost.
            </>
          }
        />
        {fe.terms && <p className="mt-1.5 text-[12.5px] font-medium text-error-ink">{fe.terms}</p>}
      </div>

      <SubmitButton variant="gold" size="lg" className="w-full" pendingText="Creating account…">
        Create account <ArrowRight className="h-4 w-4" />
      </SubmitButton>

      <p className="text-center text-[12px] leading-relaxed text-muted">
        After registering, you&apos;ll verify your email with a 6-digit code to activate your account.
      </p>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Verify email / OTP                                                  */
/* ------------------------------------------------------------------ */

const OTP_LENGTH = 6;

function OtpCells({ name, id }: { name: string; id: string }) {
  const [digits, setDigits] = useState<string[]>(() => Array<string>(OTP_LENGTH).fill(""));
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  function handleChange(index: number, raw: string) {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }
    if (clean.length > 1) {
      const fill = clean.slice(0, OTP_LENGTH - index).split("");
      setDigits((prev) => {
        const next = [...prev];
        fill.forEach((d, k) => {
          next[index + k] = d;
        });
        return next;
      });
      refs.current[Math.min(OTP_LENGTH - 1, index + fill.length)]?.focus();
      return;
    }
    setDigits((prev) => {
      const next = [...prev];
      next[index] = clean;
      return next;
    });
    if (index < OTP_LENGTH - 1) refs.current[index + 1]?.focus();
  }

  function handleKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      e.preventDefault();
      setDigits((prev) => {
        const next = [...prev];
        next[index - 1] = "";
        return next;
      });
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      e.preventDefault();
      refs.current[index + 1]?.focus();
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    e.preventDefault();
    const fill = pasted.slice(0, OTP_LENGTH).split("");
    setDigits(() => {
      const next = Array<string>(OTP_LENGTH).fill("");
      fill.forEach((d, k) => {
        next[k] = d;
      });
      return next;
    });
    refs.current[Math.min(OTP_LENGTH - 1, fill.length)]?.focus();
  }

  return (
    <div>
      <input type="hidden" name={name} value={digits.join("")} />
      <div className="flex justify-between gap-2" role="group" aria-label="6-digit verification code">
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={i === 0 ? id : undefined}
            type="text"
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            pattern="[0-9]*"
            maxLength={1}
            value={digit}
            aria-label={`Digit ${i + 1} of ${OTP_LENGTH}`}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.currentTarget.select()}
            className="h-16 w-12 rounded-[14px] border border-[#d9e0e8] bg-white text-center font-mono text-[24px] font-semibold leading-none text-ink shadow-[0_1px_2px_rgba(9,27,46,0.04)] outline-none transition-[border-color,box-shadow] duration-150 focus:border-[#102a46] focus:ring-[3px] focus:ring-[#102a46]/12 sm:w-14"
          />
        ))}
      </div>
    </div>
  );
}

export function VerifyForm({
  email,
  demoOtp,
}: {
  email: string;
  demoOtp?: string;
}) {
  const [state, formAction] = useActionState<AuthState, FormData>(verifyOtpAction, null);
  const [resendState, resendAction, resendPending] = useActionState<AuthState, FormData>(resendOtpAction, null);

  return (
    <div>
      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-[#bcd7ef] bg-[#eef6fc] px-4 py-3.5 text-[13px] leading-relaxed text-[#154a78]">
        <MailCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          We sent a 6-digit verification code to <strong className="font-bold">{email}</strong>. Enter it below to
          activate your account.
          {demoOtp && (
            <span className="mt-1 block text-[12.5px] text-[#1d5f9e]">
              Demo mode: use code{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11.5px] font-bold text-ink">{demoOtp}</code>
            </span>
          )}
        </div>
      </div>

      <form action={formAction} className="space-y-4">
        <FormError state={state} />
        <input type="hidden" name="email" value={email} />
        <Field label="Verification code" htmlFor="otp-code" required>
          <OtpCells id="otp-code" name="code" />
        </Field>
        <SubmitButton variant="gold" size="lg" className="w-full" pendingText="Verifying…">
          Verify email <ArrowRight className="h-4 w-4" />
        </SubmitButton>
      </form>

      <div className="mt-5 rounded-2xl border border-line bg-[#f8fafc] p-4">
        <form action={resendAction} className="flex flex-wrap items-center justify-between gap-3">
          <input type="hidden" name="email" value={email} />
          <p className="text-[12.5px] text-muted">Didn&apos;t get the code? Check spam or resend it.</p>
          <SubmitButton variant="outline" size="sm" pendingText="Sending…" disabled={resendPending}>
            Resend code
          </SubmitButton>
        </form>
        {resendState?.message && (
          <Alert tone={resendState.ok ? "success" : "error"} className="mt-3">
            {resendState.message}
          </Alert>
        )}
      </div>

      <p className="mt-5 text-center text-[13px] text-muted">
        Wrong email?{" "}
        <Link href="/login" className="font-semibold text-royal hover:text-navy">
          Sign in with a different account
        </Link>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Forgot password                                                     */
/* ------------------------------------------------------------------ */

export function ForgotForm() {
  const [state, formAction] = useActionState<AuthState, FormData>(forgotPasswordAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormSuccess state={state} />
      <FormError state={state} />
      {state?.ok && (
        <Link
          href={`/reset-password${state.email ? `?email=${encodeURIComponent(state.email)}` : ""}`}
          className={buttonClasses("primary", "lg", "w-full")}
        >
          Enter reset code <ArrowRight className="h-4 w-4" />
        </Link>
      )}
      {!state?.ok && (
        <>
          <Field label="Email address" htmlFor="fp-email" error={fe.email} required>
            <Input
              id="fp-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              defaultValue={state?.values?.email}
              invalid={Boolean(fe.email)}
              required
            />
          </Field>
          <SubmitButton variant="gold" size="lg" className="w-full" pendingText="Sending…">
            Send reset code <ArrowRight className="h-4 w-4" />
          </SubmitButton>
        </>
      )}
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Reset password                                                      */
/* ------------------------------------------------------------------ */

export function ResetForm({ email = "" }: { email?: string }) {
  const [state, formAction] = useActionState<AuthState, FormData>(resetPasswordAction, null);
  const fe = state?.fieldErrors ?? {};
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormSuccess state={state} />
      <FormError state={state} />
      {state?.ok ? (
        <Link href="/login" className={buttonClasses("primary", "lg", "w-full")}>
          Continue to sign in <ArrowRight className="h-4 w-4" />
        </Link>
      ) : (
        <>
          <Field label="Email address" htmlFor="rp-email" error={fe.email} required>
            <Input
              id="rp-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              defaultValue={state?.values?.email ?? email}
              invalid={Boolean(fe.email)}
              required
            />
          </Field>
          <Field label="6-digit reset code" htmlFor="rp-code" error={fe.code} hint="Sent to your email. It expires in 10 minutes." required>
            <Input
              id="rp-code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={6}
              placeholder="000000"
              className="font-mono tracking-[0.3em]"
              invalid={Boolean(fe.code)}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
          </Field>
          <Field
            label="New password"
            htmlFor="rp-password"
            error={fe.password}
            hint="At least 8 characters, with a letter and a number."
            required
          >
            <PasswordInput
              id="rp-password"
              name="password"
              autoComplete="new-password"
              placeholder="New password"
              invalid={Boolean(fe.password)}
              onChange={setPassword}
              value={password}
            />
          </Field>
          <Field label="Confirm new password" htmlFor="rp-confirm" error={fe.confirmPassword} required>
            <PasswordInput
              id="rp-confirm"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Repeat new password"
              invalid={Boolean(fe.confirmPassword)}
              onChange={setConfirmPassword}
              value={confirmPassword}
            />
          </Field>
          <SubmitButton variant="gold" size="lg" className="w-full" pendingText="Updating…">
            Update password <ArrowRight className="h-4 w-4" />
          </SubmitButton>
        </>
      )}
    </form>
  );
}

/* Spinner re-export kept for the referral gate */
export function InlineSpinner() {
  return <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />;
}
