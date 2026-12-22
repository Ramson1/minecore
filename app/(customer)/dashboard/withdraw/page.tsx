import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  CheckCircle2,
  Clock,
  History,
  Info,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import { WithdrawForm, type WithdrawBalance } from "@/components/forms/withdraw-form";
import {
  Alert,
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  RiskNote,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { isDemoMode, requireCustomer } from "@/lib/auth";
import { getDb } from "@/lib/demo/store";
import { getSettings, listWithdrawalsByUser, walletSummary } from "@/lib/repo";
import { formatCoin, formatDate, formatDateTime, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Withdraw",
  description: "Request a crypto or bank withdrawal from your MineCore wallet.",
};

export const instant = false;

export default async function WithdrawPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const user = await requireCustomer();
  const sp = await searchParams;
  const settings = getSettings();
  const db = getDb();
  const wallet = walletSummary(user.id, settings);
  const withdrawals = listWithdrawalsByUser(user.id);
  const submitted = sp.submitted ? withdrawals.find((w) => w.ref === sp.submitted) : undefined;

  const balances: WithdrawBalance[] = wallet.assets.map((a) => ({
    coin: a.coin,
    available: a.available,
    locked: a.locked,
    price: a.price,
    availableUsd: a.availableUsd,
  }));
  const bankAccounts = db.bankAccounts.filter((b) => b.userId === user.id);
  const payoutAddresses = db.payoutAddresses.filter((p) => p.userId === user.id);

  const pending = withdrawals.filter((w) => w.status === "pending" || w.status === "verification_required" || w.status === "processing");
  const completed = withdrawals.filter((w) => w.status === "completed");
  const heldUsd = pending.reduce((s, w) => s + w.usdValue, 0);
  const paidUsd = completed.reduce((s, w) => s + w.usdValue, 0);
  const kycVerified = user.kycStatus === "verified";

  return (
    <div>
      <PageHeader
        eyebrow="Payouts"
        title="Withdraw funds"
        description="Move available funds from your MineCore wallet to a crypto address or saved bank account. Every request is reviewed before payout and may be held for additional verification."
        actions={
          <>
            <ButtonLink href="/dashboard/deposit" variant="outline">
              <Wallet className="h-4 w-4" /> Deposit
            </ButtonLink>
            <ButtonLink href="/dashboard/wallet" variant="ghost">
              Balances
            </ButtonLink>
          </>
        }
      />

      {submitted && (
        <Alert tone="success" icon={CheckCircle2} title="Withdrawal request received" className="mb-5">
          Your request for <strong className="font-semibold">{formatCoin(submitted.amount, submitted.asset)}</strong> was
          submitted and the amount is now held from your available balance. Reference{" "}
          <strong className="font-semibold">{submitted.ref}</strong>. You will be notified when our finance team reviews
          it.
        </Alert>
      )}

      {user.status === "suspended" && (
        <Alert tone="error" icon={ShieldAlert} className="mb-5" title="Account suspended">
          Suspended accounts cannot submit withdrawals. Contact support to request a review.
        </Alert>
      )}
      {user.status === "restricted" && (
        <Alert tone="warning" icon={ShieldAlert} className="mb-5" title="Account restricted">
          Withdrawals are unavailable while your account is restricted. Contact support for more information.
        </Alert>
      )}
      {!kycVerified && user.status === "active" && (
        <Alert tone="warning" icon={ShieldAlert} className="mb-5" title="Identity verification required">
          Withdrawals open once your identity verification (KYC) is approved. You can still deposit and rent capacity in
          the meantime.
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Available to withdraw"
          value={formatUsd(wallet.availableUsd)}
          hint="Across cash and crypto balances"
          icon={Wallet}
          tone="gold"
          href="/dashboard/wallet"
        />
        <StatCard
          label="In review"
          value={pending.length}
          hint={pending.length > 0 ? `${formatUsd(heldUsd)} held pending payout` : "No open withdrawal requests"}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Paid out"
          value={formatUsd(paidUsd)}
          hint={`${completed.length} completed withdrawal${completed.length === 1 ? "" : "s"}`}
          icon={BadgeCheck}
          tone="success"
        />
        <StatCard
          label="Withdrawal limit"
          value={formatUsd(settings.withdraw.maxUsdDaily)}
          hint={`Daily cap · minimum ${formatUsd(settings.withdraw.minUsd)}`}
          icon={Banknote}
          tone="info"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_1fr] xl:items-start">
        <Card>
          <CardHeader
            title="New withdrawal request"
            description={
              kycVerified
                ? "Choose crypto or bank payout. Fees are deducted from the requested amount before transfer."
                : "Verify your identity to unlock withdrawals."
            }
            icon={ArrowUpRight}
          />
          <div className="border-t border-line px-5 pb-6 pt-5 sm:px-6">
            <WithdrawForm
              settings={settings}
              balances={balances}
              bankAccounts={bankAccounts}
              payoutAddresses={payoutAddresses}
              kycVerified={kycVerified}
              demo={isDemoMode()}
            />
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-[15.5px] font-bold text-ink">
              <Info className="h-4 w-4 text-royal" /> How withdrawals are processed
            </h2>
            <ol className="mt-4 space-y-3.5">
              {[
                {
                  t: "Request & hold",
                  d: "The requested amount is held from your available balance immediately so it cannot be spent on new rentals.",
                },
                {
                  t: "Review & verification",
                  d: `Our finance team reviews every request. Complex cases may be held for additional verification (2FA code required: ${settings.withdraw.require2fa ? "yes" : "no"}).`,
                },
                {
                  t: "Payout",
                  d: `Approved requests are paid to your destination. Crypto payouts are typically processed within ${settings.withdraw.processingHours} hours after approval; bank transfers depend on banking networks.`,
                },
              ].map((s, i) => (
                <li key={s.t} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#102a46] text-[11.5px] font-bold text-champagne num">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-ink">{s.t}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-strong">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-4 grid gap-2 rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 text-[12px] text-muted-strong">
              <div className="flex items-center justify-between gap-3">
                <span>Crypto network fee</span>
                <span className="font-semibold text-ink num">{settings.withdraw.cryptoFeePct}% of amount</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span>Bank transfer fee</span>
                <span className="font-semibold text-ink num">{formatUsd(settings.withdraw.bankFeeFlat)} flat</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span>Minimum withdrawal</span>
                <span className="font-semibold text-ink num">{formatUsd(settings.withdraw.minUsd)}</span>
              </div>
            </div>
            <p className="mt-3 text-[11.5px] leading-relaxed text-muted-strong">
              Add or remove saved bank accounts and payout addresses from{" "}
              <Link href="/dashboard/profile" className="font-semibold text-royal underline underline-offset-2">
                Profile &amp; Settings
              </Link>
              .
            </p>
          </Card>

          {pending.length > 0 && (
            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-display text-[15.5px] font-bold text-ink">
                <Clock className="h-4 w-4 text-[#8a5d12]" /> Open requests
              </h2>
              <ul className="mt-3 divide-y divide-line">
                {pending.map((w) => (
                  <li key={w.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold text-ink num">{formatCoin(w.amount, w.asset)}</p>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-muted-strong">{w.ref}</p>
                    </div>
                    <StatusBadge status={w.status} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      <Card className="mt-5">
        <CardHeader
          title="Withdrawal history"
          description="Requests you have submitted, including holds and payouts."
          icon={History}
          action={<Badge tone="neutral">{withdrawals.length} total</Badge>}
        />
        {withdrawals.length === 0 ? (
          <EmptyState
            icon={ArrowUpRight}
            title="No withdrawals yet"
            description="Once your identity is verified you can request a crypto or bank withdrawal; requests appear here with their status."
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto border-t border-line md:block">
              <table className="w-full min-w-[820px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                    <th className="px-5 py-2.5 font-semibold">Reference</th>
                    <th className="px-4 py-2.5 font-semibold">Method</th>
                    <th className="px-4 py-2.5 font-semibold">Destination</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Fee</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Net</th>
                    <th className="px-4 py-2.5 font-semibold">Requested</th>
                    <th className="px-5 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {withdrawals.map((w) => (
                    <tr key={w.id}>
                      <td className="px-5 py-3 font-mono text-[12px] font-semibold text-ink">{w.ref}</td>
                      <td className="px-4 py-3">
                        <Badge tone={w.method === "crypto" ? "gold" : "info"}>{w.method === "crypto" ? "Crypto" : "Bank"}</Badge>
                      </td>
                      <td className="max-w-[220px] px-4 py-3">
                        <p className="truncate text-[12px] text-ink">{w.destination}</p>
                        {w.network && <p className="mt-0.5 text-[11px] text-muted-strong">{w.network}</p>}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-ink num">{formatCoin(w.amount, w.asset)}</td>
                      <td className="px-4 py-3 text-right text-muted-strong num">
                        {w.method === "bank" ? formatUsd(w.fee) : formatCoin(w.fee, w.asset)}
                      </td>
                      <td className="px-4 py-3 text-right text-ink num">
                        {w.method === "bank" ? formatUsd(w.netAmount) : formatCoin(w.netAmount, w.asset)}
                      </td>
                      <td className="px-4 py-3 text-[12px] text-muted-strong num">{formatDateTime(w.createdAt)}</td>
                      <td className="px-5 py-3">
                        <StatusBadge status={w.status} />
                        {w.rejectionReason && (
                          <p className="mt-1 max-w-[180px] text-[11px] leading-snug text-[#b13232]">{w.rejectionReason}</p>
                        )}
                        {w.payoutRef && (
                          <p className="mt-1 font-mono text-[10.5px] text-muted-strong">Payout: {w.payoutRef}</p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line border-t border-line md:hidden">
              {withdrawals.map((w) => (
                <li key={w.id} className="px-4 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[12px] font-semibold text-ink">{w.ref}</p>
                      <p className="mt-1 text-[13px] font-bold text-ink num">
                        {w.method === "bank" ? formatUsd(w.netAmount) : formatCoin(w.netAmount, w.asset)}
                        <span className="ml-1.5 text-[11px] font-normal text-muted-strong">
                          net · fee {w.method === "bank" ? formatUsd(w.fee) : formatCoin(w.fee, w.asset)}
                        </span>
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px] text-muted-strong">
                        {w.method === "crypto" ? `Crypto · ${w.network ?? ""}` : "Bank transfer"} · {formatDate(w.createdAt)}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[10.5px] text-muted-strong">{w.destination}</p>
                    </div>
                    <StatusBadge status={w.status} />
                  </div>
                  {w.rejectionReason && (
                    <p className="mt-2 rounded-lg bg-[#fdf0f0] px-2.5 py-1.5 text-[11.5px] text-[#9c2b2b]">
                      {w.rejectionReason}
                    </p>
                  )}
                  {w.payoutRef && (
                    <p className="mt-2 font-mono text-[10.5px] text-muted-strong">Payout ref: {w.payoutRef}</p>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="flex items-start gap-1.5 border-t border-line px-5 py-3 text-[11.5px] leading-relaxed text-muted-strong">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-royal" />
          Rejected withdrawals are returned to your available balance automatically. If a request shows verification
          required, our compliance team will contact you through Support.
        </p>
      </Card>

      <RiskNote className="mt-5">
        Crypto withdrawals are irreversible once broadcast to the network. Confirm the destination address and network
        carefully; MineCore cannot recover funds sent to an incorrect address. Read the{" "}
        <Link href="/legal/terms" className="font-semibold underline underline-offset-2">
          Terms of Service
        </Link>{" "}
        for payout rules.
      </RiskNote>
    </div>
  );
}
