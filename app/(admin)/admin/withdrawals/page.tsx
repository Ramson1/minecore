import type { Metadata } from "next";
import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  Clock,
  Coins,
  Filter,
  Landmark,
  Search,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import { WithdrawalActions } from "@/components/forms/admin-forms";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Select,
  StatCard,
  StatusBadge,
  TabLinks,
} from "@/components/ui";
import { can, requireAdmin } from "@/lib/auth";
import { statusLabel } from "@/lib/constants";
import { getAdminBook, getSettings } from "@/lib/repo";
import { formatCoin, formatDateTime, formatUsd, timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Withdrawal approvals",
  description: "Review withdrawal requests, approve payouts, request verification, record payout references or reject and return funds.",
};

export const instant = false;

export default async function AdminWithdrawalsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; method?: string; q?: string }>;
}) {
  const admin = await requireAdmin("withdrawals.view");
  const sp = await searchParams;
  const book = getAdminBook(admin);
  const settings = getSettings();
  const manage = can(admin, "withdrawals.manage");
  const customerMap = new Map(book.customers.map((c) => [c.id, c]));

  const all = [...book.withdrawals].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const statuses = ["queue", "pending", "verification_required", "processing", "completed", "rejected", "all"];
  const statusFilter = statuses.includes(sp.status ?? "") ? (sp.status as string) : "queue";
  const methodFilter = sp.method === "crypto" || sp.method === "bank" ? sp.method : "all";
  const q = (sp.q ?? "").trim().toLowerCase();

  const counts: Record<string, number> = {
    queue: all.filter((w) => w.status === "pending" || w.status === "verification_required" || w.status === "processing").length,
    pending: all.filter((w) => w.status === "pending").length,
    verification_required: all.filter((w) => w.status === "verification_required").length,
    processing: all.filter((w) => w.status === "processing").length,
    completed: all.filter((w) => w.status === "completed").length,
    rejected: all.filter((w) => w.status === "rejected").length,
    all: all.length,
  };

  const filtered = all.filter((w) => {
    if (statusFilter === "queue") {
      if (!["pending", "verification_required", "processing"].includes(w.status)) return false;
    } else if (statusFilter !== "all" && w.status !== statusFilter) return false;
    if (methodFilter !== "all" && w.method !== methodFilter) return false;
    if (q) {
      const cust = customerMap.get(w.userId);
      const hay = `${w.ref} ${w.asset} ${w.network ?? ""} ${w.destination} ${w.payoutRef ?? ""} ${cust?.fullName ?? ""} ${cust?.email ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const queueUsd = all
    .filter((w) => ["pending", "verification_required", "processing"].includes(w.status))
    .reduce((s, w) => s + w.usdValue, 0);
  const completedUsd = all.filter((w) => w.status === "completed").reduce((s, w) => s + w.usdValue, 0);
  const completionRate = counts.all > 0 ? (counts.completed / counts.all) * 100 : 0;

  const tabs = [
    { label: "Approval queue", href: "/admin/withdrawals", active: statusFilter === "queue", count: counts.queue },
    { label: "Pending", href: "/admin/withdrawals?status=pending", active: statusFilter === "pending", count: counts.pending },
    { label: "Verification", href: "/admin/withdrawals?status=verification_required", active: statusFilter === "verification_required", count: counts.verification_required },
    { label: "Processing", href: "/admin/withdrawals?status=processing", active: statusFilter === "processing", count: counts.processing },
    { label: "Completed", href: "/admin/withdrawals?status=completed", active: statusFilter === "completed", count: counts.completed },
    { label: "Rejected", href: "/admin/withdrawals?status=rejected", active: statusFilter === "rejected", count: counts.rejected },
    { label: "All", href: "/admin/withdrawals?status=all", active: statusFilter === "all", count: counts.all },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Finance operations"
        title="Withdrawals"
        description="Approve withdrawal requests for payout, record payout references, request additional verification or reject and return held funds. Every decision posts to the ledger and audit trail."
        actions={
          can(admin, "deposits.view") ? (
            <ButtonLink href="/admin/deposits" variant="outline">
              <Coins className="h-4 w-4" /> Deposit review
            </ButtonLink>
          ) : can(admin, "finance.view") ? (
            <ButtonLink href="/admin/reports" variant="outline">
              <Wallet className="h-4 w-4" /> Reports
            </ButtonLink>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="In the approval queue" value={counts.queue} hint={`${formatUsd(queueUsd)} held for review and payout`} icon={Clock} tone="warning" />
        <StatCard label="Paid out (completed)" value={counts.completed} hint={`${formatUsd(completedUsd)} sent to customers in scope`} icon={CheckCircle2} tone="success" />
        <StatCard label="Rejected requests" value={counts.rejected} hint="Held funds returned to available balance" icon={Ban} />
        <StatCard
          label="Completion rate"
          value={`${completionRate.toFixed(0)}%`}
          hint={`${counts.all} total request${counts.all === 1 ? "" : "s"} in your scope`}
          icon={Landmark}
          tone="gold"
        />
      </div>

      <Alert tone="info" icon={ShieldCheck} className="mt-5">
        <span className="text-[12.5px] leading-relaxed">
          Withdrawal controls: minimum {formatUsd(settings.withdraw.minUsd)}, daily cap {formatUsd(settings.withdraw.maxUsdDaily)},
          crypto fee {settings.withdraw.cryptoFeePct}%, bank fee {formatUsd(settings.withdraw.bankFeeFlat)} flat, processing window{" "}
          {settings.withdraw.processingHours}h. {settings.withdraw.require2fa ? "A 2FA code is required on every request." : "2FA is not required by current settings."}
        </span>
      </Alert>

      <div className="mt-5 flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <TabLinks tabs={tabs} />
        <form method="get" className="flex w-full flex-wrap items-end gap-2 xl:w-auto">
          {statusFilter !== "all" && statusFilter !== "queue" && <input type="hidden" name="status" value={statusFilter} />}
          <div className="min-w-[180px] flex-1">
            <label htmlFor="wd-q" className="field-label">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-strong" />
              <Input id="wd-q" name="q" defaultValue={sp.q ?? ""} placeholder="Ref, customer, destination…" className="!pl-9" />
            </div>
          </div>
          <div className="w-[150px]">
            <label htmlFor="wd-method" className="field-label">
              Method
            </label>
            <Select id="wd-method" name="method" defaultValue={methodFilter}>
              <option value="all">All methods</option>
              <option value="crypto">Crypto</option>
              <option value="bank">Bank transfer</option>
            </Select>
          </div>
          <Button type="submit" variant="primary" size="md">
            <Filter className="h-4 w-4" /> Filter
          </Button>
        </form>
      </div>

      <div className="mt-4">
        {filtered.length === 0 ? (
          <Card>
            <EmptyState
              icon={Landmark}
              title={
                statusFilter === "queue"
                  ? "Approval queue is clear"
                  : `No ${statusFilter === "all" || statusFilter === "queue" ? "" : statusLabel(statusFilter).toLowerCase() + " "}withdrawals found`
              }
              description={
                statusFilter === "queue"
                  ? "No withdrawal requests are waiting for approval, verification or payout confirmation in your scope."
                  : "Try another tab, clear the search, or widen the method filter."
              }
              action={
                statusFilter !== "all" || methodFilter !== "all" || q ? (
                  <ButtonLink href="/admin/withdrawals?status=all" variant="outline">
                    View all withdrawals
                  </ButtonLink>
                ) : undefined
              }
            />
          </Card>
        ) : (
          <div className="space-y-4">
            {filtered.map((w) => {
              const cust = customerMap.get(w.userId);
              const open = !["completed", "rejected"].includes(w.status);
              return (
                <Card key={w.id} className="overflow-hidden">
                  <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[12.5px] font-bold text-ink">{w.ref}</span>
                        <StatusBadge status={w.status} />
                        <Badge tone={w.method === "crypto" ? "gold" : "info"}>
                          {w.method === "crypto" ? `Crypto · ${w.asset}` : `Bank transfer · ${w.asset}`}
                        </Badge>
                        {w.method === "crypto" && w.network && <Badge tone="neutral">{w.network}</Badge>}
                        <Badge tone={w.twoFactorVerified ? "success" : "warning"}>
                          {w.twoFactorVerified ? "2FA verified" : "2FA not verified"}
                        </Badge>
                      </div>

                      <div className="mt-3 flex items-center gap-2.5">
                        {cust ? (
                          <>
                            <Avatar name={cust.fullName} tone={cust.avatarTone} size="sm" />
                            <div className="min-w-0">
                              <Link href={`/admin/customers/${cust.id}?tab=withdrawals`} className="block truncate text-[13px] font-semibold text-ink hover:text-royal">
                                {cust.fullName}
                              </Link>
                              <p className="truncate text-[11.5px] text-muted-strong">
                                {cust.email} · KYC {cust.kycStatus}
                              </p>
                            </div>
                          </>
                        ) : (
                          <span className="text-[12.5px] text-muted-strong">Customer record unavailable</span>
                        )}
                      </div>

                      <dl className="mt-3.5 grid gap-x-5 gap-y-2.5 rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 text-[12px] sm:grid-cols-2">
                        <div>
                          <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Requested amount</dt>
                          <dd className="mt-0.5 font-semibold text-ink num">
                            {formatCoin(w.amount, w.asset)} <span className="font-normal text-muted-strong">≈ {formatUsd(w.usdValue)}</span>
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Fee &amp; net payout</dt>
                          <dd className="mt-0.5 font-semibold text-ink num">
                            fee {formatCoin(w.fee, w.asset)} → net {formatCoin(w.netAmount, w.asset)}
                          </dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">
                            {w.method === "crypto" ? "Destination wallet address" : "Destination bank account"}
                          </dt>
                          <dd className="mt-0.5 break-all font-mono text-[11.5px] font-semibold text-ink">{w.destination}</dd>
                        </div>
                        <div>
                          <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Requested</dt>
                          <dd className="mt-0.5 font-semibold text-ink num">
                            {formatDateTime(w.createdAt)} <span className="font-normal text-muted-strong">· {timeAgo(w.createdAt)}</span>
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Last updated</dt>
                          <dd className="mt-0.5 font-semibold text-ink num">{formatDateTime(w.updatedAt)}</dd>
                        </div>
                        {w.payoutRef && (
                          <div className="sm:col-span-2">
                            <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Payout reference</dt>
                            <dd className="mt-0.5 break-all font-mono text-[11.5px] font-semibold text-[#0f7a50]">{w.payoutRef}</dd>
                          </div>
                        )}
                        {w.rejectionReason && (
                          <div className="sm:col-span-2">
                            <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Rejection reason</dt>
                            <dd className="mt-0.5 text-[12px] font-semibold text-[#b13232]">{w.rejectionReason}</dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    <div className="shrink-0 space-y-3 lg:w-[330px]">
                      <div className="rounded-2xl border border-line bg-[#fafbfd] px-4 py-3">
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">USD value held</p>
                        <p className="mt-0.5 font-display text-[22px] font-extrabold tracking-[-0.02em] text-ink num">{formatUsd(w.usdValue)}</p>
                        <p className="text-[11.5px] text-muted-strong num">
                          {open ? "Currently held; returned if rejected" : w.status === "completed" ? "Paid out to the customer" : "Returned to available balance"}
                        </p>
                      </div>

                      {manage ? (
                        <div className="rounded-2xl border border-line bg-white p-4">
                          <WithdrawalActions withdrawal={w} />
                        </div>
                      ) : open ? (
                        <div className="rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 text-[12px] leading-relaxed text-muted-strong">
                          Your role can inspect withdrawal requests but cannot approve, process, reject or record payouts.
                          That requires the <span className="font-mono font-semibold text-ink">withdrawals.manage</span> permission.
                        </div>
                      ) : (
                        <div className="rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 text-[12px] leading-relaxed text-muted-strong">
                          {w.status === "completed" ? (
                            <>
                              Paid out{w.payoutRef ? ` with reference ${w.payoutRef}` : ""}. This request is final.
                            </>
                          ) : (
                            <>Rejected{w.rejectionReason ? `: ${w.rejectionReason}` : ""}. Held funds were returned.</>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {!manage && (
        <Alert tone="info" className="mt-5" icon={ShieldCheck}>
          Read-only view. The <span className="font-mono font-semibold">withdrawals.manage</span> permission is required to
          approve payouts, request verification, record payout references or reject requests.
        </Alert>
      )}
    </div>
  );
}
