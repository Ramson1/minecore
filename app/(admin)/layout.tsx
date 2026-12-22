import { Suspense, type ReactNode } from "react";

import { AppShell, AppShellSkeleton, type ShellUser } from "@/components/app-shell";
import { isDemoMode, permissionsFor, requireAdmin } from "@/lib/auth";
import { roleLabel } from "@/lib/constants";
import { getAdminBook, listNotificationsForAdmin } from "@/lib/repo";

async function AdminGate({ children }: { children: ReactNode }) {
  const user = await requireAdmin();
  const permissions = permissionsFor(user.role);
  const book = getAdminBook(user);

  const unread = listNotificationsForAdmin(user).filter((n) => !n.read).length;
  const pendingDeposits = book.deposits.filter((d) => d.status === "pending" || d.status === "processing").length;
  const pendingWithdrawals = book.withdrawals.filter(
    (w) => w.status === "pending" || w.status === "verification_required" || w.status === "processing",
  ).length;
  const openTickets = book.tickets.filter((t) => t.status === "open" || t.status === "pending").length;

  const shellUser: ShellUser = {
    id: user.id,
    name: user.fullName,
    email: user.email,
    role: user.role,
    roleDisplay: roleLabel(user.role),
    scopeLabel:
      user.role === "super_admin"
        ? "Root console · all customer books"
        : `${roleLabel(user.role)} · Book ${user.referralCode ?? "—"}`,
    tone: user.avatarTone,
  };

  return (
    <AppShell
      variant="admin"
      user={shellUser}
      permissions={permissions}
      demo={isDemoMode()}
      badges={{
        "/admin/notifications": unread,
        "/admin/support": openTickets,
        "/admin/deposits": pendingDeposits,
        "/admin/withdrawals": pendingWithdrawals,
      }}
    >
      {children}
    </AppShell>
  );
}

export const instant = false;

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppShellSkeleton variant="admin" />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
