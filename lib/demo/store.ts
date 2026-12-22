import { hashPassword } from "../auth-crypto";
import type { DemoDb, Profile } from "../types";
import { buildSeedDb } from "./seed";

/**
 * Demo backend store.
 *
 * Runs when Supabase credentials are not configured (DEMO_MODE).
 * Kept on globalThis so mutations survive Next.js dev HMR and are shared
 * across server modules in the same Node process. Not for production use.
 *
 * This store also holds the demo copy of the self-hosted auth data
 * (hashed password credentials, email codes, sessions, terms acceptances).
 */

/** scrypt hash of DEMO_PASSWORD ("MineCore#2026"). Used only for seeded demo accounts. */
export const DEMO_PASSWORD_HASH =
  "scrypt$16384$8$1$b1c9e7f0a2d4c6e8f0a1b2c3d4e5f607$9b62d26ef26be50476f2c3c30d94c05ec4d5f5dec8a6458a1376fea9da28f2823dd66490905426dc03106c6f80c31d07412252f7dc5ad689143271c2d4b8d4e9";

export interface DemoAuthCode {
  id: string;
  userId: string;
  email: string;
  purpose: "signup" | "password_reset";
  codeHash: string;
  expiresAt: string;
  consumedAt: string | null;
  attempts: number;
  createdAt: string;
}

export interface DemoAuthSession {
  id: string;
  userId: string;
  tokenHash: string;
  remember: boolean;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface DemoTermsAcceptance {
  id: string;
  userId: string;
  slug: string;
  version: string;
  acceptedAt: string;
}

export interface DemoAuthState {
  credentials: Record<string, string>;
  codes: DemoAuthCode[];
  sessions: DemoAuthSession[];
  acceptances: DemoTermsAcceptance[];
  /** Login attempt counters / lockouts by lower-case email. */
  attempts: Record<string, { count: number; lockedUntil: string | null }>;
}

interface DemoGlobals {
  __minecore_demo_db__?: DemoDb;
  __minecore_demo_auth__?: DemoAuthState;
}

const g = globalThis as unknown as DemoGlobals;

/**
 * Complete active contracts whose end date has passed.
 * Releases the machine capacity and clears the leftover locked rental cost.
 */
function processContractExpiry(db: DemoDb) {
  const now = Date.now();
  for (const c of db.contracts) {
    if (c.status !== "active") continue;
    if (new Date(c.endDate).getTime() > now) continue;

    const leftover = c.lockedRemaining;
    c.status = "completed";
    c.lockedRemaining = 0;

    const machine = db.machines.find((m) => m.id === c.machineId);
    if (machine) {
      machine.availableCapacity = Math.min(
        machine.totalCapacity,
        Number((machine.availableCapacity + c.capacity).toFixed(4)),
      );
    }

    const wallet = db.wallets.find((w) => w.userId === c.userId);
    const usd = wallet?.assets.find((a) => a.coin === "USD");
    if (usd && leftover > 0) {
      usd.locked = Math.max(0, Number((usd.locked - leftover).toFixed(2)));
    }

    db.notifications.unshift({
      id: `ntf_exp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      userId: c.userId,
      audience: "customer",
      title: "Contract completed",
      body: `Contract ${c.code} (${c.machineName}) has reached the end of its term.`,
      type: "contract",
      read: false,
      createdAt: new Date().toISOString(),
      href: `/dashboard/contracts/${c.id}`,
    });
  }
}

export function getDb(): DemoDb {
  if (!g.__minecore_demo_db__) {
    g.__minecore_demo_db__ = buildSeedDb();
  }
  processContractExpiry(g.__minecore_demo_db__);
  return g.__minecore_demo_db__;
}

export function resetDb(): DemoDb {
  g.__minecore_demo_db__ = buildSeedDb();
  g.__minecore_demo_auth__ = undefined;
  return g.__minecore_demo_db__;
}

/* ------------------------------------------------------------------ */
/* Demo self-hosted auth storage                                       */
/* ------------------------------------------------------------------ */

export function getAuthState(): DemoAuthState {
  if (!g.__minecore_demo_auth__) {
    const db = getDb();
    const credentials: Record<string, string> = {};
    for (const p of db.profiles) credentials[p.email.toLowerCase()] = DEMO_PASSWORD_HASH;
    g.__minecore_demo_auth__ = { credentials, codes: [], sessions: [], acceptances: [], attempts: {} };
  }
  return g.__minecore_demo_auth__;
}

export function getCredentialHash(email: string): string | null {
  return getAuthState().credentials[email.trim().toLowerCase()] ?? null;
}

/** Stores a password hash for the email (callers pass an already-hashed value). */
export function setCredentialHash(email: string, passwordHash: string) {
  getAuthState().credentials[email.trim().toLowerCase()] = passwordHash;
}

/** Demo helper kept for callers that still pass the demo plain password. */
export function setCredential(email: string, password: string) {
  setCredentialHash(email, hashPassword(password));
}

export function getCredentials(): Record<string, string> {
  return getAuthState().credentials;
}

export function addTermsAcceptance(userId: string, slug: string, version: string) {
  const state = getAuthState();
  const exists = state.acceptances.some((a) => a.userId === userId && a.slug === slug && a.version === version);
  if (!exists) {
    state.acceptances.push({
      id: `acc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      slug,
      version,
      acceptedAt: new Date().toISOString(),
    });
  }
}

/** Smallest numeric part of customer ids like cus_026. */
export function nextCustomerNumber(profiles: Profile[]): number {
  return (
    profiles
      .filter((p) => p.role === "customer")
      .reduce((m, p) => Math.max(m, Number(p.id.replace(/\D/g, "")) || 0), 0) + 1
  );
}
