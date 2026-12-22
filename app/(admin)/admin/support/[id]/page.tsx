import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Bot,
  CalendarClock,
  Headset,
  LifeBuoy,
  Lock,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { AdminTicketReplyForm } from "@/components/forms/admin-forms";
import {
  Alert,
  Avatar,
  Badge,
  Card,
  CardHeader,
  Select,
  StatusBadge,
  ButtonLink,
} from "@/components/ui";
import { SubmitButton } from "@/components/controls";
import { updateTicketStatusAction } from "@/lib/actions/admin";
import { can, requireAdmin } from "@/lib/auth";
import { TICKET_STATUSES, statusLabel } from "@/lib/constants";
import { getAdminBook } from "@/lib/repo";
import type { TicketPriority } from "@/lib/types";
import { cn, formatDate, formatDateTime, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Ticket detail",
  description: "Review and reply to a customer support conversation.",
};

const PRIORITY_TONE: Record<string, "neutral" | "info" | "warning" | "error"> = {
  low: "neutral",
  medium: "info",
  high: "warning",
  urgent: "error",
};

export default async function AdminTicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const admin = await requireAdmin("support.view");

  const book = getAdminBook(admin);
  const ticket = book.tickets.find((t) => t.id === id);
  if (!ticket) notFound();

  const customer = book.customers.find((c) => c.id === ticket.userId);
  const canManage = can(admin, "support.manage");
  const closed = ticket.status === "closed";
  const lastMessage = ticket.messages[ticket.messages.length - 1];

  const customerContracts = customer ? book.contracts.filter((c) => c.userId === customer.id) : [];
  const activeContracts = customerContracts.filter((c) => c.status === "active").length;
  const openTickets = book.tickets.filter(
    (t) => t.userId === ticket.userId && (t.status === "open" || t.status === "pending"),
  ).length;
  const pendingDeposits = customer ? book.deposits.filter((d) => d.userId === customer.id && d.status === "pending").length : 0;
  const pendingWithdrawals = customer
    ? book.withdrawals.filter(
        (w) => w.userId === customer.id && (w.status === "pending" || w.status === "verification_required"),
      ).length
    : 0;

  return (
    <div>
      <Link
        href="/admin/support"
        className="mb-4 inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-muted-strong transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All tickets
      </Link>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[12px] font-semibold text-[#8b683e]">{ticket.ref}</span>
            <StatusBadge status={ticket.status} />
            <Badge tone={PRIORITY_TONE[ticket.priority as TicketPriority] ?? "neutral"}>{ticket.priority} priority</Badge>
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
        {customer && (
          <ButtonLink href={`/admin/customers/${customer.id}`} variant="outline" size="sm" className="shrink-0">
            <UserRound className="h-4 w-4" /> Customer profile <ArrowUpRight className="h-3.5 w-3.5" />
          </ButtonLink>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Conversation"
              description="Customer messages, automated receipts and team replies in chronological order."
              icon={Headset}
            />
            <ol className="space-y-4 border-t border-line px-5 py-5 sm:px-6">
              {ticket.messages.map((m) => {
                const isCustomer = m.authorType === "customer";
                const isSystem = m.authorType === "system";
                return (
                  <li key={m.id} className="flex gap-3">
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
                          {isCustomer ? "Customer" : isSystem ? "Automated" : "MineCore team"}
                        </span>
                        <span className="num text-[11px] text-muted-strong">{formatDateTime(m.createdAt)}</span>
                      </div>
                      <p className="mt-1.5 whitespace-pre-line text-[13.5px] leading-relaxed text-ink/90">{m.body}</p>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="border-t border-line px-5 py-5 sm:px-6">
              {canManage ? (
                <AdminTicketReplyForm ticket={ticket} />
              ) : (
                <Alert tone="neutral" icon={Lock} title="Read-only access">
                  Your role can view this conversation but not reply. Replying and changing ticket status requires
                  the <span className="font-semibold">support.manage</span> permission.
                </Alert>
              )}
            </div>
          </Card>

          {canManage && (
            <Card>
              <CardHeader
                icon={LifeBuoy}
                title="Quick status change"
                description="Update the ticket state without sending a reply."
              />
              <form action={updateTicketStatusAction} className="flex flex-col gap-3 px-5 pb-5 sm:flex-row sm:items-end sm:px-6">
                <input type="hidden" name="ticketId" value={ticket.id} />
                <div className="w-full sm:w-[220px]">
                  <label htmlFor="quick-status" className="field-label">
                    Ticket status
                  </label>
                  <Select id="quick-status" name="status" defaultValue={ticket.status}>
                    {TICKET_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {statusLabel(s)}
                      </option>
                    ))}
                  </Select>
                </div>
                <SubmitButton variant="outline" pendingText="Updating…">
                  Update status
                </SubmitButton>
              </form>
            </Card>
          )}
        </div>

        <div className="space-y-5">
          {customer && (
            <Card>
              <CardHeader title="Customer context" icon={UserRound} />
              <div className="border-t border-line px-5 py-4 sm:px-6">
                <div className="flex items-center gap-3">
                  <Avatar name={customer.fullName} tone={customer.avatarTone} size="md" />
                  <div className="min-w-0">
                    <p className="truncate font-display text-[15px] font-bold text-ink">{customer.fullName}</p>
                    <p className="truncate text-[12.5px] text-muted-strong">{customer.email}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <StatusBadge status={customer.status} />
                  <Badge tone="neutral">KYC: {statusLabel(customer.kycStatus)}</Badge>
                  {customer.country && <Badge tone="neutral">{customer.country}</Badge>}
                </div>
                <dl className="mt-4 space-y-2 border-t border-line pt-3 text-[12.5px]">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-strong">Customer since</dt>
                    <dd className="font-medium text-ink">{formatDate(customer.createdAt)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-strong">Active contracts</dt>
                    <dd className="num font-semibold text-ink">{activeContracts}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-strong">Open tickets</dt>
                    <dd className="num font-semibold text-ink">{openTickets}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-strong">Pending deposits</dt>
                    <dd className="num font-semibold text-ink">{pendingDeposits}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-strong">Pending withdrawals</dt>
                    <dd className="num font-semibold text-ink">{pendingWithdrawals}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-strong">Contract value</dt>
                    <dd className="num font-semibold text-ink">
                      {formatUsd(
                        customerContracts
                          .filter((c) => c.status !== "cancelled")
                          .reduce((s, c) => s + c.totalCost, 0),
                        { cents: false },
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
              <div className="border-t border-line px-5 py-3.5 sm:px-6">
                <Link
                  href={`/admin/customers/${customer.id}`}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-royal underline-offset-2 hover:underline"
                >
                  Open full customer profile <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Card>
          )}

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
                    {v === null ? (
                      <StatusBadge status={ticket.status} />
                    ) : k === "Reference" ? (
                      <span className="font-mono">{v}</span>
                    ) : (
                      v
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-[15px] font-bold text-ink">
              <ShieldCheck className="h-4 w-4 text-royal" /> Handling notes
            </h2>
            <ul className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-muted-strong">
              <li>• Never request passwords, 2FA codes, seed phrases or private keys in a ticket reply.</li>
              <li>• Verify identity through the customer profile before discussing account specifics.</li>
              <li>• Keep replies factual — no promised returns, guaranteed output or fixed yields.</li>
              <li>• Replies and status changes are attributed to your admin account in the audit trail.</li>
              <li>• Escalate suspected account takeover to compliance immediately.</li>
            </ul>
            {closed && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 text-[12px] leading-relaxed text-muted-strong">
                <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-royal" />
                <span>
                  This ticket is closed. Last message {lastMessage ? formatDateTime(lastMessage.createdAt) : "—"}.
                  Reopen it by setting the status back to open or pending.
                </span>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
