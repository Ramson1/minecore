import type { Metadata } from "next";
import {
  AlertTriangle,
  Bell,
  CircleDollarSign,
  Globe2,
  KeyRound,
  Lock,
  Network,
  RefreshCw,
  RotateCcw,
  ServerCog,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Wrench,
} from "lucide-react";

import { ConfirmSubmit } from "@/components/controls";
import {
  NetworkConfigForm,
  PaymentSettingsForm,
  PlatformSettingsForm,
  RentalSettingsForm,
  SecuritySettingsForm,
} from "@/components/forms/admin-forms";
import {
  Alert,
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import { resetDemoDataAction } from "@/lib/actions/admin";
import { can, isDemoMode, requireAdmin } from "@/lib/auth";
import { roleLabel } from "@/lib/constants";
import { getSettings, listAdmins } from "@/lib/repo";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "System settings",
  description: "Platform, payment, rental, security and crypto network configuration.",
};

export const instant = false;

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const admin = await requireAdmin("settings.view");
  const sp = await searchParams;
  const manage = can(admin, "settings.manage");
  const isSuper = admin.role === "super_admin";
  const settings = getSettings();
  const superAdmins = listAdmins().filter(
    (a) => a.role === "super_admin" || a.role === "finance_admin" || a.role === "operations_admin",
  );
  const demo = isDemoMode();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="System settings"
        description="Configuration for the MineCore platform, deposit & withdrawal rules, rental terms, security policy and crypto settlement networks."
        actions={
          manage ? (
            <Badge tone="gold" dot>
              Editing enabled
            </Badge>
          ) : (
            <Badge tone="neutral" dot>
              Read-only access
            </Badge>
          )
        }
      />

      {sp.saved && (
        <Alert tone="success" title="Settings saved">
          Your changes are live. Every edit is written to the append-only audit trail.
        </Alert>
      )}

      {settings.maintenanceMode && (
        <Alert tone="warning" icon={AlertTriangle} title="Maintenance mode is currently on">
          {settings.maintenanceMessage || "Customers see a maintenance notice on transactional surfaces."} Turn it off
          in Platform settings when the work is complete.
        </Alert>
      )}

      {!manage && (
        <Alert tone="info" icon={Lock} title="Read-only settings view">
          Your role can inspect configuration but not change it. Saving requires the{" "}
          <span className="font-mono font-semibold">settings.manage</span> permission — held by super admins and
          delegated roles.
        </Alert>
      )}

      <fieldset disabled={!manage} className="m-0 min-w-0 space-y-6 border-0 p-0">
        <div className="grid gap-5 xl:grid-cols-2">
          <Card>
            <CardHeader
              icon={Settings}
              title="Platform"
              description="Identity, support contact and maintenance controls."
            />
            <div className="px-5 pb-5 sm:px-6">
              <PlatformSettingsForm settings={settings} />
            </div>
          </Card>

          <Card>
            <CardHeader
              icon={CircleDollarSign}
              title="Payments & payouts"
              description="Deposit methods, minimums, withdrawal fees and limits."
            />
            <div className="px-5 pb-5 sm:px-6">
              <PaymentSettingsForm settings={settings} />
            </div>
          </Card>

          <Card>
            <CardHeader
              icon={SlidersHorizontal}
              title="Rental & mining operations"
              description="Service fee, contract durations, early termination and pool settings."
            />
            <div className="px-5 pb-5 sm:px-6">
              <RentalSettingsForm settings={settings} />
            </div>
          </Card>

          <Card>
            <CardHeader
              icon={ShieldCheck}
              title="Security & notifications"
              description="Session policy, admin 2FA requirement and customer email alerts."
            />
            <div className="px-5 pb-5 sm:px-6">
              <SecuritySettingsForm settings={settings} />
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader
            icon={Network}
            title="Crypto networks & deposit addresses"
            description="Per-network confirmation rules, minimums, withdrawal fees and deposit addresses shown to customers."
            action={<Badge tone="neutral">{settings.networks.length} networks</Badge>}
          />
          <div className="grid gap-4 border-t border-line px-5 py-5 sm:px-6 xl:grid-cols-2">
            {settings.networks.map((n) => (
              <div key={n.id} className="rounded-2xl border border-line bg-[#fafbfd] p-4">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="font-display text-[14.5px] font-bold text-ink">
                    {n.coin} · {n.name}
                  </span>
                  <Badge tone={n.enabled ? "success" : "neutral"} dot>
                    {n.enabled ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
                <NetworkConfigForm network={n} />
              </div>
            ))}
          </div>
        </Card>
      </fieldset>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader
            icon={Users}
            title="Referral codes & admin books"
            description="Every customer who registers through an admin's referral code joins that admin's customer book."
            action={
              <ButtonLink href="/admin/users" variant="outline" size="sm">
                <Users className="h-4 w-4" /> Manage admins
              </ButtonLink>
            }
          />
          <div className="overflow-x-auto border-t border-line">
            <table className="w-full min-w-[480px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-line bg-[#fafbfd] text-[11px] uppercase tracking-[0.08em] text-muted-strong">
                  <th className="px-5 py-2.5 font-semibold">Administrator</th>
                  <th className="px-4 py-2.5 font-semibold">Role</th>
                  <th className="px-4 py-2.5 font-semibold">Referral code</th>
                  <th className="px-5 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {superAdmins.map((a) => (
                  <tr key={a.id} className="hover:bg-[#fafbfd]">
                    <td className="px-5 py-2.5">
                      <p className="font-semibold text-ink">{a.fullName}</p>
                      <p className="text-[11.5px] text-muted-strong">{a.email}</p>
                    </td>
                    <td className="px-4 py-2.5 text-muted-strong">{roleLabel(a.role)}</td>
                    <td className="px-4 py-2.5 font-mono text-[12px] font-semibold text-ink">{a.referralCode ?? "—"}</td>
                    <td className="px-5 py-2.5">
                      <StatusBadge status={a.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3 text-[12px] text-muted-strong sm:px-6">
            <Globe2 className="h-3.5 w-3.5" /> Public referral route:{" "}
            <span className="font-mono font-semibold text-ink">/r/&lt;CODE&gt;</span> redirects to{" "}
            <span className="font-mono">/register?ref=&lt;CODE&gt;</span>.
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader
              icon={KeyRound}
              title="Security posture"
              description="Current snapshot of the settings stored above."
            />
            <dl className="border-t border-line text-[12.5px]">
              {[
                ["Minimum password length", `${settings.security.passwordMinLength} characters`],
                ["Max login attempts", `${settings.security.maxLoginAttempts} before lockout`],
                ["Lockout duration", `${settings.security.lockoutMinutes} minutes`],
                ["Session timeout", `${settings.security.sessionTimeoutMinutes} minutes`],
                ["Admin 2FA required", settings.security.requireAdmin2fa ? "Yes" : "No"],
                ["2FA required for withdrawals", settings.withdraw.require2fa ? "Yes" : "No"],
                ["Withdrawal processing", `Up to ${settings.withdraw.processingHours} hours`],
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
              icon={Bell}
              title="Customer email alerts"
              description="Which events trigger transactional email notices."
            />
            <ul className="space-y-2 border-t border-line px-5 py-4 text-[12.5px] text-muted-strong sm:px-6">
              {[
                ["Deposit confirmations", settings.notifications.emailOnDeposit],
                ["Withdrawal updates", settings.notifications.emailOnWithdrawal],
                ["Mining payout summaries", settings.notifications.emailOnMiningPayout],
                ["Contract end notices", settings.notifications.emailOnContractEnd],
              ].map(([label, on]) => (
                <li key={label as string} className="flex items-center justify-between gap-3">
                  <span>{label}</span>
                  <Badge tone={on ? "success" : "neutral"}>{on ? "On" : "Off"}</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader
          icon={ServerCog}
          title="Demo data controls"
          description="Reset the in-memory demo database back to its seeded state."
          action={!isSuper ? <Badge tone="neutral">Super admin only</Badge> : undefined}
        />
        <div className="border-t border-line px-5 py-5 sm:px-6">
          {isSuper ? (
            <div className="flex flex-col gap-4 rounded-2xl border border-[#f0d8d8] bg-[#fdf7f7] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-display text-[14.5px] font-bold text-ink">Reset demo database</p>
                <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-muted-strong">
                  {demo
                    ? "Restores all demo customers, contracts, deposits, tickets, settings and the seeded audit trail. Any changes made in this session — including new registrations, contracts and payments — are discarded."
                    : "Only available in demo mode. In Supabase mode data lives in your project database and is managed through migrations and backups."}
                </p>
              </div>
              {demo && (
                <form action={resetDemoDataAction} className="shrink-0">
                  <ConfirmSubmit
                    message="Reset the demo database? All session changes — customers, contracts, payments and tickets — will be discarded and seed data restored."
                    variant="dangerSoft"
                    pendingText="Resetting…"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset demo data
                  </ConfirmSubmit>
                </form>
              )}
            </div>
          ) : (
            <Alert tone="neutral" icon={Wrench} title="Restricted control">
              Resetting the demo database requires the super administrator account. Signed in as{" "}
              <span className="font-semibold text-ink">{admin.fullName}</span> ({roleLabel(admin.role)}).
            </Alert>
          )}
        </div>
      </Card>

      <p className="flex flex-wrap items-center gap-1.5 text-[12px] text-muted-strong">
        <RefreshCw className="h-3.5 w-3.5" />
        Settings saved by you are attributed to {admin.fullName} and timestamped. Last viewed{" "}
        {formatDateTime(new Date())}.
      </p>
    </div>
  );
}
