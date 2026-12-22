import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  BadgeCheck,
  Banknote,
  BellRing,
  Building2,
  Clock,
  Coins,
  KeyRound,
  Laptop,
  MapPin,
  ShieldCheck,
  ShieldAlert,
  Trash2,
  UserRound,
  Wallet,
} from "lucide-react";

import { ConfirmSubmit } from "@/components/controls";
import {
  BankAccountForm,
  NotificationPrefsForm,
  PasswordForm,
  PayoutAddressForm,
  ProfileForm,
  TwoFactorForm,
} from "@/components/forms/account-forms";
import {
  Alert,
  Avatar,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  StatusBadge,
  buttonClasses,
} from "@/components/ui";
import {
  removeBankAccountAction,
  removePayoutAddressAction,
  revokeSessionAction,
} from "@/lib/actions/customer";
import { isDemoMode, requireCustomer } from "@/lib/auth";
import { getDb } from "@/lib/demo/store";
import { roleLabel } from "@/lib/constants";
import { getProfile } from "@/lib/repo";
import { formatDate, formatDateTime, timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Profile & settings",
  description: "Manage your MineCore profile, security, payout methods and notification preferences.",
};

const SECTIONS = [
  { id: "profile", label: "Profile" },
  { id: "account", label: "Account status" },
  { id: "security", label: "Security" },
  { id: "payments", label: "Payment methods" },
  { id: "notifications", label: "Notifications" },
  { id: "sessions", label: "Sessions & activity" },
];

export default async function ProfilePage() {
  const user = await requireCustomer();
  const db = getDb();
  const profile = getProfile(user.id) ?? user;
  const admin = profile.adminId ? getProfile(profile.adminId) ?? null : null;
  const bankAccounts = db.bankAccounts.filter((b) => b.userId === user.id);
  const payoutAddresses = db.payoutAddresses.filter((p) => p.userId === user.id);
  const sessions = db.sessions.filter((s) => s.userId === user.id);
  const logins = db.loginHistory.filter((l) => l.userId === user.id).slice(0, 6);
  const activity = db.activity.filter((a) => a.userId === user.id).slice(0, 8);
  const demo = isDemoMode();

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Profile & settings"
        description="Update your personal details, review verification status, secure your account and manage saved payout methods."
      />

      {/* Identity strip */}
      <Card className="mb-5 overflow-hidden">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={profile.fullName} tone={profile.avatarTone} size="lg" />
            <div className="min-w-0">
              <p className="truncate font-display text-[19px] font-extrabold tracking-[-0.02em] text-ink">{profile.fullName}</p>
              <p className="truncate text-[13px] text-muted-strong">{profile.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Badge tone="info">{roleLabel(profile.role)}</Badge>
                <StatusBadge status={profile.kycStatus} />
                <Badge tone="gold">Referral {admin?.referralCode ?? "—"}</Badge>
              </div>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-[12px] sm:text-right">
            <div>
              <dt className="text-muted-strong">Member since</dt>
              <dd className="font-semibold text-ink num">{formatDate(profile.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-muted-strong">Last sign-in</dt>
              <dd className="font-semibold text-ink num">{formatDateTime(profile.lastLoginAt)}</dd>
            </div>
            <div>
              <dt className="text-muted-strong">Your administrator</dt>
              <dd className="font-semibold text-ink">{admin?.fullName ?? "MineCore team"}</dd>
            </div>
            <div>
              <dt className="text-muted-strong">Country</dt>
              <dd className="font-semibold text-ink">{profile.country}</dd>
            </div>
          </dl>
        </div>
      </Card>

      {/* Section jump nav */}
      <nav aria-label="Settings sections" className="no-scrollbar -mx-1 mb-5 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="inline-flex min-h-10 shrink-0 items-center rounded-xl border border-line bg-white px-3.5 text-[12.5px] font-semibold text-muted-strong transition-colors hover:border-royal hover:text-royal"
          >
            {s.label}
          </a>
        ))}
      </nav>

      <div className="space-y-5">
        {/* Profile */}
        <Card id="profile" className="scroll-mt-24">
          <CardHeader
            title="Personal details"
            description="Your name appears on contracts, tickets and withdrawal records."
            icon={UserRound}
          />
          <div className="border-t border-line px-5 pb-6 pt-5 sm:px-6">
            <ProfileForm profile={profile} />
          </div>
        </Card>

        {/* Account status */}
        <Card id="account" className="scroll-mt-24">
          <CardHeader
            title="Account & verification status"
            description="Your account status and identity verification level control which actions are available."
            icon={BadgeCheck}
          />
          <div className="grid gap-px border-t border-line bg-line md:grid-cols-3">
            <div className="bg-white px-5 py-4">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Account status</p>
              <div className="mt-2 flex items-center gap-2">
                <StatusBadge status={profile.status} />
                <span className="text-[12px] text-muted-strong">
                  {profile.status === "active"
                    ? "Deposits, rentals and withdrawals enabled (withdrawals need KYC)."
                    : profile.status === "restricted"
                      ? "Withdrawals paused while under review."
                      : "Deposits, rentals and withdrawals unavailable."}
                </span>
              </div>
            </div>
            <div className="bg-white px-5 py-4">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Identity verification (KYC)</p>
              <div className="mt-2 flex items-center gap-2">
                <StatusBadge status={profile.kycStatus} />
                <span className="text-[12px] text-muted-strong">
                  {profile.kycStatus === "verified"
                    ? "Withdrawals unlocked."
                    : profile.kycStatus === "pending"
                      ? "Under review by compliance."
                      : profile.kycStatus === "rejected"
                        ? "Please contact support."
                        : "Required before your first withdrawal."}
                </span>
              </div>
            </div>
            <div className="bg-white px-5 py-4">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Referral enrollment</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-muted-strong">
                <Badge tone="gold">{admin?.referralCode ?? "—"}</Badge>
                <span>
                  Registered under {admin?.fullName ?? "MineCore"}.{" "}
                  <Link href="/dashboard/support" className="font-semibold text-royal underline underline-offset-2">
                    Questions?
                  </Link>
                </span>
              </div>
            </div>
          </div>
          {profile.kycStatus !== "verified" && (
            <div className="border-t border-line px-5 py-4 sm:px-6">
              <Alert tone="warning" icon={ShieldAlert}>
                Identity verification is reviewed by our compliance team. Open a support ticket from the KYC
                verification category if you need to submit documents or check the status of a review.
              </Alert>
            </div>
          )}
        </Card>

        {/* Security */}
        <Card id="security" className="scroll-mt-24">
          <CardHeader
            title="Security"
            description="Two-factor authentication and password controls for your account."
            icon={ShieldCheck}
          />
          <div className="grid gap-px border-t border-line bg-line lg:grid-cols-2">
            <div className="min-w-0 bg-white px-5 py-5 sm:px-6">
              <h3 className="mb-4 flex items-center gap-2 font-display text-[14.5px] font-bold text-ink">
                <ShieldCheck className="h-4 w-4 text-royal" /> Two-factor authentication
              </h3>
              <TwoFactorForm enabled={profile.twoFactorEnabled} demo={demo} />
            </div>
            <div className="min-w-0 bg-white px-5 py-5 sm:px-6">
              <h3 className="mb-4 flex items-center gap-2 font-display text-[14.5px] font-bold text-ink">
                <KeyRound className="h-4 w-4 text-royal" /> Change password
              </h3>
              <PasswordForm />
            </div>
          </div>
        </Card>

        {/* Payment methods */}
        <Card id="payments" className="scroll-mt-24">
          <CardHeader
            title="Payment methods"
            description="Saved bank accounts and crypto payout addresses used at withdrawal."
            icon={Wallet}
          />
          <div className="grid min-w-0 grid-cols-1 gap-5 border-t border-line px-5 py-5 sm:px-6 lg:grid-cols-2">
            {/* Bank accounts */}
            <div className="min-w-0">
              <h3 className="flex items-center gap-2 font-display text-[14.5px] font-bold text-ink">
                <Building2 className="h-4 w-4 text-royal" /> Bank accounts
              </h3>
              {bankAccounts.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-line bg-[#fafbfd] px-3.5 py-3 text-[12.5px] text-muted-strong">
                  No bank accounts saved yet. Add one below to request bank withdrawals.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {bankAccounts.map((b) => (
                    <li
                      key={b.id}
                      className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 sm:flex-nowrap"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eef3f8] text-royal">
                          <Banknote className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-ink">
                            {b.bankName} {b.isDefault && <Badge tone="gold" className="ml-1">Default</Badge>}
                          </p>
                          <p className="truncate text-[11.5px] text-muted-strong">
                            {b.accountName} · •••• {b.accountNumber.slice(-4)} · {b.currency}
                          </p>
                        </div>
                      </div>
                      <form action={removeBankAccountAction} className="shrink-0">
                        <input type="hidden" name="id" value={b.id} />
                        <ConfirmSubmit
                          variant="dangerSoft"
                          size="sm"
                          message={`Remove ${b.bankName} •••• ${b.accountNumber.slice(-4)}?`}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </ConfirmSubmit>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-4 rounded-xl border border-line bg-white p-4">
                <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Add bank account</p>
                <BankAccountForm />
              </div>
            </div>

            {/* Payout addresses */}
            <div className="min-w-0">
              <h3 className="flex items-center gap-2 font-display text-[14.5px] font-bold text-ink">
                <Coins className="h-4 w-4 text-royal" /> Crypto payout addresses
              </h3>
              {payoutAddresses.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-line bg-[#fafbfd] px-3.5 py-3 text-[12.5px] text-muted-strong">
                  No saved addresses yet. Save a wallet address for faster, lower-risk withdrawals.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {payoutAddresses.map((p) => (
                    <li
                      key={p.id}
                      className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 sm:flex-nowrap"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f7efe0] text-[11px] font-bold text-[#8b683e]">
                          {p.coin.slice(0, 3)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-ink">
                            {p.label} <span className="font-normal text-muted-strong">· {p.coin} · {p.network}</span>
                          </p>
                          <p className="truncate font-mono text-[11px] text-muted-strong">{p.address}</p>
                        </div>
                      </div>
                      <form action={removePayoutAddressAction} className="shrink-0">
                        <input type="hidden" name="id" value={p.id} />
                        <ConfirmSubmit variant="dangerSoft" size="sm" message={`Remove saved ${p.coin} address "${p.label}"?`}>
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </ConfirmSubmit>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-4 rounded-xl border border-line bg-white p-4">
                <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Save payout address</p>
                <PayoutAddressForm />
              </div>
            </div>
          </div>
          <p className="border-t border-line px-5 py-3.5 text-[11.5px] leading-relaxed text-muted-strong sm:px-6">
            Saved methods are visible only to you and are used to prefill withdrawal requests. Always verify the address
            or account before confirming a payout — on-chain transfers are irreversible.
          </p>
        </Card>

        {/* Notifications */}
        <Card id="notifications" className="scroll-mt-24">
          <CardHeader
            title="Notification preferences"
            description="Choose which account emails MineCore sends you. Security alerts are always delivered."
            icon={BellRing}
          />
          <div className="border-t border-line px-5 pb-5 pt-3 sm:px-6">
            <NotificationPrefsForm prefs={profile.notificationPrefs} />
          </div>
        </Card>

        {/* Sessions & activity */}
        <Card id="sessions" className="scroll-mt-24">
          <CardHeader
            title="Active sessions & recent activity"
            description="Devices currently signed in to your account and your latest account events."
            icon={Laptop}
          />
          <div className="grid gap-px border-t border-line bg-line lg:grid-cols-2">
            <div className="min-w-0 bg-white px-5 py-5 sm:px-6">
              <h3 className="flex items-center gap-2 font-display text-[14.5px] font-bold text-ink">
                <Laptop className="h-4 w-4 text-royal" /> Active sessions
              </h3>
              {sessions.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-line bg-[#fafbfd] px-3.5 py-3 text-[12.5px] text-muted-strong">
                  No other active sessions were recorded for this account.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-line">
                  {sessions.map((s) => (
                    <li key={s.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-3 sm:flex-nowrap">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#eef3f8] text-royal">
                          <Laptop className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-ink">
                            {s.device} · {s.browser}
                            {s.current && <Badge tone="success" className="ml-2">This device</Badge>}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-muted-strong num">
                            <MapPin className="mr-1 inline h-3 w-3" />
                            {s.location} · {s.ip} · active {timeAgo(s.lastActiveAt)}
                          </p>
                        </div>
                      </div>
                      <form action={revokeSessionAction} className="shrink-0">
                        <input type="hidden" name="id" value={s.id} />
                        <ConfirmSubmit
                          variant="outline"
                          size="sm"
                          message={`Revoke the session on ${s.device} (${s.browser})?`}
                        >
                          Revoke
                        </ConfirmSubmit>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="min-w-0 bg-white px-5 py-5 sm:px-6">
              <h3 className="flex items-center gap-2 font-display text-[14.5px] font-bold text-ink">
                <Activity className="h-4 w-4 text-royal" /> Recent account activity
              </h3>
              {activity.length === 0 ? (
                <EmptyState icon={Activity} title="No activity recorded" description="Account events will appear here." className="py-6" />
              ) : (
                <ul className="mt-3 space-y-3.5">
                  {activity.map((a) => (
                    <li key={a.id} className="flex items-start gap-3">
                      <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#f4f7fa] text-muted-strong">
                        <Clock className="h-3 w-3" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-ink">{a.action}</p>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-muted-strong">{a.description}</p>
                        <p className="mt-0.5 text-[11px] text-muted-strong num">{formatDateTime(a.createdAt)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {logins.length > 0 && (
                <div className="mt-5 border-t border-line pt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Recent sign-ins</p>
                  <ul className="mt-2 space-y-2">
                    {logins.map((l) => (
                      <li key={l.id} className="flex items-center justify-between gap-3 text-[12px]">
                        <span className="truncate text-ink">
                          {l.device} · {l.browser}
                          <span className="text-muted-strong"> · {l.location}</span>
                        </span>
                        <span className="shrink-0 text-muted-strong num">{timeAgo(l.createdAt)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>

      <p className="mt-5 text-[12px] leading-relaxed text-muted-strong">
        Need to change your email address or update verification details?{" "}
        <Link href="/dashboard/support" className={buttonClasses("ghost", "sm", "ml-1 !min-h-8")}>
          Contact support
        </Link>
      </p>
    </div>
  );
}
