import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  CheckCircle2,
  Copy,
  KeyRound,
  Link2,
  Mail,
  Phone,
  ShieldCheck,
  UserCog,
  UserPlus,
  Users,
} from "lucide-react";

import { ConfirmSubmit, CopyButton } from "@/components/controls";
import { CreateAdminForm, EditAdminForm } from "@/components/forms/admin-forms";
import {
  Alert,
  Avatar,
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  PageHeader,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { toggleAdminStatusAction } from "@/lib/actions/admin";
import { ADMIN_ROLES, roleLabel } from "@/lib/constants";
import { listAdmins } from "@/lib/repo";
import { formatDate, formatDateTime, timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admin users",
  description: "Appoint administrators, assign roles and manage their referral codes.",
};

export const instant = false;

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; code?: string }>;
}) {
  const me = await requireAdmin("admins.manage");
  const sp = await searchParams;

  const admins = listAdmins().sort((a, b) => {
    const roleIdx = ADMIN_ROLES.indexOf(a.role as (typeof ADMIN_ROLES)[number]) - ADMIN_ROLES.indexOf(b.role as (typeof ADMIN_ROLES)[number]);
    if (a.id === me.id) return -1;
    if (b.id === me.id) return 1;
    if (roleIdx !== 0) return roleIdx;
    return a.fullName.localeCompare(b.fullName);
  });

  const active = admins.filter((a) => a.status === "active");
  const suspended = admins.filter((a) => a.status !== "active");
  const supers = admins.filter((a) => a.role === "super_admin" && a.status === "active");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Admin users"
        description="Appoint staff to the MineCore console, assign their role and share their referral code. Every customer who registers with an admin's code joins that admin's book."
        actions={
          <ButtonLink href="/admin/roles" variant="outline" size="sm">
            <BadgeCheck className="h-4 w-4" /> Roles &amp; permissions
          </ButtonLink>
        }
      />

      {sp.saved && (
        <Alert tone="success" icon={CheckCircle2} title={`${sp.saved} has been appointed`}>
          <p>
            Share their referral code{" "}
            {sp.code && <span className="font-mono font-bold text-ink">{sp.code}</span>} and sign-in details
            (demo password <span className="font-mono">MineCore#2026</span>). Customers who register through their
            link are added to their book.
          </p>
          {sp.code && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge tone="gold" className="font-mono">
                /r/{sp.code}
              </Badge>
              <CopyButton value={sp.code} label="Copy code" copiedLabel="Copied" variant="outline" size="sm" />
            </div>
          )}
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Admin accounts" value={admins.length} icon={Users} tone="default" hint="All console users" />
        <StatCard label="Active" value={active.length} icon={ShieldCheck} tone="success" hint="Can sign in now" />
        <StatCard label="Suspended" value={suspended.length} icon={UserCog} tone={suspended.length > 0 ? "warning" : "default"} hint="Access blocked" />
        <StatCard label="Active super admins" value={supers.length} icon={KeyRound} tone="gold" hint="At least one required" />
      </div>

      <Alert tone="info" title="How admin scoping works">
        Customers register with an administrator&apos;s referral code (or via the <span className="font-mono">/r/CODE</span>{" "}
        link). That customer is then attached to the administrator&apos;s book. Administrators only see customers,
        contracts, tickets and activity within their own book; a super admin sees everything.{" "}
        <Link href="/admin/roles" className="font-semibold text-royal underline underline-offset-2">
          Review the permission matrix
        </Link>
        .
      </Alert>

      <Card>
        <CardHeader
          icon={UserPlus}
          title="Appoint a new administrator"
          description="Creates a console account, assigns a role and generates a unique referral code they can share with customers."
        />
        <div className="px-5 pb-5 sm:px-6">
          <CreateAdminForm />
        </div>
      </Card>

      <div className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-[19px] font-extrabold tracking-[-0.02em] text-ink">Administrator roster</h2>
            <p className="mt-0.5 text-[13px] text-muted-strong">
              {admins.length} account{admins.length === 1 ? "" : "s"} · your own row is pinned first
            </p>
          </div>
        </div>

        {admins.map((a) => {
          const self = a.id === me.id;
          const link = a.referralCode ? `/r/${a.referralCode}` : null;
          return (
            <Card key={a.id}>
              <div className="flex flex-col gap-4 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={a.fullName} tone={a.avatarTone} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-display text-[15.5px] font-bold text-ink">{a.fullName}</p>
                      {self && <Badge tone="gold">You</Badge>}
                      <Badge tone={a.role === "super_admin" ? "gold" : "info"}>{roleLabel(a.role)}</Badge>
                      <StatusBadge status={a.status} />
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12.5px] text-muted-strong">
                      <Mail className="h-3.5 w-3.5 shrink-0" /> {a.email}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {a.referralCode && (
                    <Badge tone="neutral" className="font-mono">
                      {a.referralCode}
                    </Badge>
                  )}
                  {self && <span className="text-[11.5px] text-muted-strong">Managed from this account</span>}
                </div>
              </div>

              <div className="grid gap-5 px-5 py-4 sm:px-6 lg:grid-cols-[1.2fr_1fr]">
                <div className="space-y-3">
                  <dl className="grid gap-x-6 gap-y-2 text-[12.5px] sm:grid-cols-2">
                    <div className="flex items-center justify-between gap-2 sm:block">
                      <dt className="text-muted-strong">Phone</dt>
                      <dd className="flex items-center gap-1.5 font-medium text-ink sm:mt-0.5">
                        <Phone className="h-3.5 w-3.5 text-muted-strong" /> {a.phone || "—"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 sm:block">
                      <dt className="text-muted-strong">Appointed</dt>
                      <dd className="font-medium text-ink sm:mt-0.5">{formatDate(a.createdAt)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 sm:block">
                      <dt className="text-muted-strong">Last sign-in</dt>
                      <dd className="font-medium text-ink sm:mt-0.5" title={a.lastLoginAt ? formatDateTime(a.lastLoginAt) : undefined}>
                        {a.lastLoginAt ? timeAgo(a.lastLoginAt) : "Never"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 sm:block">
                      <dt className="text-muted-strong">Two-factor auth</dt>
                      <dd className="font-medium text-ink sm:mt-0.5">{a.twoFactorEnabled ? "Enabled" : "Not enabled"}</dd>
                    </div>
                  </dl>

                  {a.referralCode && (
                    <div className="rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3">
                      <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">
                        <Link2 className="h-3.5 w-3.5" /> Customer referral link
                      </p>
                      <p className="mt-1 break-all font-mono text-[12.5px] font-semibold text-ink">
                        minecore.io{link}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <CopyButton value={a.referralCode} label="Copy code" copiedLabel="Copied" variant="outline" size="sm" />
                        <CopyButton value={`https://minecore.io${link}`} label="Copy link" copiedLabel="Copied" variant="soft" size="sm" />
                        <Link
                          href={link ?? "/register"}
                          className="inline-flex items-center gap-1 text-[12px] font-semibold text-royal underline-offset-2 hover:underline"
                        >
                          <Copy className="h-3.5 w-3.5" /> Preview landing
                        </Link>
                      </div>
                    </div>
                  )}

                  {a.adminNote && (
                    <p className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-[12px] leading-relaxed text-muted-strong">
                      <span className="font-semibold text-ink">Note:</span> {a.adminNote}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-line bg-[#fafbfd] p-4">
                  <h3 className="mb-3 font-display text-[14px] font-bold text-ink">Role &amp; status</h3>
                  {self ? (
                    <p className="text-[12.5px] leading-relaxed text-muted-strong">
                      You cannot change your own role or suspend your own account. Ask another super admin to make
                      changes to your account.
                    </p>
                  ) : (
                    <EditAdminForm admin={a} self={false} />
                  )}
                  {!self && (
                    <form action={toggleAdminStatusAction} className="mt-3 border-t border-line pt-3">
                      <input type="hidden" name="adminId" value={a.id} />
                      <ConfirmSubmit
                        message={
                          a.status === "active"
                            ? `Suspend ${a.fullName}? They will lose console access immediately.`
                            : `Reactivate ${a.fullName}? They will regain console access with their assigned role.`
                        }
                        variant={a.status === "active" ? "dangerSoft" : "soft"}
                        pendingText="Updating…"
                      >
                        {a.status === "active" ? "Suspend this administrator" : "Reactivate this administrator"}
                      </ConfirmSubmit>
                    </form>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
