"use client";

import { useActionState, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Check, Copy, Loader2 } from "lucide-react";
import { Alert, buttonClasses, renderButtonContent, type ButtonSize, type ButtonVariant } from "./ui";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Copy button                                                          */
/* ------------------------------------------------------------------ */

export function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  variant = "soft",
  size = "sm",
  className,
  iconOnly = false,
}: {
  value: string;
  label?: string;
  copiedLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  iconOnly?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const el = document.createElement("textarea");
        el.value = value;
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={buttonClasses(variant, size, className)}
      aria-label={copied ? copiedLabel : `${label}: ${value}`}
      title={label}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {!iconOnly && renderButtonContent(copied ? copiedLabel : label)}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Submit button (works in any <form>)                                  */
/* ------------------------------------------------------------------ */

export function SubmitButton({
  children,
  pendingText,
  variant = "primary",
  size = "md",
  className,
  disabled,
  name,
  value,
  title,
  formNoValidate,
}: {
  children: ReactNode;
  pendingText?: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  disabled?: boolean;
  name?: string;
  value?: string;
  title?: string;
  formNoValidate?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      title={title}
      formNoValidate={formNoValidate}
      disabled={pending || disabled}
      className={buttonClasses(variant, size, className)}
    >
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
      {renderButtonContent(pending ? (pendingText ?? children) : children)}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Generic action form backed by useActionState                         */
/* ------------------------------------------------------------------ */

export type SimpleActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  code?: string;
} | null;

export function ActionForm({
  action,
  children,
  submitLabel,
  pendingLabel,
  hidden,
  className,
  buttonClassName,
  variant = "primary",
  size = "md",
  footer,
  successTone = "success",
  fullWidthButton = false,
}: {
  // Server actions are typed individually; this wrapper stays structurally agnostic.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  action: (state: any, formData: FormData) => Promise<any>;
  children?: ReactNode;
  submitLabel: string;
  pendingLabel?: string;
  hidden?: Record<string, string | number | undefined>;
  className?: string;
  buttonClassName?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  footer?: ReactNode;
  successTone?: "success" | "info";
  fullWidthButton?: boolean;
}) {
  const [state, formAction] = useActionState(action, null as SimpleActionState);
  const message = state && typeof state === "object" && "message" in state ? state.message : undefined;
  const ok = Boolean(state && typeof state === "object" && "ok" in state && state.ok);

  return (
    <form action={formAction} className={className}>
      {hidden &&
        Object.entries(hidden)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => <input key={k} type="hidden" name={k} value={String(v)} />)}
      {children}
      {message && (
        <Alert tone={ok ? successTone : "error"} className="mt-1">
          {message}
        </Alert>
      )}
      <div className={cn("flex flex-wrap items-center gap-2 pt-1", fullWidthButton && "block")}>
        <SubmitButton
          variant={variant}
          size={size}
          className={cn(fullWidthButton && "w-full", buttonClassName)}
          pendingText={pendingLabel}
        >
          {submitLabel}
        </SubmitButton>
        {footer}
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Small confirm-before-submit button for destructive inline forms      */
/* ------------------------------------------------------------------ */

export function ConfirmSubmit({
  children,
  message = "Are you sure? This action is recorded in the audit trail.",
  variant = "dangerSoft",
  size = "sm",
  className,
  pendingText,
}: {
  children: ReactNode;
  message?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  pendingText?: ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      className={buttonClasses(variant, size, className)}
    >
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
      {renderButtonContent(pending ? (pendingText ?? children) : children)}
    </button>
  );
}
