import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BellRing,
  CheckCheck,
  Coins,
  Megaphone,
  Package,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";

import { SubmitButton } from "@/components/controls";
import {
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  buttonClasses,
} from "@/components/ui";
import { requireCustomer } from "@/lib/auth";
import { markNotificationsReadAction, markSingleNotificationReadAction } from "@/lib/actions/customer";
import { listNotificationsForUser } from "@/lib/repo";
import type { NotificationType } from "@/lib/types";
import { cn, formatDateTime, timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Account, contract, deposit, withdrawal and security updates from MineCore.",
};

const TYPE_META: Record<NotificationType, { label: string; icon: typeof Bell; tone: string }> = {
  deposit: { label: "Deposit", icon: Wallet, tone: "bg-[#e9f7f0] text-[#0f7a50]" },
  withdrawal: { label: "Withdrawal", icon: Coins, tone: "bg-[#fbf3e4] text-[#8a5d12]" },
  mining: { label: "Mining", icon: Sparkles, tone: "bg-[#eef3f8] text-royal" },
  contract: { label: "Contract", icon: Package, tone: "bg-[#eef3f8] text-royal" },
  security: { label: "Security", icon: ShieldCheck, tone: "bg-[#fdf0f0] text-[#9c2b2b]" },
  announcement: { label: "Announcement", icon: Megaphone, tone: "bg-[#f7efe0] text-[#8b683e]" },
  system: { label: "System", icon: Bell, tone: "bg-[#f4f7fa] text-muted-strong" },
};

export default async function NotificationsPage() {
  const user = await requireCustomer();
  const notifications = listNotificationsForUser(user.id);
  const unread = notifications.filter((n) => !n.read);
  const read = notifications.filter((n) => n.read);

  return (
    <div>
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Deposit confirmations, withdrawal updates, contract events and security notices for your account."
        actions={
          unread.length > 0 ? (
            <form action={markNotificationsReadAction}>
              <SubmitButton variant="outline" pendingText="Marking…">
                <CheckCheck className="h-4 w-4" /> Mark all as read
              </SubmitButton>
            </form>
          ) : (
            <ButtonLink href="/dashboard/profile" variant="ghost">
              Notification preferences <ArrowRight className="h-3.5 w-3.5" />
            </ButtonLink>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-surface flex items-center gap-3.5 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f7efe0] text-[#8b683e]">
            <BellRing className="h-[18px] w-[18px]" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Unread</p>
            <p className="font-display text-[22px] font-extrabold leading-tight text-ink num">{unread.length}</p>
          </div>
        </div>
        <div className="card-surface flex items-center gap-3.5 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef3f8] text-royal">
            <Bell className="h-[18px] w-[18px]" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Total</p>
            <p className="font-display text-[22px] font-extrabold leading-tight text-ink num">{notifications.length}</p>
          </div>
        </div>
        <div className="card-surface flex items-center gap-3.5 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9f7f0] text-[#0f7a50]">
            <CheckCheck className="h-[18px] w-[18px]" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-strong">Read</p>
            <p className="font-display text-[22px] font-extrabold leading-tight text-ink num">{read.length}</p>
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-5">
        {notifications.length === 0 && (
          <Card>
            <EmptyState
              icon={Bell}
              title="No notifications yet"
              description="When a deposit is confirmed, a contract activates or a withdrawal changes status, you'll see it here."
              action={
                <ButtonLink href="/dashboard" variant="primary" size="sm">
                  Back to overview
                </ButtonLink>
              }
            />
          </Card>
        )}

        {unread.length > 0 && (
          <Card>
            <CardHeader
              title="Unread"
              description="New updates that need your attention."
              icon={BellRing}
              action={<Badge tone="gold">{unread.length} new</Badge>}
            />
            <ul className="divide-y divide-line border-t border-line">
              {unread.map((n) => {
                const meta = TYPE_META[n.type] ?? TYPE_META.system;
                const Icon = meta.icon;
                return (
                  <li key={n.id} className="flex items-start gap-3.5 px-5 py-4">
                    <span className={cn("mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", meta.tone)}>
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#8b683e]">{meta.label}</span>
                        <span className="h-1 w-1 rounded-full bg-[#b58a4a]" aria-hidden="true" />
                        <span className="text-[11px] text-muted-strong" title={formatDateTime(n.createdAt)}>
                          {timeAgo(n.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[14px] font-bold text-ink">{n.title}</p>
                      <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted-strong">{n.body}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {n.href && (
                          <Link href={n.href} className={buttonClasses("primary", "sm")}>
                            Open <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                        <form action={markSingleNotificationReadAction}>
                          <input type="hidden" name="id" value={n.id} />
                          <SubmitButton variant="outline" size="sm" pendingText="Marking…">
                            <CheckCheck className="h-3.5 w-3.5" /> Mark as read
                          </SubmitButton>
                        </form>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}

        {read.length > 0 && (
          <Card>
            <CardHeader
              title="Earlier"
              description="Updates you have already read."
              icon={Bell}
              action={<Badge tone="neutral">{read.length}</Badge>}
            />
            <ul className="divide-y divide-line border-t border-line">
              {read.map((n) => {
                const meta = TYPE_META[n.type] ?? TYPE_META.system;
                const Icon = meta.icon;
                return (
                  <li key={n.id} className="flex items-start gap-3.5 px-5 py-3.5">
                    <span className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl opacity-80", meta.tone)}>
                      <Icon className="h-4 w-4" strokeWidth={1.9} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted-strong">{meta.label}</span>
                        <span className="text-[11px] text-muted-strong">{formatDateTime(n.createdAt)}</span>
                      </div>
                      <p className="mt-0.5 text-[13.5px] font-semibold text-ink/85">{n.title}</p>
                      <p className="mt-0.5 max-w-2xl text-[12.5px] leading-relaxed text-muted-strong">{n.body}</p>
                      {n.href && (
                        <Link
                          href={n.href}
                          className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-semibold text-royal hover:text-navy"
                        >
                          Open <ArrowRight className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </div>

      <p className="mt-5 text-[12px] leading-relaxed text-muted-strong">
        Choose which emails you receive in{" "}
        <Link href="/dashboard/profile" className="font-semibold text-royal underline underline-offset-2">
          Profile &amp; Settings → Notification preferences
        </Link>
        . Security alerts about your account are always shown in-app.
      </p>
    </div>
  );
}
