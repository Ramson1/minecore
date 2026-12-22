import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDownToLine,
  CheckCircle2,
  Clock,
  History,
  Info,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import { DepositForm } from "@/components/forms/deposit-form";
import {
  Alert,
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  RiskNote,
  StatusBadge,
} from "@/components/ui";
import { requireCustomer } from "@/lib/auth";
import { getSettings, listDepositsByUser } from "@/lib/repo";
import { formatCoin, formatDate, formatDateTime, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Deposit",
  description: "Fund your MineCore wallet with crypto or bank transfer.",
};

export const instant = false;

export default async function DepositPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const user = await requireCustomer();
  const sp = await searchParams;
  const settings = getSettings();
  const deposits = listDepositsByUser(user.id);
  const submitted = sp.submitted ? deposits.find((d) => d.ref === sp.submitted) : undefined;
  const confirmedTotal = deposits.filter((d) => d.status === "confirmed").reduce((s, d) => s + d.usdValue, 0);
  const pendingCount = deposits.filter((d) => d.status === "pending" || d.status === "processing").length;

  return (
    <div>
      <PageHeader
        eyebrow="Wallet funding"
        title="Deposit funds"
        description="Add cash or crypto to your MineCore wallet. Crypto deposits are credited after network confirmations; bank transfers are matched by reference and reviewed by our finance team."
        actions={
          <ButtonLink href="/dashboard/wallet" variant="outline">
            <Wallet className="h-4 w-4" /> View wallet
          </ButtonLink>
        }
      />

      {submitted && (
        <Alert
          tone={submitted.status === "confirmed" ? "success" : "info"}
          icon={submitted.status === "confirmed" ? CheckCircle2 : Clock}
          title={submitted.status === "confirmed" ? "Deposit confirmed" : "Deposit request submitted"}
          className="mb-5"
        >
          {submitted.status === "confirmed" ? (
            <>
              {formatCoin(submitted.amount, submitted.asset)} has been credited to your wallet. Reference{" "}
              <strong className="font-semibold">{submitted.ref}</strong>.
            </>
          ) : (
            <>
              Your {submitted.method === "crypto" ? `${submitted.amount} ${submitted.asset} ${submitted.network ?? ""}` : `bank transfer of ${formatUsd(submitted.amount)}`}{" "}
              is now <strong className="font-semibold">pending confirmation</strong>. Reference{" "}
              <strong className="font-semibold">{submitted.ref}</strong>. You will be notified once it is reviewed —
              usually after the required network confirmations or bank reconciliation.
            </>
          )}
        </Alert>
      )}

      {user.status !== "active" && (
        <Alert tone="warning" className="mb-5">
          Your account is {user.status}. New deposits can only be submitted while your account is active.
        </Alert>
      )}

      {user.kycStatus !== "verified" && (
        <Alert tone="info" icon={ShieldCheck} className="mb-5">
          Deposits and rentals do not require verified identity. You will need to complete verification before requesting
          a withdrawal.
        </Alert>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr] xl:items-start">
        <Card>
          <CardHeader
            title="New deposit"
            description="Choose crypto or bank transfer. Minimum amounts and confirmation requirements are applied automatically."
            icon={ArrowDownToLine}
          />
          <div className="border-t border-line px-5 pb-6 pt-5 sm:px-6">
            <DepositForm settings={settings} />
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-[15.5px] font-bold text-ink">
              <Info className="h-4 w-4 text-royal" /> How deposits are credited
            </h2>
            <ol className="mt-4 space-y-3.5">
              {[
                {
                  t: "Submit the deposit request",
                  d: "For crypto, send the exact asset on the displayed network to the address shown. For bank transfers, use the unique reference in your payment narration.",
                },
                {
                  t: "We verify the transfer",
                  d: `Crypto deposits are confirmed after the network's required confirmations. Bank transfers are reconciled by our finance team (minimum ${formatUsd(settings.deposit.minBankUsd)}).`,
                },
                {
                  t: "Your wallet is credited",
                  d: "Once confirmed, the asset appears in your available balance and a matching transaction is recorded in your ledger.",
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
            <div className="mt-4 rounded-xl border border-[#ecdcbd] bg-[#fbf7ef] px-3.5 py-3 text-[12px] leading-relaxed text-[#6c5120]">
              Minimum crypto deposit: <strong>{formatUsd(settings.deposit.minCryptoUsd)}</strong> equivalent · Minimum bank
              deposit: <strong>{formatUsd(settings.deposit.minBankUsd)}</strong>. {settings.deposit.confirmationsNote}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Deposit summary"
              description="All-time confirmed deposits and requests in review."
              icon={History}
            />
            <dl className="grid grid-cols-2 gap-px border-t border-line bg-line">
              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Confirmed (USD)</dt>
                <dd className="mt-1 font-display text-[19px] font-extrabold text-ink num">{formatUsd(confirmedTotal)}</dd>
              </div>
              <div className="bg-white px-4 py-3.5">
                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-strong">In review</dt>
                <dd className="mt-1 font-display text-[19px] font-extrabold text-ink num">{pendingCount}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>

      <Card className="mt-5">
        <CardHeader
          title="Deposit history"
          description="Every deposit request you have submitted, newest first."
          icon={History}
          action={<Badge tone="neutral">{deposits.length} total</Badge>}
        />
        {deposits.length === 0 ? (
          <EmptyState
            icon={ArrowDownToLine}
            title="No deposits yet"
            description="Your crypto and bank deposit requests will be listed here with their status and reference."
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto border-t border-line md:block">
              <table className="w-full min-w-[760px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line bg-[#fafbfd] text-[10.5px] uppercase tracking-[0.08em] text-muted-strong">
                    <th className="px-5 py-2.5 font-semibold">Reference</th>
                    <th className="px-4 py-2.5 font-semibold">Method</th>
                    <th className="px-4 py-2.5 font-semibold">Asset</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                    <th className="px-4 py-2.5 text-right font-semibold">USD value</th>
                    <th className="px-4 py-2.5 font-semibold">Submitted</th>
                    <th className="px-5 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {deposits.map((d) => (
                    <tr key={d.id}>
                      <td className="px-5 py-3">
                        <span className="font-mono text-[12px] font-semibold text-ink">{d.ref}</span>
                        {d.bankReference && (
                          <p className="mt-0.5 text-[11px] text-muted-strong">Bank ref: {d.bankReference}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={d.method === "crypto" ? "gold" : "info"}>{d.method === "crypto" ? "Crypto" : "Bank"}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-ink">{d.asset}</span>
                        {d.network && <p className="mt-0.5 text-[11px] text-muted-strong">{d.network}</p>}
                        {d.bankName && <p className="mt-0.5 text-[11px] text-muted-strong">{d.bankName}</p>}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-ink num">{formatCoin(d.amount, d.asset)}</td>
                      <td className="px-4 py-3 text-right text-muted-strong num">{formatUsd(d.usdValue)}</td>
                      <td className="px-4 py-3 text-[12px] text-muted-strong num">{formatDateTime(d.createdAt)}</td>
                      <td className="px-5 py-3">
                        <StatusBadge status={d.status} />
                        {d.method === "crypto" && (d.status === "pending" || d.status === "processing") && (
                          <p className="mt-1 text-[11px] text-muted-strong num">
                            {d.confirmations}/{d.requiredConfirmations} confirmations
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line border-t border-line md:hidden">
              {deposits.map((d) => (
                <li key={d.id} className="px-4 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[12px] font-semibold text-ink">{d.ref}</p>
                      <p className="mt-1 text-[12.5px] font-semibold text-ink num">{formatCoin(d.amount, d.asset)}</p>
                      <p className="mt-0.5 text-[11.5px] text-muted-strong">
                        {d.method === "crypto" ? `Crypto · ${d.network ?? ""}` : `Bank · ${d.bankName ?? "Transfer"}`} ·{" "}
                        {formatDate(d.createdAt)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <StatusBadge status={d.status} />
                      <p className="mt-1 text-[11px] text-muted-strong num">{formatUsd(d.usdValue)}</p>
                    </div>
                  </div>
                  {d.method === "crypto" && (d.status === "pending" || d.status === "processing") && (
                    <p className="mt-2 text-[11.5px] text-muted-strong num">
                      Confirmations: {d.confirmations}/{d.requiredConfirmations}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="border-t border-line px-5 py-3 text-[11.5px] leading-relaxed text-muted-strong">
          Need help with a deposit? Open a ticket in{" "}
          <Link href="/dashboard/support" className="font-semibold text-royal underline underline-offset-2">
            Support
          </Link>{" "}
          and include the reference above.
        </p>
      </Card>

      <RiskNote className="mt-5">
        Always double-check the asset and network before sending funds. Crypto transfers sent on the wrong network or to
        the wrong address may be unrecoverable. Reference coin prices used for crediting are set by MineCore and shown in
        your wallet.
      </RiskNote>
    </div>
  );
}
