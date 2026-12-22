import type { Metadata } from "next";
import Link from "next/link";
import {
  Bell,
  BellRing,
  CheckCheck,
  Coins,
  Megaphone,
  Package,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { NotificationComposer } from "@/components/forms/admin-forms";
import { SubmitButton } from "@/components/controls";
import {
  Alert,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  StatCard,
  TabLinks,
  ButtonLink,
} from "@/components/ui";
import { markNotificationsReadAction, markSingleNotificationReadAction } from "@/lib/actions/customer";
import { requireAdmin } from "@/lib/auth";
import { NOTIFICATION_TYPES, statusLabel, statusTone } from "@/lib/constants";
import { getAdminBook, listNotificationsForAdmin } from "@/lib/repo";
import type { AppNotification, NotificationType } from "@/lib/types";
import { cn, formatDateTime, timeAgo, titleCase } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Your administrator inbox and customer announcement composer.",
};

const TYPE_ICON: Record<NotificationType, typeof Bell> = {
  deposit: Coins,
  withdrawal: Wallet,
  mining: TrendingUp,
  contract: Package,
  security: ShieldAlert,
  announcement: Megaphone,
  system: Sparkles,
};

export const instant = false;

export default async function AdminNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const admin = await requireAdmin("notifications.send");
  const sp = await searchParams;
  const view = sp.view === "unread" || sp.view === "read" ? sp.view : "all";

  const notifications = listNotificationsForAdmin(admin);
  const unread = notifications.filter((n) => !n.read);
  const read = notifications.filter((n) => n.read);

  const shown: AppNotification[] = view === "unread" ? unread : view === "read" ? read : notifications;

  const isSuperAdmin = admin.role === "super_admin";
  const book = getAdminBook(admin);
  const customers = book.customers
    .filter((c) => c.role === "customer" && c.status !== "suspended")
    .map((c) => ({ id: c.id, name: c.fullName }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance"
        title="Notifications"
        description="System and platform alerts addressed to you, plus the composer for sending in-app notices to your customers."
        actions={
          unread.length > 0 ? (
            <form action={markNotificationsReadAction}>
              <SubmitButton variant="outline" size="sm" pendingText="Marking…">
                <CheckCheck className="h-4 w-4" /> Mark all read
              </SubmitButton>
            </form>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Inbox total" value={notifications.length} icon={Bell} tone="default" hint="Alerts addressed to you or all admins" />
        <StatCard label="Unread" value={unread.length} icon={BellRing} tone={unread.length > 0 ? "gold" : "default"} hint="Awaiting your review" />
        <StatCard label="Read" value={read.length} icon={CheckCheck} tone="success" hint="Already reviewed" />
      </div>

      <Alert tone="info" icon={Megaphone} title="Two different inboxes">
        This page shows <strong>your administrator alerts</strong> (deposit confirmations, security notices, platform
        events). Messages you compose below are delivered to <strong>customer inboxes</strong> and never appear here.
      </Alert>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-4">
          <TabLinks
            tabs={[
              { label: "All", href: "/admin/notifications", active: view === "all", count: notifications.length },
              { label: "Unread", href: "/admin/notifications?view=unread", active: view === "unread", count: unread.length },
              { label: "Read", href: "/admin/notifications?view=read", active: view === "read", count: read.length },
            ]}
          />

          <Card>
            <CardHeader
              icon={Bell}
              title={view === "unread" ? "Unread notifications" : view === "read" ? "Read notifications" : "All notifications"}
              description="Newest first."
            />
            {shown.length === 0 ? (
              <EmptyState
                icon={Bell}
                title={view === "unread" ? "Inbox zero" : "Nothing here yet"}
                description={
                  view === "unread"
                    ? "You have reviewed every administrator notification."
                    : "Administrator alerts will appear here as events occur."
                }
                action={
                  view !== "all" ? (
                    <ButtonLink href="/admin/notifications" variant="outline" size="sm">
                      View all notifications
                    </ButtonLink>
                  ) : undefined
                }
              />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {shown.map((n) => {
                  const Icon = TYPE_ICON[n.type] ?? Bell;
                  const broadcast = n.userId === "all";
                  return (
                    <li key={n.id} className={cn("px-5 py-4 sm:px-6", !n.read && "bg-[#fbf8f2]")}>
                      <div className="flex items-start gap-3.5">
                        <span
                          className={cn(
                            "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                            n.read ? "bg-[#eef3f8] text-muted-strong" : "bg-[#f7efe0] text-[#8b683e]",
                          )}
                        >
                          <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <p className={cn("text-[14px] leading-snug", n.read ? "font-medium text-ink" : "font-bold text-ink")}>
                              {n.title}
                            </p>
                            {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold" aria-label="Unread" />}
                          </div>
                          <p className="mt-1 text-[13px] leading-relaxed text-muted-strong">{n.body}</p>
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            <Badge tone={statusTone(n.type)}>{titleCase(n.type)}</Badge>
                            <Badge tone={broadcast ? "violet" : "neutral"}>
                              {broadcast ? "All admins" : "Direct to you"}
                            </Badge>
                            {n.read ? (
                              <Badge tone="neutral">Read</Badge>
                            ) : (
                              <Badge tone="warning" dot>
                                Unread
                              </Badge>
                            )}
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11.5px] text-muted-strong">
                            <span title={formatDateTime(n.createdAt)}>{timeAgo(n.createdAt)}</span>
                            {n.href && (
                              <Link href={n.href} className="font-semibold text-royal hover:underline">
                                Open related page
                              </Link>
                            )}
                            {!n.read && (
                              <form action={markSingleNotificationReadAction} className="inline">
                                <input type="hidden" name="id" value={n.id} />
                                <button
                                  type="submit"
                                  className="font-semibold text-royal underline-offset-2 hover:underline"
                                >
                                  Mark read
                                </button>
                              </form>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader
              icon={BellRing}
              title="Send a customer notification"
              description={
                isSuperAdmin
                  ? "Deliver an in-app notice to customers in your book, or broadcast to every active customer on the platform."
                  : `Deliver an in-app notice to the ${customers.length} customer${customers.length === 1 ? "" : "s"} in your referral book.`
              }
            />
            <div className="px-5 pb-5 sm:px-6">
              <NotificationComposer customers={customers} isSuperAdmin={isSuperAdmin} />
            </div>
          </Card>

          <Card>
            <CardHeader icon={Megaphone} title="Sending rules" description="Keep announcements accurate and compliant." />
            <div className="space-y-2.5 px-5 pb-5 text-[13px] leading-relaxed text-muted-strong sm:px-6">
              <p>
                Notifications are shown in the customer&apos;s <Link href="/dashboard/notifications" className="font-medium text-royal hover:underline">notifications inbox</Link>{" "}
                and never by email in this demo build.
              </p>
              <p>
                Never promise guaranteed returns, fixed yields or capital protection. Describe maintenance windows,
                verification requests and product updates in plain factual language.
              </p>
              <p>
                Never ask customers for passwords, 2FA codes or seed phrases — MineCore staff do not need them. Point
                customers to <span className="font-medium text-ink">{`support@minecore.io`}</span> for help.
              </p>
              <ul className="list-disc space-y-1 pl-4">
                <li>Notification types available: {NOTIFICATION_TYPES.map(statusLabel).join(", ")}.</li>
                <li>Only active customers in your scope receive the message.</li>
                <li>Every send is logged to the audit trail with your admin identity.</li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
