import "server-only";

import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authUsesDemoStore, getAuthBackend } from "./auth-backend";
import { sha256Hex } from "./auth-crypto";
import { getDb } from "./demo/store";
import type { AdminRole, Profile, RoleDef } from "./types";

export const SESSION_COOKIE = "mc_session";
const SESSION_MAX_AGE_REMEMBER = 60 * 60 * 24 * 30; // 30 days (auto login)
const SESSION_MAX_AGE_DEFAULT = 60 * 60 * 12; // 12 hours

export function isDemoMode() {
  return authUsesDemoStore();
}

export { SESSION_MAX_AGE_REMEMBER, SESSION_MAX_AGE_DEFAULT };

function isAdminRole(role: string): role is AdminRole {
  return role !== "customer";
}

/** Reads the signed-in profile for the current request (cached per render). */
export const getSessionUser = cache(async (): Promise<Profile | null> => {
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    // The cookie holds an opaque random token; the backend stores only its SHA-256 hash.
    const user = await getAuthBackend().getSessionUser(sha256Hex(token));
    return user;
  } catch {
    return null;
  }
});

export async function requireUser(): Promise<Profile> {
  // Auth pages read the current time (contract progress, relative times).
  // Wait for the request so those reads run at request time, not prerender.
  await io();
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireCustomer(): Promise<Profile> {
  const user = await requireUser();
  if (user.role !== "customer") redirect("/admin");
  return user;
}

export async function requireAdmin(permission?: string): Promise<Profile> {
  const user = await requireUser();
  if (user.role === "customer") redirect("/dashboard");
  if (permission && !can(user, permission)) redirect("/admin?denied=1");
  return user;
}

/* ------------------------------------------------------------------ */
/* RBAC                                                                */
/* ------------------------------------------------------------------ */

export function getRoleDefs(): RoleDef[] {
  return getDb().roles;
}

export function permissionsFor(role: string): string[] {
  if (role === "customer") return [];
  if (role === "super_admin") {
    // The root administrator always holds every permission, even if the
    // matrix was edited; it cannot be locked out of the console.
    const superRole = getDb().roles.find((r) => r.id === "super_admin");
    if (superRole) return superRole.permissions;
  }
  const def = getDb().roles.find((r) => r.id === role);
  return def?.permissions ?? [];
}

export function can(user: Pick<Profile, "role"> | null | undefined, permission: string): boolean {
  if (!user || user.role === "customer") return false;
  return permissionsFor(user.role).includes(permission);
}

export function isSuperAdmin(user: Pick<Profile, "role"> | null | undefined) {
  return user?.role === "super_admin";
}

export function isAdminProfile(user: Profile | null | undefined): user is Profile {
  return Boolean(user && user.role !== "customer" && isAdminRole(user.role));
}

/**
 * Customer ids that the given admin is allowed to see.
 * Super admins see every customer; every other admin role only sees the
 * customers registered under their own referral book.
 */
export function visibleCustomerIds(admin: Profile): string[] {
  const db = getDb();
  const customers = db.profiles.filter((p) => p.role === "customer");
  if (admin.role === "super_admin") return customers.map((c) => c.id);
  return customers.filter((c) => c.adminId === admin.id).map((c) => c.id);
}

export function adminCanSeeCustomer(admin: Profile, customerId: string): boolean {
  if (admin.role === "super_admin") return true;
  const customer = getDb().profiles.find((p) => p.id === customerId);
  return Boolean(customer && customer.adminId === admin.id);
}
