import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  KeyRound,
  Laptop,
  LockKeyhole,
  MonitorSmartphone,
  ShieldAlert,
  ShieldCheck,
  UserX,
} from "lucide-react";

import {
  Alert,
  Avatar,
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  StatCard,
  StatusBadge,
  TabLinks,
} from "@/components/ui";
import { can, isDemoMode, requireAdmin } from "@/lib/auth";
import { roleLabel } from "@/lib/constants";
import { getDb } from "@/lib/demo/store";
import { getAdminBook, getSettings, getVisibleActivity, getVisibleAudit } from "@/lib/repo";
import type { LoginEvent } from "@/lib/types";
import { cn, formatDateTime, timeAgo, titleCase } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Security monitoring",
  description: "Failed sign-ins, active sessions, restricted accounts and security events in your scope.",
};

const LOGIN_TONE = (e: LoginEvent) => (e.success ? "success" : "error");

export const instant = false;

export default async function AdminSecurityPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const admin = await requireAdmin("security.view");
  const sp = await searchParams;
  const tab = sp.tab === "sessions" || sp.tab === "history" || sp.tab === "accounts" ? sp.tab : "overview";

  const settings = getSettings();
  const book = getAdminBook(admin);
  const db = getDb();
  const isSuper = admin.role === "super_admin";
  const canAudit = can(admin, "audit.view");

  /* Scope: super admin sees everyone; other admins see their book + themselves. */
  const scopeIds = new Set<string>(isSuper ? db.profiles.map((p) => p.id) : [...book.customerIds, admin.id]);
  const profileById = new Map(db.profiles.map((p) => [p.id, p]));

  const logins = db.loginHistory
    .filter((e) => scopeIds.has(e.userId))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const failedLogins = logins.filter((e) => !e.success);

  const sessions = db.sessions
    .filter((s) => scopeIds.has(s.userId))
    .sort((a, b) => (a.lastActiveAt < b.lastActiveAt ? 1 : -1));

  const flaggedAccounts = book.customers.filter((c) => c.status === "suspended" || c.status === "restricted");
  const twoFaOff = book.customers.filter((c) => !c.twoFactorEnabled);

  const securityEvents = getVisibleActivity(admin)
    .filter((e) => e.category === "security" || e.result === "failed" || e.result === "blocked")
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const recentEvents = securityEvents.slice(0, 12);

  const recentAudit = canAudit
    ? getVisibleAudit(admin)
        .filter((a) => a.action.startsWith("admin.") || a.action.startsWith("security.") || a.action.startsWith("role."))
        .sort((a, b) => b.seq - a.seq)
        .slice(0, 8)
    : [];

  const successfulLogins = logins.length - failedLogins.length;
  const uniqueIps = new Set(logins.map((e) => e.ip)).size;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance"
        title="Security monitoring"
        description={
          isSuper
            ? "Platform-wide sign-in history, active sessions, restricted accounts and security events."
            : "Sign-ins, sessions, restricted accounts and security events for your referral book and your own admin account."
        }
        actions={
          <>
            <Badge tone="neutral" dot>
              {isDemoMode() ? "Demo security feed" : "Supabase auth feed"}
            </Badge>
            {canAudit && (
              <ButtonLink href="/admin/audit" variant="outline" size="sm">
                Audit trail
              </ButtonLink>
            )}
          </>
        }
      />

      <Alert tone="info" icon={LockKeyhole} title="Read-only monitoring">
        This view is observational. Account restrictions are applied from a customer&apos;s profile by holders of{" "}
        <span className="font-mono font-semibold">customers.manage</span>; administrator suspension requires{" "}
        <span className="font-mono font-semibold">admins.manage</span>. Every such action lands in the audit trail.
      </Alert>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Failed sign-ins"
          value={failedLogins.length}
          icon={ShieldAlert}
          tone={failedLogins.length > 0 ? "warning" : "success"}
          hint={`${successfulLogins} successful in scope`}
        />
        <StatCard label="Active sessions" value={sessions.length} icon={MonitorSmartphone} tone="info" hint="Devices with an open session" />
        <StatCard
          label="Restricted accounts"
          value={flaggedAccounts.length}
          icon={UserX}
          tone={flaggedAccounts.length > 0 ? "warning" : "default"}
          hint="Suspended or restricted customers"
        />
        <StatCard label="Security events" value={securityEvents.length} icon={Activity} tone="default" hint="Failed, blocked or security-logged actions" />
      </div>

      <TabLinks
        tabs={[
          { label: "Overview", href: "/admin/security", active: tab === "overview" },
          { label: "Sign-in history", href: "/admin/security?tab=history", active: tab === "history", count: logins.length },
          { label: "Sessions", href: "/admin/security?tab=sessions", active: tab === "sessions", count: sessions.length },
          { label: "Flagged accounts", href: "/admin/security?tab=accounts", active: tab === "accounts", count: flaggedAccounts.length },
        ]}
      />

      {(tab === "overview" || tab === "history") && (
        <div className={cn("grid gap-5", tab === "overview" && "xl:grid-cols-[1.15fr_1fr]")}>
          <Card className={tab === "overview" ? undefined : "xl:col-span-2"}>
            <CardHeader
              icon={ShieldAlert}
              title={tab === "overview" ? "Recent failed sign-ins" : "Sign-in history"}
              description="Every sign-in attempt in your scope, newest first."
              action={<Badge tone={failedLogins.length > 0 ? "warning" : "success"}>{failedLogins.length} failed</Badge>}
            />
            {logins.length === 0 ? (
              <EmptyState icon={ShieldCheck} title="No sign-in attempts recorded" description="Sign-in history appears here as accounts authenticate." />
            ) : (
              <div className="overflow-x-auto border-t border-line">
                <table className="w-full min-w-[640px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-line bg-[#fafbfd] text-[11px] uppercase tracking-[0.08em] text-muted-strong">
                      <th className="px-5 py-2.5 font-semibold">When</th>
                      <th className="px-4 py-2.5 font-semibold">Account</th>
                      <th className="px-4 py-2.5 font-semibold">Device</th>
                      <th className="px-4 py-2.5 font-semibold">Location / IP</th>
                      <th className="px-5 py-2.5 font-semibold">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {(tab === "overview" ? logins.slice(0, 10) : logins.slice(0, 80)).map((e) => {
                      const p = profileById.get(e.userId);
                      return (
                        <tr key={e.id} className="hover:bg-[#fafbfd]">
                          <td className="whitespace-nowrap px-5 py-3">
                            <p className="font-medium text-ink">{formatDateTime(e.createdAt)}</p>
                            <p className="text-[11.5px] text-muted-strong">{timeAgo(e.createdAt)}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-ink">{p?.fullName ?? "Unknown account"}</p>
                            <p className="text-[11.5px] text-muted-strong">{p?.email ?? e.userId}</p>
                          </td>
                          <td className="px-4 py-3 text-[12.5px] text-muted-strong">
                            {e.device} · {e.browser}
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-[12.5px] text-ink">{e.location}</p>
                            <p className="num font-mono text-[11.5px] text-muted-strong">{e.ip}</p>
                          </td>
                          <td className="px-5 py-3">
                            <Badge tone={LOGIN_TONE(e)} dot>
                              {e.success ? "Success" : "Failed"}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {tab === "overview" && logins.length > 10 && (
              <div className="border-t border-line px-5 py-3 sm:px-6">
                <Link href="/admin/security?tab=history" className="text-[12.5px] font-semibold text-royal underline-offset-2 hover:underline">
                  View all {logins.length} sign-in attempts
                </Link>
              </div>
            )}
          </Card>

          {tab === "overview" && (
            <div className="space-y-5">
              <Card>
                <CardHeader
                  icon={ShieldCheck}
                  title="Security policy snapshot"
                  description="Active values from system settings."
                  action={
                    <ButtonLink href="/admin/settings" variant="outline" size="sm">
                      Settings
                    </ButtonLink>
                  }
                />
                <dl className="border-t border-line text-[12.5px]">
                  {[
                    ["Session timeout", `${settings.security.sessionTimeoutMinutes} minutes`],
                    ["Max login attempts", `${settings.security.maxLoginAttempts} before lockout`],
                    ["Lockout duration", `${settings.security.lockoutMinutes} minutes`],
                    ["Minimum password length", `${settings.security.passwordMinLength} characters`],
                    ["Admin 2FA required", settings.security.requireAdmin2fa ? "Yes" : "No"],
                    ["2FA required for withdrawals", settings.withdraw.require2fa ? "Yes" : "No"],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-3 border-b border-line px-5 py-2.5 last:border-0 sm:px-6">
                      <dt className="text-muted-strong">{k}</dt>
                      <dd className="font-semibold text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>
              </Card>

              <Card>
                <CardHeader
                  icon={Activity}
                  title="Security events"
                  description="Failed, blocked and security-category actions in your scope."
                />
                {recentEvents.length === 0 ? (
                  <EmptyState icon={CheckCircle2} title="No security events" description="Nothing failed or was blocked in your scope." />
                ) : (
                  <ul className="divide-y divide-line border-t border-line">
                    {recentEvents.map((e) => (
                      <li key={e.id} className="flex items-start gap-3 px-5 py-3 sm:px-6">
                        <span
                          className={cn(
                            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                            e.result === "success" ? "bg-[#e9f7f0] text-[#0f7a50]" : "bg-[#fbf3e4] text-[#8a5d12]",
                          )}
                        >
                          {e.result === "success" ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-semibold text-ink">{e.actorName}</p>
                          <p className="mt-0.5 text-[12.5px] leading-snug text-muted-strong">{e.description}</p>
                          <p className="mt-1 text-[11.5px] text-muted-strong">
                            {e.device} · {e.ip} · {timeAgo(e.createdAt)}
                          </p>
                        </div>
                        <Badge tone={e.result === "success" ? "success" : e.result === "failed" ? "error" : "warning"} className="shrink-0">
                          {titleCase(e.result)}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="border-t border-line px-5 py-3 sm:px-6">
                  <Link href="/admin/activity" className="text-[12.5px] font-semibold text-royal underline-offset-2 hover:underline">
                    Open activity logs
                  </Link>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}

      {tab === "sessions" && (
        <Card>
          <CardHeader
            icon={MonitorSmartphone}
            title="Active sessions"
            description="Devices currently holding a session for accounts in your scope. Most recently active first."
            action={<Badge tone="info">{sessions.length} open</Badge>}
          />
          {sessions.length === 0 ? (
            <EmptyState icon={MonitorSmartphone} title="No active sessions" description="Open sessions appear here when customers or admins sign in." />
          ) : (
            <div className="grid gap-4 border-t border-line px-5 py-5 sm:px-6 xl:grid-cols-2">
              {sessions.map((s) => {
                const p = profileById.get(s.userId);
                return (
                  <div key={s.id} className="rounded-2xl border border-line bg-[#fafbfd] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {p ? (
                          <Avatar name={p.fullName} tone={p.avatarTone} size="sm" />
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#eef3f8] text-royal">
                            <Laptop className="h-4 w-4" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-semibold text-ink">{p?.fullName ?? "Unknown user"}</p>
                          <p className="truncate text-[11.5px] text-muted-strong">
                            {p ? roleLabel(p.role) : s.userId} · {p?.email ?? ""}
                          </p>
                        </div>
                      </div>
                      {s.current ? (
                        <Badge tone="success" dot className="shrink-0">
                          Current
                        </Badge>
                      ) : (
                        <Badge tone="neutral" className="shrink-0">
                          Active
                        </Badge>
                      )}
                    </div>
                    <dl className="mt-3 grid gap-x-4 gap-y-1.5 text-[12px] sm:grid-cols-2">
                      <div className="flex items-center gap-1.5 text-muted-strong">
                        <Laptop className="h-3.5 w-3.5" /> {s.device} · {s.browser}
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-strong">
                        <KeyRound className="h-3.5 w-3.5" /> <span className="num font-mono">{s.ip}</span>
                      </div>
                      <div className="text-muted-strong">{s.location}</div>
                      <div className="flex items-center gap-1.5 text-muted-strong">
                        <Clock className="h-3.5 w-3.5" /> Last active {timeAgo(s.lastActiveAt)}
                      </div>
                    </dl>
                    <p className="mt-2 text-[11.5px] text-muted-strong">Started {formatDateTime(s.startedAt)}</p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {tab === "accounts" && (
        <div className="space-y-5">
          <Card>
            <CardHeader
              icon={UserX}
              title="Suspended & restricted accounts"
              description="Customers in your book whose accounts are limited pending review."
              action={<Badge tone={flaggedAccounts.length > 0 ? "warning" : "success"}>{flaggedAccounts.length} flagged</Badge>}
            />
            {flaggedAccounts.length === 0 ? (
              <EmptyState icon={ShieldCheck} title="No restricted accounts" description="Every customer in your book is in good standing." />
            ) : (
              <div className="overflow-x-auto border-t border-line">
                <table className="w-full min-w-[600px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-line bg-[#fafbfd] text-[11px] uppercase tracking-[0.08em] text-muted-strong">
                      <th className="px-5 py-2.5 font-semibold">Customer</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                      <th className="px-4 py-2.5 font-semibold">KYC</th>
                      <th className="px-4 py-2.5 font-semibold">2FA</th>
                      <th className="px-5 py-2.5 text-right font-semibold">Profile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {flaggedAccounts.map((c) => (
                      <tr key={c.id} className="hover:bg-[#fafbfd]">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={c.fullName} tone={c.avatarTone} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">{c.fullName}</p>
                              <p className="truncate text-[11.5px] text-muted-strong">{c.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={c.kycStatus === "verified" ? "success" : "neutral"}>{titleCase(c.kycStatus)}</Badge>
                        </td>
                        <td className="px-4 py-3 text-[12.5px] text-muted-strong">{c.twoFactorEnabled ? "Enabled" : "Off"}</td>
                        <td className="px-5 py-3 text-right">
                          <ButtonLink href={`/admin/customers/${c.id}`} variant="soft" size="sm">
                            Open
                          </ButtonLink>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              icon={KeyRound}
              title="Customers without 2FA"
              description="Accounts in your book that have not enabled two-factor authentication."
              action={<Badge tone="neutral">{twoFaOff.length} accounts</Badge>}
            />
            {twoFaOff.length === 0 ? (
              <EmptyState icon={ShieldCheck} title="Everyone has 2FA on" description="All customers in your book have two-factor authentication enabled." />
            ) : (
              <ul className="grid gap-2 border-t border-line px-5 py-4 sm:grid-cols-2 sm:px-6">
                {twoFaOff.slice(0, 12).map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-[#fafbfd] px-3 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar name={c.fullName} tone={c.avatarTone} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-semibold text-ink">{c.fullName}</p>
                        <p className="truncate text-[11px] text-muted-strong">{c.email}</p>
                      </div>
                    </div>
                    <Badge tone="warning" className="shrink-0">
                      2FA off
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {canAudit && recentAudit.length > 0 && tab === "overview" && (
        <Card>
          <CardHeader
            icon={KeyRound}
            title="Recent administrative audit entries"
            description="Latest admin, security and role changes from the append-only ledger."
            action={
              <ButtonLink href="/admin/audit" variant="outline" size="sm">
                Full audit trail
              </ButtonLink>
            }
          />
          <ul className="divide-y divide-line border-t border-line">
            {recentAudit.map((a) => (
              <li key={a.id} className="flex flex-wrap items-start justify-between gap-2 px-5 py-3 sm:px-6">
                <div className="min-w-0">
                  <p className="font-mono text-[11.5px] font-semibold text-royal">{a.action}</p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-ink">{a.summary}</p>
                </div>
                <p className="shrink-0 text-[11.5px] text-muted-strong">
                  #{a.seq} · {a.adminName} · {timeAgo(a.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="rounded-2xl border border-line bg-[#fafbfd] px-5 py-4 text-[12.5px] leading-relaxed text-muted-strong">
        Unique source IPs observed in scope: <span className="num font-semibold text-ink">{uniqueIps}</span>. Sign-in
        history is illustrative in demo mode; in Supabase mode it reads from the{" "}
        <span className="font-mono">login_events</span> and <span className="font-mono">active_sessions</span> tables.
      </div>
    </div>
  );
}
