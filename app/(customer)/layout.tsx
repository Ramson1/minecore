import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";

import { AppShell, AppShellSkeleton, type ShellUser } from "@/components/app-shell";
import { isDemoMode, requireCustomer } from "@/lib/auth";
import { getProfile, listContractsByUser, listNotificationsForUser, listTicketsByUser } from "@/lib/repo";

async function CustomerGate({ children }: { children: ReactNode }) {
  const user = await requireCustomer();
  if (user.status === "pending") redirect("/verify-email");
  const admin = user.adminId ? getProfile(user.adminId) : null;
  const unread = listNotificationsForUser(user.id).filter((n) => !n.read).length;
  const openTickets = listTicketsByUser(user.id).filter((t) => t.status === "open" || t.status === "pending").length;
  const activeContracts = listContractsByUser(user.id).filter((c) => c.status === "active").length;

  const shellUser: ShellUser = {
    id: user.id,
    name: user.fullName,
    email: user.email,
    role: user.role,
    roleDisplay: "Customer",
    scopeLabel: admin ? `Registered under ${admin.fullName} · ${admin.referralCode ?? ""}`.trim() : "MineCore customer workspace",
    tone: user.avatarTone,
  };

  return (
    <AppShell
      variant="customer"
      user={shellUser}
      demo={isDemoMode()}
      badges={{
        "/dashboard/notifications": unread,
        "/dashboard/support": openTickets,
        "/dashboard/contracts": activeContracts,
      }}
    >
      {children}
    </AppShell>
  );
}

export const instant = false;

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppShellSkeleton variant="customer" />}>
      <CustomerGate>{children}</CustomerGate>
    </Suspense>
  );
}
