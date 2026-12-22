import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Headset,
  LifeBuoy,
  MessageSquare,
  Plus,
  ShieldCheck,
  Ticket,
} from "lucide-react";

import { TicketCreateForm } from "@/components/forms/account-forms";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import { requireCustomer } from "@/lib/auth";
import { getSettings, listTicketsByUser } from "@/lib/repo";
import { formatDateTime, timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Support",
  description: "Open a support ticket and follow up on your conversations with the MineCore team.",
};

const PRIORITY_TONE: Record<string, "neutral" | "info" | "warning" | "error"> = {
  low: "neutral",
  medium: "info",
  high: "warning",
  urgent: "error",
};

export default async function SupportPage() {
  const user = await requireCustomer();
  const settings = getSettings();
  const tickets = listTicketsByUser(user.id);
  const open = tickets.filter((t) => t.status === "open" || t.status === "pending");
  const closed = tickets.filter((t) => t.status === "resolved" || t.status === "closed");

  return (
    <div>
      <PageHeader
        eyebrow="Help centre"
        title="Support tickets"
        description="Open a ticket for deposit reviews, withdrawal verification, contract questions or account security. Our team can see your account context so you do not need to repeat details."
      />

      <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr] xl:items-start">
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card-surface flex items-center gap-3.5 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef3f8] text-royal">
                <Ticket className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-strong">All tickets</p>
                <p className="font-display text-[22px] font-extrabold leading-tight text-ink num">{tickets.length}</p>
              </div>
            </div>
            <div className="card-surface flex items-center gap-3.5 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fbf3e4] text-[#8a5d12]">
                <Clock className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-strong">In progress</p>
                <p className="font-display text-[22px] font-extrabold leading-tight text-ink num">{open.length}</p>
              </div>
            </div>
            <div className="card-surface flex items-center gap-3.5 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9f7f0] text-[#0f7a50]">
                <CheckCircle2 className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Resolved</p>
                <p className="font-display text-[22px] font-extrabold leading-tight text-ink num">{closed.length}</p>
              </div>
            </div>
          </div>

          <Card>
            <CardHeader
              title="Your tickets"
              description="Newest activity first. Open a ticket to view the conversation and reply."
              icon={MessageSquare}
              action={<Badge tone="neutral">{tickets.length} total</Badge>}
            />
            {tickets.length === 0 ? (
              <EmptyState
                icon={LifeBuoy}
                title="No tickets yet"
                description="When you need a hand, open a ticket using the form. We reply to most requests within one business day."
              />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {tickets.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/dashboard/support/${t.id}`}
                      className="group flex items-start gap-3.5 px-5 py-4 transition-colors hover:bg-[#fafbfd]"
                    >
                      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef3f8] text-[11px] font-bold text-royal">
                        {t.messages.length}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-muted-strong">{t.ref}</span>
                          <span className="text-[11px] text-muted-strong">· {t.category}</span>
                        </div>
                        <p className="mt-0.5 truncate text-[14px] font-bold text-ink group-hover:text-royal">{t.subject}</p>
                        <p className="mt-0.5 line-clamp-1 text-[12.5px] text-muted-strong">
                          {t.messages[t.messages.length - 1]?.body}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <StatusBadge status={t.status} />
                          <Badge tone={PRIORITY_TONE[t.priority] ?? "neutral"}>{t.priority} priority</Badge>
                          <span className="text-[11px] text-muted-strong">Updated {timeAgo(t.updatedAt)}</span>
                        </div>
                      </div>
                      <ArrowRight className="mt-2 h-4 w-4 shrink-0 text-muted-strong transition-transform group-hover:translate-x-0.5 group-hover:text-royal" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Open a new ticket"
              description="Share as much detail as you can — reference numbers, dates and what you expected to happen."
              icon={Plus}
            />
            <div className="border-t border-line px-5 pb-6 pt-5 sm:px-6">
              <TicketCreateForm />
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-[15.5px] font-bold text-ink">
              <Headset className="h-4 w-4 text-royal" /> Before you write
            </h2>
            <ul className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-muted-strong">
              <li>• Deposit questions: include the deposit reference (e.g. DEP-…).</li>
              <li>• Withdrawals: include the withdrawal reference and payout network.</li>
              <li>• Contract issues: include the contract code (e.g. MC-CT-…).</li>
              <li>• Security concerns: mark the ticket <strong className="font-semibold text-ink">Urgent</strong> and use the Account &amp; security category.</li>
            </ul>
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 text-[12px] leading-relaxed text-muted-strong">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-royal" />
              <span>
                Our team may view your account details (wallet, contracts, deposits) to resolve your request. We will
                never ask for your password or 2FA code. You can also email{" "}
                <a href={`mailto:${settings.supportEmail}`} className="font-semibold text-royal underline underline-offset-2">
                  {settings.supportEmail}
                </a>
                .
              </span>
            </div>
          </Card>
        </div>
      </div>

      <p className="mt-5 text-[12px] leading-relaxed text-muted-strong">
        Ticket history is retained for compliance and support quality. Last synced {formatDateTime(new Date())}.
      </p>
    </div>
  );
}
