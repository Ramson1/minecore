import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Filter, Search, Users, UserX, Wallet } from "lucide-react";

import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  Input,
  PageHeader,
  Select,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { KYC_STATUSES, USER_STATUSES, roleLabel, statusLabel } from "@/lib/constants";
import { can, requireAdmin } from "@/lib/auth";
import { getAdminCustomerRows } from "@/lib/repo";
import { formatDate, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Customers",
  description: "Customers registered under your MineCore referral book with KYC, wallet and contract status.",
};

export const instant = false;

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; kyc?: string }>;
}) {
  const admin = await requireAdmin("customers.view");
  const sp = await searchParams;
  const rows = getAdminCustomerRows(admin);
  const manage = can(admin, "customers.manage");

  const q = (sp.q ?? "").trim().toLowerCase();
  const statusFilter = USER_STATUSES.includes(sp.status as (typeof USER_STATUSES)[number]) ? (sp.status as string) : "all";
  const kycFilter = KYC_STATUSES.includes(sp.kyc as (typeof KYC_STATUSES)[number]) ? (sp.kyc as string) : "all";

  const filtered = rows.filter((r) => {
    if (statusFilter !== "all" && r.profile.status !== statusFilter) return false;
    if (kycFilter !== "all" && r.profile.kycStatus !== kycFilter) return false;
    if (q) {
      const hay = `${r.profile.fullName} ${r.profile.email} ${r.profile.phone} ${r.profile.country}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalWallet = rows.reduce((s, r) => s + r.wallet.totalUsd, 0);
  const active = rows.filter((r) => r.profile.status === "active").length;
  const flagged = rows.filter((r) => r.profile.status === "suspended" || r.profile.status === "restricted").length;
  const verified = rows.filter((r) => r.profile.kycStatus === "verified").length;
  const hasFilters = q !== "" || statusFilter !== "all" || kycFilter !== "all";
  const scopeLabel = admin.role === "super_admin" ? "All customer books" : `Referral book ${admin.referralCode ?? "—"}`;

  return (
    <div>
      <PageHeader
        eyebrow="Customer book"
        title="Customers"
        description={`${rows.length} customer${rows.length === 1 ? "" : "s"} in ${scopeLabel}. Open a profile for contracts, ledger, deposits, withdrawals and security context.`}
        actions={
          can(admin, "finance.view") ? (
            <ButtonLink href="/admin/reports" variant="outline">
              <Wallet className="h-4 w-4" /> Financial reports
            </ButtonLink>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Customers in scope" value={rows.length} hint={scopeLabel} icon={Users} />
        <StatCard label="Active accounts" value={active} hint={`${flagged} suspended or restricted`} icon={BadgeCheck} tone="success" />
        <StatCard label="KYC verified" value={verified} hint={`${rows.length - verified} pending, unverified or rejected`} icon={BadgeCheck} tone="info" />
        <StatCard label="Combined wallet value" value={formatUsd(totalWallet)} hint="Available + reserved across all assets" icon={Wallet} tone="gold" />
      </div>

      <Card className="mt-5">
        <CardHeader
          title="Filter customers"
          description="Search by name, email, phone or country. Filters combine with AND."
          icon={Filter}
        />
        <form method="get" className="grid gap-3 border-t border-line px-5 py-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-end">
          <div>
            <label htmlFor="cust-q" className="field-label">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-strong" />
              <Input id="cust-q" name="q" defaultValue={sp.q ?? ""} placeholder="Name, email, phone…" className="!pl-9" />
            </div>
          </div>
          <div>
            <label htmlFor="cust-status" className="field-label">
              Account status
            </label>
            <Select id="cust-status" name="status" defaultValue={statusFilter}>
              <option value="all">All statuses</option>
              {USER_STATUSES.filter((s) => s !== "pending").map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="cust-kyc" className="field-label">
              KYC verification
            </label>
            <Select id="cust-kyc" name="kyc" defaultValue={kycFilter}>
              <option value="all">All KYC states</option>
              {KYC_STATUSES.map((k) => (
                <option key={k} value={k}>
                  {statusLabel(k)}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="primary" size="md" className="flex-1 lg:flex-none">
              Apply filters
            </Button>
            {hasFilters && (
              <ButtonLink href="/admin/customers" variant="outline" size="md">
                Reset
              </ButtonLink>
            )}
          </div>
        </form>
      </Card>

      <div className="mt-5">
        {filtered.length === 0 ? (
          <Card>
            <EmptyState
              icon={rows.length === 0 ? Users : UserX}
              title={rows.length === 0 ? "No customers in your book yet" : "No customers match these filters"}
              description={
                rows.length === 0
                  ? admin.role === "super_admin"
                    ? "Customer registrations will appear here as they complete verification."
                    : `Share your referral link /r/${admin.referralCode ?? "CODE"} so customers can register under your code.`
                  : "Adjust the search, status or KYC filters to widen the results."
              }
              action={
                rows.length === 0 ? (
                  can(admin, "settings.view") ? (
                    <ButtonLink href="/admin/settings" variant="outline">
                      View referral codes
                    </ButtonLink>
                  ) : undefined
                ) : (
                  <ButtonLink href="/admin/customers" variant="outline">
                    Clear filters
                  </ButtonLink>
                )
              }
            />
          </Card>
        ) : (
          <>
            {/* Desktop table */}
            <Card className="hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-[12.5px]">
                  <thead>
                    <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                      <th className="px-5 py-3 font-semibold">Customer</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">KYC</th>
                      <th className="px-4 py-3 font-semibold">Referral book</th>
                      <th className="px-4 py-3 text-right font-semibold">Contracts</th>
                      <th className="px-4 py-3 text-right font-semibold">Wallet value</th>
                      <th className="px-4 py-3 font-semibold">Joined</th>
                      <th className="px-5 py-3 text-right font-semibold">Open</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filtered.map((r) => (
                      <tr key={r.profile.id} className="align-middle hover:bg-[#fafbfd]">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={r.profile.fullName} tone={r.profile.avatarTone} size="sm" />
                            <div className="min-w-0">
                              <Link href={`/admin/customers/${r.profile.id}`} className="block truncate font-semibold text-ink hover:text-royal">
                                {r.profile.fullName}
                              </Link>
                              <p className="truncate text-[11.5px] text-muted-strong">{r.profile.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={r.profile.status} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={r.profile.kycStatus} />
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-ink">{r.adminName}</p>
                          <p className="font-mono text-[11px] text-muted-strong">{r.referralCode}</p>
                        </td>
                        <td className="px-4 py-3 text-right num">
                          <span className="font-semibold text-ink">{r.activeContracts}</span>
                          <span className="text-muted-strong"> / {r.totalContracts}</span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-ink num">{formatUsd(r.wallet.totalUsd)}</td>
                        <td className="px-4 py-3 text-muted-strong num">{formatDate(r.profile.createdAt)}</td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            href={`/admin/customers/${r.profile.id}`}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-[12.5px] font-semibold text-royal transition-colors hover:bg-[#eef3f8] hover:text-navy"
                          >
                            View <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Mobile cards */}
            <div className="grid gap-3 md:hidden">
              {filtered.map((r) => (
                <Card key={r.profile.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={r.profile.fullName} tone={r.profile.avatarTone} size="md" />
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/customers/${r.profile.id}`} className="block truncate font-display text-[15px] font-bold text-ink">
                        {r.profile.fullName}
                      </Link>
                      <p className="truncate text-[12px] text-muted-strong">{r.profile.email}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <StatusBadge status={r.profile.status} />
                        <StatusBadge status={r.profile.kycStatus} />
                      </div>
                    </div>
                    <p className="shrink-0 text-right font-display text-[15px] font-extrabold text-ink num">{formatUsd(r.wallet.totalUsd)}</p>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-line bg-[#fafbfd] px-3 py-2.5 text-[11.5px]">
                    <div>
                      <dt className="text-muted-strong">Referral book</dt>
                      <dd className="truncate font-semibold text-ink">{r.adminName}</dd>
                      <dd className="font-mono text-[10.5px] text-muted-strong">{r.referralCode}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-strong">Contracts (active / total)</dt>
                      <dd className="font-semibold text-ink num">
                        {r.activeContracts} / {r.totalContracts}
                      </dd>
                      <dd className="text-muted-strong">Joined {formatDate(r.profile.createdAt)}</dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <Badge tone="neutral">{roleLabel(r.profile.role)}</Badge>
                    <ButtonLink
                      href={`/admin/customers/${r.profile.id}`}
                      variant="primary"
                      size="sm"
                      className="flex-1 sm:flex-none"
                    >
                      Open customer <ArrowRight className="h-3.5 w-3.5" />
                    </ButtonLink>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>

      <p className="mt-4 text-[11.5px] leading-relaxed text-muted-strong">
        {manage
          ? "Your role can suspend, reactivate or restrict customers in your book. Every change requires a reason and is written to the audit trail."
          : "Your role has read-only access to customer profiles. Account status changes require the customers.manage permission."}
      </p>
    </div>
  );
}
