import type { Metadata } from "next";
import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  Clock,
  Coins,
  FileText,
  Filter,
  Landmark,
  Play,
  Search,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import { ConfirmSubmit, SubmitButton } from "@/components/controls";
import { DepositRejectForm } from "@/components/forms/admin-forms";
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
import { confirmDepositAction, markDepositProcessingAction } from "@/lib/actions/admin";
import { can, requireAdmin } from "@/lib/auth";
import { DEPOSIT_STATUSES, statusLabel } from "@/lib/constants";
import { getAdminBook, getSettings } from "@/lib/repo";
import { formatCoin, formatDateTime, formatUsd, timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Deposit review",
  description: "Verify, confirm, mark processing or reject customer crypto and bank deposit requests.",
};

export const instant = false;

export default async function AdminDepositsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; method?: string; q?: string }>;
}) {
  const admin = await requireAdmin("deposits.view");
  const sp = await searchParams;
  const book = getAdminBook(admin);
  const settings = getSettings();
  const manage = can(admin, "deposits.manage");
  const customerMap = new Map(book.customers.map((c) => [c.id, c]));

  const all = [...book.deposits].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const statusFilter = DEPOSIT_STATUSES.includes(sp.status as (typeof DEPOSIT_STATUSES)[number]) ? (sp.status as string) : "queue";
  const methodFilter = sp.method === "crypto" || sp.method === "bank" ? sp.method : "all";
  const q = (sp.q ?? "").trim().toLowerCase();

  const counts: Record<string, number> = {
    queue: all.filter((d) => d.status === "pending" || d.status === "processing").length,
    pending: all.filter((d) => d.status === "pending").length,
    processing: all.filter((d) => d.status === "processing").length,
    confirmed: all.filter((d) => d.status === "confirmed").length,
    rejected: all.filter((d) => d.status === "rejected").length,
    failed: all.filter((d) => d.status === "failed").length,
    all: all.length,
  };

  const filtered = all.filter((d) => {
    if (statusFilter === "queue") {
      if (d.status !== "pending" && d.status !== "processing") return false;
    } else if (statusFilter !== "all" && d.status !== statusFilter) return false;
    if (methodFilter !== "all" && d.method !== methodFilter) return false;
    if (q) {
      const cust = customerMap.get(d.userId);
      const hay = `${d.ref} ${d.asset} ${d.network ?? ""} ${d.txHash ?? ""} ${d.bankReference ?? ""} ${cust?.fullName ?? ""} ${cust?.email ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const confirmedUsd = all.filter((d) => d.status === "confirmed").reduce((s, d) => s + d.usdValue, 0);
  const confirmed30Usd = all
    .filter((d) => d.status === "confirmed" && new Date(d.createdAt).getTime() > new Date().getTime() - 30 * 86_400_000)
    .reduce((s, d) => s + d.usdValue, 0);
  const queueUsd = all
    .filter((d) => d.status === "pending" || d.status === "processing")
    .reduce((s, d) => s + d.usdValue, 0);
  const rejectedCount = counts.rejected + counts.failed;

  const tabs = [
    { label: "Review queue", href: "/admin/deposits", active: statusFilter === "queue", count: counts.queue },
    { label: "Pending", href: "/admin/deposits?status=pending", active: statusFilter === "pending", count: counts.pending },
    { label: "Processing", href: "/admin/deposits?status=processing", active: statusFilter === "processing", count: counts.processing },
    { label: "Confirmed", href: "/admin/deposits?status=confirmed", active: statusFilter === "confirmed", count: counts.confirmed },
    { label: "Rejected", href: "/admin/deposits?status=rejected", active: statusFilter === "rejected", count: counts.rejected },
    { label: "All", href: "/admin/deposits?status=all", active: statusFilter === "all", count: counts.all },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Finance operations"
        title="Deposits"
        description={`Crypto and bank deposit requests from customers in your scope. Confirming a deposit credits the customer's wallet and writes a ledger entry; every decision is audited.`}
        actions={
          can(admin, "withdrawals.view") ? (
            <ButtonLink href="/admin/withdrawals" variant="outline">
              <Landmark className="h-4 w-4" /> Payout queue
            </ButtonLink>
          ) : undefined
        }
      />

      {!settings.deposit.cryptoEnabled && (
        <Alert tone="warning" className="mb-5" title="Crypto deposits disabled">
          New crypto deposit submissions are turned off in payment settings. Existing requests can still be reviewed.
        </Alert>
      )}
      {!settings.deposit.bankEnabled && (
        <Alert tone="warning" className="mb-5" title="Bank deposits disabled">
          New bank transfer submissions are turned off in payment settings.
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Awaiting review" value={counts.queue} hint={`${formatUsd(queueUsd)} held in the queue`} icon={Clock} tone="warning" />
        <StatCard label="Confirmed deposits" value={counts.confirmed} hint={`${formatUsd(confirmedUsd)} credited to wallets`} icon={CheckCircle2} tone="success" />
        <StatCard label="Rejected or failed" value={rejectedCount} hint="No funds credited" icon={Ban} tone="default" />
        <StatCard
          label="Confirmed, last 30d"
          value={formatUsd(confirmed30Usd)}
          hint="Settled deposit value in scope"
          icon={Wallet}
          tone="gold"
        />
      </div>

      <div className="mt-6 flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <TabLinks tabs={tabs} />
        <form method="get" className="flex w-full flex-wrap items-end gap-2 xl:w-auto">
          {statusFilter !== "all" && statusFilter !== "queue" && <input type="hidden" name="status" value={statusFilter} />}
          <div className="min-w-[180px] flex-1">
            <label htmlFor="dep-q" className="field-label">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-strong" />
              <Input id="dep-q" name="q" defaultValue={sp.q ?? ""} placeholder="Ref, customer, tx hash…" className="!pl-9" />
            </div>
          </div>
          <div className="w-[150px]">
            <label htmlFor="dep-method" className="field-label">
              Method
            </label>
            <Select id="dep-method" name="method" defaultValue={methodFilter}>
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
              icon={Coins}
              title={
                statusFilter === "queue"
                  ? "Review queue is clear"
                  : `No ${statusFilter === "all" ? "" : statusLabel(statusFilter).toLowerCase() + " "}deposits found`
              }
              description={
                statusFilter === "queue"
                  ? "There are no pending or processing deposits in your scope right now."
                  : "Try another tab, clear the search, or widen the method filter."
              }
              action={
                statusFilter !== "all" || methodFilter !== "all" || q ? (
                  <ButtonLink href="/admin/deposits?status=all" variant="outline">
                    View all deposits
                  </ButtonLink>
                ) : undefined
              }
            />
          </Card>
        ) : (
          <div className="space-y-4">
            {filtered.map((d) => {
              const cust = customerMap.get(d.userId);
              const open = d.status === "pending" || d.status === "processing";
              const canAct = manage && open;
              const network = d.network ?? settings.networks.find((n) => n.coin === d.asset)?.name ?? d.asset;
              return (
                <Card key={d.id} className="overflow-hidden">
                  <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-start lg:justify-between">
                    {/* Left: identity + details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[12.5px] font-bold text-ink">{d.ref}</span>
                        <StatusBadge status={d.status} />
                        <Badge tone={d.method === "crypto" ? "gold" : "info"}>
                          {d.method === "crypto" ? `Crypto · ${d.asset}` : `Bank transfer · ${d.asset}`}
                        </Badge>
                        {d.method === "crypto" && <Badge tone="neutral">{network}</Badge>}
                      </div>

                      <div className="mt-3 flex items-center gap-2.5">
                        {cust ? (
                          <>
                            <Avatar name={cust.fullName} tone={cust.avatarTone} size="sm" />
                            <div className="min-w-0">
                              <Link href={`/admin/customers/${cust.id}?tab=deposits`} className="block truncate text-[13px] font-semibold text-ink hover:text-royal">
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

                      <dl className="mt-3.5 grid gap-x-5 gap-y-2 rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 text-[12px] sm:grid-cols-2">
                        <div>
                          <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Amount submitted</dt>
                          <dd className="mt-0.5 font-semibold text-ink num">
                            {formatCoin(d.amount, d.asset)} <span className="font-normal text-muted-strong">≈ {formatUsd(d.usdValue)}</span>
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Submitted</dt>
                          <dd className="mt-0.5 font-semibold text-ink num">
                            {formatDateTime(d.createdAt)} <span className="font-normal text-muted-strong">· {timeAgo(d.createdAt)}</span>
                          </dd>
                        </div>
                        {d.method === "crypto" ? (
                          <>
                            <div>
                              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Transaction hash</dt>
                              <dd className="mt-0.5 break-all font-mono text-[11.5px] font-semibold text-ink">{d.txHash ?? "— not supplied —"}</dd>
                            </div>
                            <div>
                              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">
                                Confirmations {d.confirmations}/{d.requiredConfirmations}
                              </dt>
                              <dd className="mt-0.5 font-semibold text-ink num">
                                {d.confirmations >= d.requiredConfirmations ? "Threshold met" : `${Math.max(0, d.requiredConfirmations - d.confirmations)} more required`}
                              </dd>
                            </div>
                            {d.address && (
                              <div className="sm:col-span-2">
                                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Deposit address shown to customer</dt>
                                <dd className="mt-0.5 break-all font-mono text-[11.5px] text-muted-strong">{d.address}</dd>
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <div>
                              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Bank reference</dt>
                              <dd className="mt-0.5 break-all font-mono text-[11.5px] font-semibold text-ink">{d.bankReference ?? "— not supplied —"}</dd>
                            </div>
                            <div>
                              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Paying bank</dt>
                              <dd className="mt-0.5 font-semibold text-ink">{d.bankName ?? "—"}</dd>
                            </div>
                            {d.proofName && (
                              <div className="sm:col-span-2">
                                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Proof of payment filename</dt>
                                <dd className="mt-0.5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                                  <FileText className="h-3.5 w-3.5 text-muted-strong" /> {d.proofName}
                                </dd>
                              </div>
                            )}
                          </>
                        )}
                        {d.reviewedAt && (
                          <div className="sm:col-span-2 border-t border-line pt-2 text-[11.5px] text-muted-strong">
                            Reviewed {formatDateTime(d.reviewedAt)} · decision recorded in the audit trail
                          </div>
                        )}
                      </dl>
                    </div>

                    {/* Right: value + actions */}
                    <div className="flex shrink-0 flex-col gap-3 lg:w-[280px]">
                      <div className="rounded-2xl border border-line bg-[#fafbfd] px-4 py-3">
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">USD value to credit</p>
                        <p className="mt-0.5 font-display text-[22px] font-extrabold tracking-[-0.02em] text-ink num">{formatUsd(d.usdValue)}</p>
                        <p className="text-[11.5px] text-muted-strong num">
                          Credits {formatCoin(d.amount, d.asset)} to available balance
                        </p>
                      </div>

                      {canAct ? (
                        <div className="space-y-2.5">
                          {d.status === "pending" && (
                            <form action={markDepositProcessingAction}>
                              <input type="hidden" name="id" value={d.id} />
                              <SubmitButton variant="outline" size="sm" pendingText="Moving to processing…" className="w-full">
                                <Play className="h-3.5 w-3.5" /> Mark processing
                              </SubmitButton>
                            </form>
                          )}
                          <form action={confirmDepositAction}>
                            <input type="hidden" name="id" value={d.id} />
                            <ConfirmSubmit
                              variant="gold"
                              size="sm"
                              className="w-full"
                              pendingText="Confirming…"
                              message={`Confirm ${d.ref} and credit ${formatCoin(d.amount, d.asset)} (${formatUsd(d.usdValue)}) to ${cust?.fullName ?? "the customer"}'s wallet? This posts a ledger entry and is recorded in the audit trail.`}
                            >
                              <ShieldCheck className="h-3.5 w-3.5" /> Confirm &amp; credit wallet
                            </ConfirmSubmit>
                          </form>
                          <details className="group rounded-xl border border-line bg-white">
                            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 px-3 text-[12.5px] font-semibold text-[#9c2b2b] select-none">
                              <Ban className="h-3.5 w-3.5" /> Reject deposit…
                            </summary>
                            <div className="border-t border-line px-3 py-3">
                              <DepositRejectForm depositId={d.id} />
                            </div>
                          </details>
                        </div>
                      ) : !manage && open ? (
                        <div className="rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 text-[12px] leading-relaxed text-muted-strong">
                          Your role is view-only for deposits. Confirming, processing or rejecting requires the{" "}
                          <span className="font-mono font-semibold text-ink">deposits.manage</span> permission.
                        </div>
                      ) : (
                        <div className="rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 text-[12px] leading-relaxed text-muted-strong">
                          {d.status === "confirmed"
                            ? "Funds credited to the customer's available balance and recorded in the ledger. This request is closed."
                            : "This request was rejected or failed. No funds were credited. The customer was notified."}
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
          You have read-only access to deposit requests. The <span className="font-mono font-semibold">deposits.manage</span>{" "}
          permission is required to confirm, mark processing or reject.
        </Alert>
      )}
    </div>
  );
}
