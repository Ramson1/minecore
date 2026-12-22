import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Bot,
  CalendarClock,
  Clock,
  Headset,
  LifeBuoy,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { TicketReplyForm } from "@/components/forms/account-forms";
import {
  Badge,
  Card,
  CardHeader,
  StatusBadge,
} from "@/components/ui";
import { requireCustomer } from "@/lib/auth";
import { getSettings, getTicketForUser } from "@/lib/repo";
import { cn, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Ticket detail",
  description: "View your MineCore support conversation and reply.",
};

const PRIORITY_TONE: Record<string, "neutral" | "info" | "warning" | "error"> = {
  low: "neutral",
  medium: "info",
  high: "warning",
  urgent: "error",
};

export default async function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireCustomer();
  const ticket = getTicketForUser(id, user.id);
  if (!ticket) notFound();

  const settings = getSettings();
  const closed = ticket.status === "closed";
  const lastMessage = ticket.messages[ticket.messages.length - 1];

  return (
    <div>
      <Link
        href="/dashboard/support"
        className="mb-4 inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-muted-strong transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All tickets
      </Link>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[12px] font-semibold text-[#8b683e]">{ticket.ref}</span>
            <StatusBadge status={ticket.status} />
            <Badge tone={PRIORITY_TONE[ticket.priority] ?? "neutral"}>{ticket.priority} priority</Badge>
            <Badge tone="neutral">{ticket.category}</Badge>
          </div>
          <h1 className="mt-2 font-display text-[24px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[28px]">
            {ticket.subject}
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-strong">
            Opened {formatDateTime(ticket.createdAt)} · {ticket.messages.length} message
            {ticket.messages.length === 1 ? "" : "s"} · last update {formatDateTime(ticket.updatedAt)}
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <Card>
          <CardHeader
            title="Conversation"
            description="Replies from our support team and compliance reviewers appear here."
            icon={Headset}
          />
          <ol className="space-y-4 border-t border-line px-5 py-5 sm:px-6">
            {ticket.messages.map((m) => {
              const isCustomer = m.authorType === "customer";
              const isSystem = m.authorType === "system";
              return (
                <li key={m.id} className={cn("flex gap-3", isCustomer ? "flex-row" : "flex-row")}>
                  <span
                    className={cn(
                      "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                      isCustomer
                        ? "bg-[#102a46] text-champagne"
                        : isSystem
                          ? "bg-[#f4f7fa] text-muted-strong"
                          : "bg-[#eef3f8] text-royal",
                    )}
                  >
                    {isCustomer ? <UserRound className="h-4 w-4" /> : isSystem ? <Bot className="h-4 w-4" /> : <Headset className="h-4 w-4" />}
                  </span>
                  <div
                    className={cn(
                      "min-w-0 max-w-[92%] rounded-2xl px-4 py-3",
                      isCustomer
                        ? "rounded-tl-md border border-line bg-[#fafbfd]"
                        : isSystem
                          ? "rounded-tl-md border border-dashed border-line bg-white"
                          : "rounded-tl-md border border-[#cfe0f0] bg-[#f2f8fd]",
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[12.5px] font-bold text-ink">{m.authorName}</span>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-strong">
                        {isCustomer ? "You" : isSystem ? "Automated" : "MineCore support"}
                      </span>
                      <span className="text-[11px] text-muted-strong num">{formatDateTime(m.createdAt)}</span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-[13.5px] leading-relaxed text-ink/90">{m.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="border-t border-line px-5 py-5 sm:px-6">
            {closed ? (
              <div className="rounded-xl border border-line bg-[#fafbfd] px-4 py-3.5 text-[13px] leading-relaxed text-muted-strong">
                This ticket is closed. If you still need help,{" "}
                <Link href="/dashboard/support" className="font-semibold text-royal underline underline-offset-2">
                  open a new ticket
                </Link>{" "}
                and reference {ticket.ref}.
              </div>
            ) : (
              <TicketReplyForm ticketId={ticket.id} />
            )}
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Ticket details" icon={LifeBuoy} />
            <dl className="border-t border-line">
              {[
                ["Reference", ticket.ref],
                ["Status", null],
                ["Priority", ticket.priority],
                ["Category", ticket.category],
                ["Opened", formatDateTime(ticket.createdAt)],
                ["Last update", formatDateTime(ticket.updatedAt)],
              ].map(([k, v]) => (
                <div key={k as string} className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 last:border-0">
                  <dt className="text-[12px] text-muted-strong">{k}</dt>
                  <dd className="text-[12.5px] font-semibold text-ink">
                    {v === null ? <StatusBadge status={ticket.status} /> : k === "Reference" ? <span className="font-mono">{v}</span> : v}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-[15px] font-bold text-ink">
              <Clock className="h-4 w-4 text-royal" /> What happens next
            </h2>
            <ul className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-muted-strong">
              <li>• A support specialist reviews your ticket and replies in this thread.</li>
              <li>• Replies usually arrive within one business day; urgent security tickets are prioritised.</li>
              <li>• Replying to an open ticket moves it back into the review queue.</li>
              <li>• Complex financial reviews may be handed to our compliance team for verification.</li>
            </ul>
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 text-[12px] leading-relaxed text-muted-strong">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-royal" />
              <span>
                Never share passwords, 2FA codes or recovery phrases in a ticket. MineCore staff will never ask for them.
                Urgent? Email{" "}
                <a href={`mailto:${settings.supportEmail}`} className="font-semibold text-royal underline underline-offset-2">
                  {settings.supportEmail}
                </a>
                .
              </span>
            </div>
          </Card>

          <Card className="p-4">
            <p className="flex items-center gap-2 text-[12px] text-muted-strong">
              <CalendarClock className="h-3.5 w-3.5" />
              Last message {lastMessage ? formatDateTime(lastMessage.createdAt) : "—"}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
