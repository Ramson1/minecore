import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CircleDollarSign,
  Coins,
  CreditCard,
  Headset,
  History,
  Landmark,
  Laptop,
  MapPin,
  Package,
  ShieldCheck,
  TrendingUp,
  UserCog,
  Wallet,
} from "lucide-react";

import { AdjustmentForm, CustomerStatusForm } from "@/components/forms/admin-forms";
import {
  Alert,
  Avatar,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  StatCard,
  StatusBadge,
  TabLinks,
} from "@/components/ui";
import { can, requireAdmin } from "@/lib/auth";
import { roleLabel, statusLabel, TX_TYPE_LABEL } from "@/lib/constants";
import { getAdminCustomerDetail, getSettings } from "@/lib/repo";
import { cn, formatCoin, formatDate, formatDateTime, formatNumber, formatUsd, timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Customer profile",
  description: "Scoped customer profile with contracts, ledger, deposits, withdrawals, KYC and security context.",
};

const TABS = ["overview", "contracts", "transactions", "deposits", "withdrawals", "security"] as const;
type Tab = (typeof TABS)[number];

export const instant = false;

export default async function AdminCustomerDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const admin = await requireAdmin("customers.view");
  const { id } = await params;
  const sp = await searchParams;
  const detail = getAdminCustomerDetail(admin, id);
  if (!detail) notFound();

  const tab: Tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : "overview";
  const { profile: c, owner, wallet, contracts, transactions, deposits, withdrawals, mining, tickets, loginHistory, activity, sessions } = detail;
  const settings = getSettings();
  const manage = can(admin, "customers.manage");
  const canAdjust = can(admin, "finance.adjust");
  const activeContracts = contracts.filter((k) => k.status === "active");
  const totalMined = contracts.reduce((s, k) => s + k.accumulatedUsd, 0);
  const pendingTx = transactions.filter((t) => t.status === "pending" || t.status === "processing");
  const failedLogins = loginHistory.filter((l) => !l.success);
  const base = `/admin/customers/${c.id}`;
  const locked = c.status === "pending";

  const tabs = [
    { label: "Overview", href: base, active: tab === "overview" },
    { label: "Contracts", href: `${base}?tab=contracts`, active: tab === "contracts", count: contracts.length },
    { label: "Transactions", href: `${base}?tab=transactions`, active: tab === "transactions", count: transactions.length },
    { label: "Deposits", href: `${base}?tab=deposits`, active: tab === "deposits", count: deposits.length },
    { label: "Withdrawals", href: `${base}?tab=withdrawals`, active: tab === "withdrawals", count: withdrawals.length },
    { label: "Security", href: `${base}?tab=security`, active: tab === "security" },
  ];

  return (
    <div>
      <Link
        href="/admin/customers"
        className="mb-4 inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-muted-strong transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All customers
      </Link>

      {/* Identity strip */}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={c.fullName} tone={c.avatarTone} size="lg" />
            <div className="min-w-0">
              <h1 className="truncate font-display text-[21px] font-extrabold tracking-[-0.025em] text-ink sm:text-[24px]">
                {c.fullName}
              </h1>
              <p className="truncate text-[13px] text-muted-strong">{c.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <StatusBadge status={c.status} />
                <StatusBadge status={c.kycStatus} />
                <Badge tone="neutral">{roleLabel(c.role)}</Badge>
                {c.twoFactorEnabled && <Badge tone="success">2FA on</Badge>}
              </div>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-[12px] sm:text-right">
            <div>
              <dt className="text-muted-strong">Referral book</dt>
              <dd className="font-semibold text-ink">{owner?.fullName ?? "—"}</dd>
              <dd className="font-mono text-[11px] text-royal">{owner?.referralCode ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-muted-strong">Customer ID</dt>
              <dd className="font-mono text-[12px] font-semibold text-ink">{c.id}</dd>
              <dd className="text-muted-strong">Joined {formatDate(c.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-muted-strong">Phone</dt>
              <dd className="font-semibold text-ink num">{c.phone || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted-strong">Country</dt>
              <dd className="font-semibold text-ink">{c.country || "—"}</dd>
            </div>
          </dl>
        </div>
      </Card>

      <div className="mt-5">
        <TabLinks tabs={tabs} />
      </div>

      {/* ---------------------------------------------------------------- */}
      {tab === "overview" && (
        <div className="mt-4 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Wallet value"
              value={formatUsd(wallet.totalUsd)}
              hint={`${formatUsd(wallet.availableUsd)} available · ${formatUsd(wallet.lockedUsd)} reserved`}
              icon={Wallet}
              tone="gold"
            />
            <StatCard
              label="Active contracts"
              value={activeContracts.length}
              hint={`${contracts.length} contract${contracts.length === 1 ? "" : "s"} in total`}
              icon={Package}
            />
            <StatCard
              label="Accumulated output (est.)"
              value={formatUsd(totalMined)}
              hint="Illustrative contract records · not guaranteed"
              icon={TrendingUp}
              tone="success"
            />
            <StatCard
              label="Ledger entries"
              value={transactions.length}
              hint={`${pendingTx.length} pending or processing`}
              icon={CircleDollarSign}
              tone="info"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:items-start">
            <div className="space-y-5">
              <Card>
                <CardHeader
                  title="Wallet balances"
                  description="Assets held for this customer across available and reserved (locked) balances."
                  icon={Wallet}
                />
                {wallet.assets.length === 0 ? (
                  <EmptyState icon={Wallet} title="No wallet assets" description="Balances appear after the first confirmed deposit." className="py-8" />
                ) : (
                  <div className="overflow-x-auto border-t border-line">
                    <table className="w-full min-w-[480px] text-left text-[12.5px]">
                      <thead>
                        <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                          <th className="px-5 py-2.5 font-semibold">Asset</th>
                          <th className="px-4 py-2.5 text-right font-semibold">Available</th>
                          <th className="px-4 py-2.5 text-right font-semibold">Reserved</th>
                          <th className="px-5 py-2.5 text-right font-semibold">USD value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {wallet.assets.map((a) => (
                          <tr key={a.coin}>
                            <td className="px-5 py-2.5">
                              <span className="font-semibold text-ink">{a.coin}</span>
                              <span className="ml-2 text-[11.5px] text-muted-strong">@ {formatUsd(a.price)}</span>
                            </td>
                            <td className="px-4 py-2.5 text-right text-ink num">{formatCoin(a.available, a.coin)}</td>
                            <td className="px-4 py-2.5 text-right text-muted-strong num">{formatCoin(a.locked, a.coin)}</td>
                            <td className="px-5 py-2.5 text-right font-semibold text-ink num">{formatUsd(a.totalUsd)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>

              <Card>
                <CardHeader
                  title="Recent contracts"
                  description={`${contracts.length} total across all statuses.`}
                  icon={Package}
                  action={
                    contracts.length > 0 ? (
                      <Link href={`${base}?tab=contracts`} className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                        All contracts <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : undefined
                  }
                />
                {contracts.length === 0 ? (
                  <EmptyState icon={Package} title="No contracts yet" description="This customer has not rented mining capacity." className="py-8" />
                ) : (
                  <ul className="divide-y divide-line border-t border-line">
                    {contracts.slice(0, 4).map((k) => (
                      <li key={k.id} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                        <div className="min-w-0">
                          <Link href={`/admin/contracts/${k.id}`} className="block truncate text-[13px] font-semibold text-ink hover:text-royal">
                            {k.machineName}
                          </Link>
                          <p className="truncate text-[11.5px] text-muted-strong num">
                            {k.code} · {formatNumber(k.capacity, 2)} {k.capacityUnit} · {k.durationDays} days
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-[13px] font-bold text-ink num">{formatUsd(k.totalCost)}</p>
                          <StatusBadge status={k.status} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card>
                <CardHeader
                  title="Recent ledger activity"
                  description="Latest wallet transactions for this customer."
                  icon={History}
                  action={
                    transactions.length > 0 ? (
                      <Link href={`${base}?tab=transactions`} className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                        All transactions <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : undefined
                  }
                />
                {transactions.length === 0 ? (
                  <EmptyState icon={History} title="No transactions" description="The ledger for this customer is empty." className="py-8" />
                ) : (
                  <div className="overflow-x-auto border-t border-line">
                    <table className="w-full min-w-[520px] text-left text-[12.5px]">
                      <thead>
                        <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                          <th className="px-5 py-2.5 font-semibold">Reference</th>
                          <th className="px-4 py-2.5 font-semibold">Type</th>
                          <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                          <th className="px-4 py-2.5 font-semibold">Status</th>
                          <th className="px-5 py-2.5 text-right font-semibold">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {transactions.slice(0, 5).map((t) => (
                          <tr key={t.id}>
                            <td className="px-5 py-2.5 font-mono text-[12px] text-ink">{t.ref}</td>
                            <td className="px-4 py-2.5 text-muted-strong">{TX_TYPE_LABEL[t.type]}</td>
                            <td className={cn("px-4 py-2.5 text-right font-semibold num", t.amount < 0 ? "text-[#b13232]" : "text-[#0f7a50]")}>
                              {t.amount < 0 ? "−" : "+"}
                              {formatCoin(Math.abs(t.amount), t.coin)}
                            </td>
                            <td className="px-4 py-2.5">
                              <StatusBadge status={t.status} />
                            </td>
                            <td className="px-5 py-2.5 text-right text-muted-strong num">{formatDate(t.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </div>

            <div className="space-y-5">
              <Card>
                <CardHeader title="Account & KYC" description="Identity and verification context." icon={BadgeCheck} />
                <dl className="space-y-2.5 border-t border-line px-5 py-4 text-[12.5px] sm:px-6">
                  {[
                    ["Account status", statusLabel(c.status)],
                    ["KYC verification", statusLabel(c.kycStatus)],
                    ["Two-factor auth", c.twoFactorEnabled ? "Enabled" : "Disabled"],
                    ["Country", c.country || "—"],
                    ["Member since", formatDate(c.createdAt)],
                    ["Last sign-in", formatDateTime(c.lastLoginAt)],
                    ["Total contracts", String(contracts.length)],
                    ["Support tickets", String(tickets.length)],
                    ["Mining records", String(mining.length)],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-3">
                      <dt className="text-muted-strong">{k}</dt>
                      <dd className="font-semibold text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>
                {c.adminNote && (
                  <div className="border-t border-line px-5 py-3.5 text-[12px] leading-relaxed text-muted-strong sm:px-6">
                    <span className="font-semibold text-ink">Internal note:</span> {c.adminNote}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 border-t border-line px-5 py-3.5 sm:px-6">
                  {tickets.slice(0, 2).map((t) => (
                    <Link
                      key={t.id}
                      href={`/admin/support/${t.id}`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-[#fafbfd] px-2.5 text-[12px] font-semibold text-ink hover:border-royal hover:text-royal"
                    >
                      <Headset className="h-3.5 w-3.5" /> {t.ref}
                    </Link>
                  ))}
                  {can(admin, "support.view") && (
                    <Link
                      href="/admin/support"
                      className="inline-flex min-h-9 items-center gap-1 text-[12px] font-semibold text-royal hover:text-navy"
                    >
                      Support queue <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </Card>

              {manage && (
                <Card>
                  <CardHeader
                    title="Account status control"
                    description="Suspend, restrict or reactivate this customer. Requires a reason."
                    icon={UserCog}
                  />
                  <div className="border-t border-line px-5 py-4 sm:px-6">
                    {locked && (
                      <Alert tone="info" className="mb-4">
                        This customer is still pending email verification and cannot sign in yet. Status changes can be
                        applied once they verify, or leave as pending.
                      </Alert>
                    )}
                    <CustomerStatusForm customerId={c.id} status={c.status} locked={locked} />
                  </div>
                </Card>
              )}

              {canAdjust && (
                <Card>
                  <CardHeader
                    title="Manual wallet adjustment"
                    description="Credit or debit this customer's USD available balance. Posted to the ledger and audit trail."
                    icon={CircleDollarSign}
                  />
                  <div className="border-t border-line px-5 py-4 sm:px-6">
                    <AdjustmentForm customers={[{ id: c.id, name: c.fullName }]} />
                  </div>
                </Card>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {tab === "contracts" && (
        <Card className="mt-4">
          <CardHeader
            title="Contracts"
            description={`${contracts.length} contract${contracts.length === 1 ? "" : "s"} for ${c.fullName}.`}
            icon={Package}
          />
          {contracts.length === 0 ? (
            <EmptyState icon={Package} title="No contracts" description="This customer has not rented capacity yet." className="py-10" />
          ) : (
            <div className="overflow-x-auto border-t border-line">
              <table className="w-full min-w-[760px] text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                    <th className="px-5 py-3 font-semibold">Contract</th>
                    <th className="px-4 py-3 font-semibold">Machine</th>
                    <th className="px-4 py-3 text-right font-semibold">Capacity</th>
                    <th className="px-4 py-3 text-right font-semibold">Cost</th>
                    <th className="px-4 py-3 font-semibold">Term</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {contracts.map((k) => (
                    <tr key={k.id} className="hover:bg-[#fafbfd]">
                      <td className="px-5 py-3 font-mono text-[12px] font-semibold text-ink">{k.code}</td>
                      <td className="px-4 py-3 text-ink">{k.machineName}</td>
                      <td className="px-4 py-3 text-right text-ink num">
                        {formatNumber(k.capacity, 2)} {k.capacityUnit}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-ink num">{formatUsd(k.totalCost)}</td>
                      <td className="px-4 py-3 text-muted-strong num">
                        {formatDate(k.startDate)} → {formatDate(k.endDate)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={k.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link href={`/admin/contracts/${k.id}`} className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                          View <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* ---------------------------------------------------------------- */}
      {tab === "transactions" && (
        <Card className="mt-4">
          <CardHeader
            title="Transaction ledger"
            description={`${transactions.length} entr${transactions.length === 1 ? "y" : "ies"} for ${c.fullName}, newest first.`}
            icon={History}
          />
          {transactions.length === 0 ? (
            <EmptyState icon={History} title="No transactions" description="Deposits, rentals, mining rewards and withdrawals appear here." className="py-10" />
          ) : (
            <>
              <div className="hidden overflow-x-auto border-t border-line md:block">
                <table className="w-full min-w-[820px] text-left text-[12.5px]">
                  <thead>
                    <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                      <th className="px-5 py-3 font-semibold">Reference</th>
                      <th className="px-4 py-3 font-semibold">Type</th>
                      <th className="px-4 py-3 font-semibold">Description</th>
                      <th className="px-4 py-3 text-right font-semibold">Amount</th>
                      <th className="px-4 py-3 text-right font-semibold">USD value</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {transactions.map((t) => (
                      <tr key={t.id} className="hover:bg-[#fafbfd]">
                        <td className="px-5 py-3 font-mono text-[12px] text-ink">{t.ref}</td>
                        <td className="px-4 py-3 text-muted-strong">{TX_TYPE_LABEL[t.type]}</td>
                        <td className="max-w-[240px] truncate px-4 py-3 text-ink">{t.description}</td>
                        <td className={cn("px-4 py-3 text-right font-semibold num", t.amount < 0 ? "text-[#b13232]" : "text-[#0f7a50]")}>
                          {t.amount < 0 ? "−" : "+"}
                          {formatCoin(Math.abs(t.amount), t.coin)}
                        </td>
                        <td className="px-4 py-3 text-right text-ink num">{formatUsd(t.usdValue)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={t.status} />
                        </td>
                        <td className="px-5 py-3 text-right text-muted-strong num">{formatDateTime(t.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="divide-y divide-line border-t border-line md:hidden">
                {transactions.map((t) => (
                  <li key={t.id} className="px-4 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-ink">{TX_TYPE_LABEL[t.type]}</p>
                        <p className="truncate font-mono text-[11px] text-muted-strong">{t.ref}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className={cn("text-[13px] font-bold num", t.amount < 0 ? "text-[#b13232]" : "text-[#0f7a50]")}>
                          {t.amount < 0 ? "−" : "+"}
                          {formatCoin(Math.abs(t.amount), t.coin)}
                        </p>
                        <p className="text-[11.5px] text-muted-strong num">{formatUsd(t.usdValue)}</p>
                      </div>
                    </div>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-muted-strong">{t.description}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <StatusBadge status={t.status} />
                      <span className="text-[11.5px] text-muted-strong num">{formatDateTime(t.createdAt)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      )}

      {/* ---------------------------------------------------------------- */}
      {tab === "deposits" && (
        <Card className="mt-4">
          <CardHeader
            title="Deposits"
            description={`${deposits.length} deposit request${deposits.length === 1 ? "" : "s"} submitted by ${c.fullName}.`}
            icon={Coins}
            action={
              can(admin, "deposits.view") ? (
                <Link href="/admin/deposits" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                  Deposit queue <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : undefined
            }
          />
          {deposits.length === 0 ? (
            <EmptyState icon={Coins} title="No deposits" description="This customer has not submitted any deposit requests." className="py-10" />
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {deposits.map((d) => (
                <li key={d.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12.5px] font-semibold text-ink">{d.ref}</span>
                      <StatusBadge status={d.status} />
                      <Badge tone="neutral">{d.method === "crypto" ? (d.network ?? d.asset) : "Bank transfer"}</Badge>
                    </div>
                    <p className="mt-1 text-[12px] text-muted-strong num">
                      {formatCoin(d.amount, d.asset)} · {formatUsd(d.usdValue)} · submitted {formatDateTime(d.createdAt)}
                    </p>
                    {(d.txHash || d.bankReference) && (
                      <p className="mt-0.5 break-all font-mono text-[11.5px] text-muted-strong">{d.txHash ?? d.bankReference}</p>
                    )}
                  </div>
                  <div className="shrink-0 text-left sm:text-right">
                    <p className="font-display text-[16px] font-extrabold text-ink num">{formatUsd(d.usdValue)}</p>
                    {d.reviewedAt && <p className="text-[11px] text-muted-strong">Reviewed {formatDateTime(d.reviewedAt)}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {/* ---------------------------------------------------------------- */}
      {tab === "withdrawals" && (
        <Card className="mt-4">
          <CardHeader
            title="Withdrawals"
            description={`${withdrawals.length} withdrawal request${withdrawals.length === 1 ? "" : "s"} from ${c.fullName}.`}
            icon={Landmark}
            action={
              can(admin, "withdrawals.view") ? (
                <Link href="/admin/withdrawals" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                  Payout queue <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : undefined
            }
          />
          {withdrawals.length === 0 ? (
            <EmptyState icon={Landmark} title="No withdrawals" description="This customer has not requested a withdrawal." className="py-10" />
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {withdrawals.map((w) => (
                <li key={w.id} className="px-5 py-4 sm:px-6">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[12.5px] font-semibold text-ink">{w.ref}</span>
                        <StatusBadge status={w.status} />
                        <Badge tone="neutral">{w.method === "crypto" ? (w.network ?? w.asset) : "Bank transfer"}</Badge>
                      </div>
                      <p className="mt-1 text-[12px] text-muted-strong num">
                        {formatCoin(w.amount, w.asset)} · net {formatCoin(w.netAmount, w.asset)} after {formatCoin(w.fee, w.asset)} fee ·{" "}
                        {formatUsd(w.usdValue)}
                      </p>
                      <p className="mt-0.5 break-all font-mono text-[11.5px] text-muted-strong">{w.destination}</p>
                      {w.payoutRef && (
                        <p className="mt-0.5 break-all text-[11.5px] text-[#0f7a50]">
                          Payout ref: <span className="font-mono font-semibold">{w.payoutRef}</span>
                        </p>
                      )}
                      {w.rejectionReason && (
                        <p className="mt-0.5 text-[11.5px] text-[#b13232]">Rejected: {w.rejectionReason}</p>
                      )}
                    </div>
                    <div className="shrink-0 text-left sm:text-right">
                      <p className="font-display text-[16px] font-extrabold text-ink num">{formatUsd(w.usdValue)}</p>
                      <p className="text-[11px] text-muted-strong">Requested {formatDateTime(w.createdAt)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {/* ---------------------------------------------------------------- */}
      {tab === "security" && (
        <div className="mt-4 grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:items-start">
          <div className="space-y-5">
            <Card>
              <CardHeader
                title="Sign-in history"
                description={`${loginHistory.length} recent attempts · ${failedLogins.length} failed or blocked.`}
                icon={ShieldCheck}
              />
              {loginHistory.length === 0 ? (
                <EmptyState icon={ShieldCheck} title="No sign-in history" description="Login attempts will appear here." className="py-8" />
              ) : (
                <ul className="divide-y divide-line border-t border-line">
                  {loginHistory.map((l) => (
                    <li key={l.id} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className={cn(
                            "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                            l.success ? "bg-[#e9f7f0] text-[#0f7a50]" : "bg-[#fdf0f0] text-[#9c2b2b]",
                          )}
                        >
                          {l.success ? <Laptop className="h-3.5 w-3.5" /> : <MapPin className="h-3.5 w-3.5" />}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-semibold text-ink">
                            {l.success ? "Successful sign-in" : "Failed sign-in"} · {l.device} · {l.browser}
                          </p>
                          <p className="truncate text-[11.5px] text-muted-strong num">
                            {l.location} · IP {l.ip}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-[11.5px] text-muted-strong num">{formatDateTime(l.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader
                title="Account activity"
                description="Customer-side events recorded for this account."
                icon={Activity}
              />
              {activity.length === 0 ? (
                <EmptyState icon={Activity} title="No activity recorded" description="Account events appear here as the customer uses the platform." className="py-8" />
              ) : (
                <ul className="max-h-[420px] divide-y divide-line overflow-y-auto border-t border-line">
                  {activity.map((e) => (
                    <li key={e.id} className="flex items-start justify-between gap-3 px-5 py-3 sm:px-6">
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-semibold text-ink">{e.action}</p>
                        <p className="truncate text-[11.5px] text-muted-strong">{e.description}</p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-strong num">
                          {e.ip} · {e.device} · {e.browser}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <StatusBadge status={e.result} />
                        <p className="mt-1 text-[11px] text-muted-strong num">{timeAgo(e.createdAt)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div className="space-y-5">
            <Card>
              <CardHeader
                title="Sessions"
                description={`${sessions.length} recorded session${sessions.length === 1 ? "" : "s"} for this customer.`}
                icon={CreditCard}
              />
              {sessions.length === 0 ? (
                <EmptyState icon={CreditCard} title="No active sessions" description="Sessions are recorded when the customer signs in." className="py-8" />
              ) : (
                <ul className="divide-y divide-line border-t border-line">
                  {sessions.map((s) => (
                    <li key={s.id} className="px-5 py-3 text-[12px] sm:px-6">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-ink">
                          {s.device} · {s.browser}
                        </span>
                        {s.current && <Badge tone="success">Current</Badge>}
                      </div>
                      <p className="mt-0.5 text-muted-strong num">
                        {s.location} · IP {s.ip}
                      </p>
                      <p className="text-muted-strong num">Started {formatDateTime(s.startedAt)} · active {timeAgo(s.lastActiveAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader
                title="Security settings snapshot"
                description="Platform policy that applies to this customer."
                icon={ShieldCheck}
              />
              <dl className="space-y-2.5 border-t border-line px-5 py-4 text-[12.5px] sm:px-6">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-strong">Withdrawal 2FA requirement</dt>
                  <dd className="font-semibold text-ink">{settings.withdraw.require2fa ? "Required" : "Optional"}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-strong">Customer 2FA</dt>
                  <dd className="font-semibold text-ink">{c.twoFactorEnabled ? "Enabled" : "Not enabled"}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-strong">Withdrawal processing window</dt>
                  <dd className="font-semibold text-ink num">{settings.withdraw.processingHours}h</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-strong">Failed sign-in attempts</dt>
                  <dd className="font-semibold text-ink num">{failedLogins.length}</dd>
                </div>
              </dl>
              {can(admin, "security.view") && (
                <div className="border-t border-line px-5 py-3.5 sm:px-6">
                  <Link href="/admin/security" className="inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-royal hover:text-navy">
                    Security &amp; monitoring <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </Card>

            {manage && (
              <Card>
                <CardHeader title="Account status control" description="Changes are logged with a reason." icon={UserCog} />
                <div className="border-t border-line px-5 py-4 sm:px-6">
                  <CustomerStatusForm customerId={c.id} status={c.status} locked={locked} />
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
