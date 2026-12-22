import type { Metadata } from "next";
import {
  BadgeCheck,
  KeyRound,
  Lock,
  ShieldCheck,
  ShieldHalf,
  Users,
} from "lucide-react";

import { RoleMatrixForm } from "@/components/forms/admin-forms";
import {
  Alert,
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  PageHeader,
  StatCard,
} from "@/components/ui";
import { getRoleDefs, requireAdmin } from "@/lib/auth";
import { ADMIN_ROLES, PERMISSIONS, roleLabel } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Roles & permissions",
  description: "Fine-grained permission matrix for every administrator role.",
};

export default async function AdminRolesPage() {
  const admin = await requireAdmin("roles.manage");
  const roles = getRoleDefs().sort((a, b) => {
    if (a.id === "super_admin") return -1;
    if (b.id === "super_admin") return 1;
    return ADMIN_ROLES.indexOf(a.id as (typeof ADMIN_ROLES)[number]) - ADMIN_ROLES.indexOf(b.id as (typeof ADMIN_ROLES)[number]);
  });

  const totalPerms = PERMISSIONS.length;
  const customised = roles.filter(
    (r) => r.id !== "super_admin" && r.permissions.length !== totalPerms,
  ).length;
  const groups = Array.from(new Set(PERMISSIONS.map((p) => p.group)));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Roles &amp; permissions"
        description="Fine-grained RBAC for the administrator console. Toggle the permissions granted to each role — changes apply to every administrator holding that role on their next request."
        actions={
          <ButtonLink href="/admin/users" variant="outline" size="sm">
            <Users className="h-4 w-4" /> Admin users
          </ButtonLink>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Administrator roles" value={roles.length} icon={BadgeCheck} tone="gold" hint="Excluding customers" />
        <StatCard label="Permission keys" value={totalPerms} icon={KeyRound} tone="default" hint={`Across ${groups.length} groups`} />
        <StatCard label="Locked roles" value={1} icon={Lock} tone="info" hint="Super admin always holds all" />
        <StatCard
          label="Customised roles"
          value={customised}
          icon={ShieldHalf}
          tone="default"
          hint="Roles narrower than full access"
        />
      </div>

      <Alert tone="info" icon={ShieldCheck} title="How permission changes apply">
        <ul className="mt-1 list-disc space-y-1 pl-4">
          <li>The <span className="font-semibold">super_admin</span> role is locked to every permission and cannot be edited.</li>
          <li>Changes are saved per role and take effect immediately for every administrator with that role.</li>
          <li>Every edit is written to the append-only audit trail with the before and after permission lists.</li>
          <li>Administrators can never grant themselves permissions; only holders of <span className="font-mono">roles.manage</span> can edit this matrix.</li>
        </ul>
      </Alert>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {roles.map((r) => (
          <div key={r.id} className="rounded-2xl border border-line bg-[#fafbfd] px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-[14px] font-bold text-ink">{r.name}</p>
              <Badge tone={r.id === "super_admin" ? "gold" : r.permissions.length > 0 ? "info" : "neutral"}>
                {r.permissions.length} / {totalPerms}
              </Badge>
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-muted-strong">
              {roleLabel(r.id)} · <span className="font-mono">{r.id}</span>
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e8edf3]">
              <div
                className={r.id === "super_admin" ? "h-full rounded-full bg-gold" : "h-full rounded-full bg-royal"}
                style={{ width: `${totalPerms ? Math.round((r.permissions.length / totalPerms) * 100) : 0}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-5">
        {roles.map((r) => (
          <Card key={r.id} className="p-5 sm:p-6">
            <RoleMatrixForm role={r} />
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader
          icon={ShieldHalf}
          title="Permission reference"
          description="What each key controls across the console."
        />
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full min-w-[640px] text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-line bg-[#fafbfd] text-[11px] uppercase tracking-[0.08em] text-muted-strong">
                <th className="px-5 py-2.5 font-semibold">Permission key</th>
                <th className="px-4 py-2.5 font-semibold">Group</th>
                <th className="px-4 py-2.5 font-semibold">What it allows</th>
                <th className="px-5 py-2.5 font-semibold">Sensitivity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PERMISSIONS.map((p) => (
                <tr key={p.key} className="hover:bg-[#fafbfd]">
                  <td className="px-5 py-2.5 font-mono text-[12px] font-semibold text-royal">{p.key}</td>
                  <td className="px-4 py-2.5 text-muted-strong">{p.group}</td>
                  <td className="px-4 py-2.5 text-ink">{p.description}</td>
                  <td className="px-5 py-2.5">
                    {p.risk ? (
                      <Badge tone={p.risk === "critical" ? "error" : p.risk === "sensitive" ? "warning" : "info"}>
                        {p.risk}
                      </Badge>
                    ) : (
                      <Badge tone="neutral">standard</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="text-[12px] text-muted-strong">
        Signed in as <span className="font-semibold text-ink">{admin.fullName}</span> · matrix last rendered{" "}
        {formatDateTime(new Date())} · changes are attributed to your admin account.
      </p>
    </div>
  );
}
