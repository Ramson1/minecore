import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Filter,
  Headset,
  Mail,
  MessageSquare,
  Search,
  ShieldCheck,
  Timer,
  X,
} from "lucide-react";

import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  Input,
  PageHeader,
  Select,
  StatCard,
  StatusBadge,
  TabLinks,
  Button,
  ButtonLink,
} from "@/components/ui";
import { isDemoMode, requireAdmin } from "@/lib/auth";
import { TICKET_PRIORITIES, TICKET_STATUSES, statusLabel } from "@/lib/constants";
import { getDb } from "@/lib/demo/store";
import { getAdminBook } from "@/lib/repo";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { ContactMessage, ContactTopic, TicketPriority } from "@/lib/types";
import { formatDateTime, timeAgo, titleCase } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Support tickets",
  description: "Customer support conversations scoped to your referral book.",
};

const PRIORITY_TONE: Record<TicketPriority, "neutral" | "info" | "warning" | "error"> = {
  low: "neutral",
  medium: "info",
  high: "warning",
  urgent: "error",
};

const CONTACT_TOPIC_LABELS: Record<ContactTopic, string> = {
  general: "General question",
  capacity: "Machines and capacity",
  payments: "Deposits and withdrawals",
  onboarding: "Referral onboarding",
  other: "Something else",
};

const CONTACT_STATUS_TONE: Record<ContactMessage["status"], "info" | "neutral" | "success"> = {
  new: "info",
  read: "neutral",
  replied: "success",
  archived: "neutral",
};

async function loadContactMessages(): Promise<ContactMessage[]> {
  if (isDemoMode()) {
    return getDb()
      .contactMessages.slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }
  const supabase = supabaseAdmin();
  const { data } = await supabase
    .from("minecore_contact_messages")
    .select("id, name, email, topic, message, status, created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  const labelToTopic = new Map<string, ContactTopic>(
    (Object.entries(CONTACT_TOPIC_LABELS) as Array<[ContactTopic, string]>).map(([key, label]) => [label, key]),
  );
  return ((data ?? []) as Array<Record<string, unknown>>).map((row) => {
    const rawStatus = String(row.status ?? "new");
    return {
      id: String(row.id),
      name: String(row.name ?? ""),
      email: String(row.email ?? ""),
      topic: (["general", "capacity", "payments", "onboarding", "other"].includes(String(row.topic ?? ""))
        ? String(row.topic)
        : labelToTopic.get(String(row.topic ?? "")) ?? "general") as ContactTopic,
      message: String(row.message ?? ""),
      status: (["new", "read", "replied", "archived"].includes(rawStatus)
        ? rawStatus
        : "new") as ContactMessage["status"],
      createdAt: String(row.created_at ?? ""),
    };
  });
}

export const instant = false;

export default async function AdminSupportPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; priority?: string; q?: string }>;
}) {
  const admin = await requireAdmin("support.view");
  const sp = await searchParams;
  const contactMessages = await loadContactMessages();

  const status = TICKET_STATUSES.includes(sp.status as (typeof TICKET_STATUSES)[number])
    ? (sp.status as string)
    : "";
  const priority = TICKET_PRIORITIES.includes(sp.priority as TicketPriority)
    ? (sp.priority as TicketPriority)
    : "";
  const q = (sp.q ?? "").trim();
  const query = q.toLowerCase();

  const book = getAdminBook(admin);
  const customerById = new Map(book.customers.map((c) => [c.id, c]));
  const all = [...book.tickets].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

  const filtered = all.filter((t) => {
    if (status && t.status !== status) return false;
    if (priority && t.priority !== priority) return false;
    if (query) {
      const customer = customerById.get(t.userId);
      const hay = `${t.ref} ${t.subject} ${t.category} ${customer?.fullName ?? ""} ${customer?.email ?? ""}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const counts = {
    open: all.filter((t) => t.status === "open").length,
    pending: all.filter((t) => t.status === "pending").length,
    resolved: all.filter((t) => t.status === "resolved").length,
    closed: all.filter((t) => t.status === "closed").length,
    urgent: all.filter((t) => t.priority === "urgent" && (t.status === "open" || t.status === "pending")).length,
  };
  const activeFilters = Boolean(status || priority || q);

  const tabHref = (nextStatus: string) => {
    const params = new URLSearchParams();
    if (nextStatus) params.set("status", nextStatus);
    if (priority) params.set("priority", priority);
    if (q) params.set("q", q);
    const qs = params.toString();
    return qs ? `/admin/support?${qs}` : "/admin/support";
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer care"
        title="Support tickets"
        description="Conversations from customers registered under your referral code. Super admins see every ticket on the platform."
        actions={
          counts.urgent > 0 ? (
            <Badge tone="error" dot>
              {counts.urgent} urgent awaiting reply
            </Badge>
          ) : (
            <Badge tone="success" dot>
              No urgent tickets waiting
            </Badge>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open" value={counts.open} icon={Headset} tone="warning" hint="Awaiting first response" />
        <StatCard label="Pending" value={counts.pending} icon={Timer} tone="gold" hint="Waiting on customer or team" />
        <StatCard label="Resolved" value={counts.resolved} icon={ShieldCheck} tone="success" hint="Answered and closed out" />
        <StatCard label="Closed" value={counts.closed} icon={Clock} tone="default" hint="Archived conversations" />
      </div>

      <Card>
        <CardHeader icon={Filter} title="Filter tickets" description="Search by reference, subject or customer." />
        <div className="space-y-3 px-5 pb-5 sm:px-6">
          <form method="get" className="grid gap-3 sm:grid-cols-[1.5fr_1fr_1fr_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-strong" />
              <Input name="q" defaultValue={q} placeholder="Ref, subject, customer…" className="pl-9" aria-label="Search tickets" />
            </div>
            <Select name="status" defaultValue={status} aria-label="Status">
              <option value="">All statuses</option>
              {TICKET_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s)}
                </option>
              ))}
            </Select>
            <Select name="priority" defaultValue={priority} aria-label="Priority">
              <option value="">All priorities</option>
              {TICKET_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {titleCase(p)} priority
                </option>
              ))}
            </Select>
            <Button type="submit" variant="primary" size="md">
              <Filter className="h-4 w-4" /> Apply
            </Button>
          </form>
          <TabLinks
            tabs={[
              { label: "All", href: tabHref(""), active: status === "", count: all.length },
              ...TICKET_STATUSES.map((s) => ({
                label: statusLabel(s),
                href: tabHref(s),
                active: status === s,
                count: all.filter((t) => t.status === s).length,
              })),
            ]}
          />
          {activeFilters && (
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-muted-strong">
              <span>Active filters:</span>
              {status && <Badge tone="info">Status: {statusLabel(status)}</Badge>}
              {priority && <Badge tone={PRIORITY_TONE[priority]}>{titleCase(priority)} priority</Badge>}
              {q && <Badge tone="neutral">Search: {q}</Badge>}
              <Link href="/admin/support" className="inline-flex items-center gap-1 font-semibold text-royal hover:underline">
                <X className="h-3.5 w-3.5" /> Clear all
              </Link>
            </div>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader
          icon={MessageSquare}
          title="Ticket queue"
          description={`${filtered.length} of ${all.length} ticket${all.length === 1 ? "" : "s"} in your scope · most recently updated first`}
        />

        {filtered.length === 0 ? (
          <EmptyState
            icon={Headset}
            title={activeFilters ? "No tickets match these filters" : "No support tickets yet"}
            description={
              activeFilters
                ? "Try clearing filters or searching a different term."
                : "Tickets opened by customers in your referral book will appear here."
            }
            action={
              activeFilters ? (
                <ButtonLink href="/admin/support" variant="outline" size="sm">
                  Clear filters
                </ButtonLink>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] text-left text-[13px]">
                <thead>
                  <tr className="border-y border-line bg-[#fafbfd] text-[11.5px] uppercase tracking-[0.08em] text-muted-strong">
                    <th className="px-5 py-2.5 font-semibold">Ticket</th>
                    <th className="px-4 py-2.5 font-semibold">Customer</th>
                    <th className="px-4 py-2.5 font-semibold">Priority</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold">Updated</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((t) => {
                    const customer = customerById.get(t.userId);
                    return (
                      <tr key={t.id} className="hover:bg-[#fafbfd]">
                        <td className="max-w-[360px] px-5 py-3">
                          <p className="font-mono text-[11.5px] font-semibold text-[#8b683e]">{t.ref}</p>
                          <Link
                            href={`/admin/support/${t.id}`}
                            className="mt-0.5 block truncate font-semibold text-ink hover:text-royal"
                          >
                            {t.subject}
                          </Link>
                          <p className="mt-0.5 text-[11.5px] text-muted-strong">
                            {t.category} · {t.messages.length} message{t.messages.length === 1 ? "" : "s"}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          {customer ? (
                            <>
                              <p className="font-medium text-ink">{customer.fullName}</p>
                              <p className="text-[11.5px] text-muted-strong">{customer.email}</p>
                            </>
                          ) : (
                            <span className="text-muted-strong">Unknown customer</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={PRIORITY_TONE[t.priority]}>{titleCase(t.priority)}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={t.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <p className="text-[12.5px] text-ink">{timeAgo(t.updatedAt)}</p>
                          <p className="text-[11.5px] text-muted-strong">{formatDateTime(t.updatedAt)}</p>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <ButtonLink
                            href={`/admin/support/${t.id}`}
                            variant="soft"
                            size="sm"
                            aria-label={`Open ticket ${t.ref}`}
                          >
                            View <ArrowRight className="h-3.5 w-3.5" />
                          </ButtonLink>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-line md:hidden">
              {filtered.map((t) => {
                const customer = customerById.get(t.userId);
                return (
                  <Link key={t.id} href={`/admin/support/${t.id}`} className="block px-4 py-4 hover:bg-[#fafbfd] sm:px-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[11.5px] font-semibold text-[#8b683e]">{t.ref}</p>
                        <p className="mt-0.5 font-semibold leading-snug text-ink">{t.subject}</p>
                      </div>
                      <StatusBadge status={t.status} className="shrink-0" />
                    </div>
                    <p className="mt-1.5 text-[12.5px] text-muted-strong">
                      {customer?.fullName ?? "Unknown customer"} · {t.category}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Badge tone={PRIORITY_TONE[t.priority]}>{titleCase(t.priority)}</Badge>
                      <Badge tone="neutral">
                        {t.messages.length} message{t.messages.length === 1 ? "" : "s"}
                      </Badge>
                      <span className="text-[11.5px] text-muted-strong">{timeAgo(t.updatedAt)}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </Card>

      <Card>
        <CardHeader
          icon={MessageSquare}
          title="Contact form messages"
          description={`${contactMessages.length} message${contactMessages.length === 1 ? "" : "s"} sent from the public contact page, newest first.`}
        />
        {contactMessages.length === 0 ? (
          <EmptyState
            icon={Mail}
            title="No contact messages yet"
            description="Messages sent through the public contact form will appear here."
            className="py-8"
          />
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {contactMessages.map((m) => (
              <li key={m.id} className="px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-ink">
                      {m.name} <span className="font-normal text-muted-strong">&lt;{m.email}&gt;</span>
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-muted-strong">
                      {CONTACT_TOPIC_LABELS[m.topic]} &middot; {timeAgo(m.createdAt)} &middot; {formatDateTime(m.createdAt)}
                    </p>
                  </div>
                  <Badge tone={CONTACT_STATUS_TONE[m.status]}>{titleCase(m.status)}</Badge>
                </div>
                <p className="mt-2 whitespace-pre-line break-words rounded-xl border border-line bg-[#fafbfd] px-3.5 py-3 text-[12.5px] leading-relaxed text-ink">
                  {m.message}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="rounded-2xl border border-line bg-[#fafbfd] px-5 py-4 text-[12.5px] leading-relaxed text-muted-strong">
        Support scope is limited to customers registered under your referral code, plus tickets you raised yourself.
        Replying to or changing ticket status requires the <span className="font-semibold text-ink">support.manage</span>{" "}
        permission. Contact form messages are visible to staff with <span className="font-semibold text-ink">support.view</span>.
      </div>
    </div>
  );
}
