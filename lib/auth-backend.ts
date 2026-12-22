import "server-only";

import { DEMO_OTP, DEMO_PASSWORD } from "./constants";
import {
  addTermsAcceptance,
  getAuthState,
  getCredentialHash,
  getDb,
  nextCustomerNumber,
  setCredentialHash,
} from "./demo/store";
import { logActivity, pushNotification } from "./demo/log";
import { supabaseAdmin, supabaseServiceConfigured } from "./supabase/admin";
import type { Profile, Wallet } from "./types";

/**
 * Self-hosted auth backend (no Supabase Auth).
 *
 * Two implementations behind one interface:
 *   - demo backend: in-memory store used when DEMO_MODE=true or Supabase is
 *     not configured (same data as the demo app backend)
 *   - Supabase backend: calls the minecore_auth_* SQL functions in
 *     supabase/seed.db with the server-side service role key
 */

export type AuthPurpose = "signup" | "password_reset";

export interface AuthUserRecord {
  profile: Profile;
  passwordHash: string | null;
  failedLoginAttempts: number;
  lockedUntil: string | null;
}

export interface CreateCustomerInput {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  adminId: string;
  passwordHash: string;
  termsVersion: string;
  ip: string | null;
  userAgent: string | null;
}

export interface RequestContext {
  ip: string | null;
  userAgent: string | null;
}

export interface AuthBackend {
  findUserByEmail(email: string): Promise<AuthUserRecord | null>;
  findProfileById(id: string): Promise<Profile | null>;
  findAdminByReferralCode(code: string): Promise<Profile | null>;
  createCustomer(input: CreateCustomerInput): Promise<Profile>;
  issueCode(input: {
    userId: string;
    email: string;
    purpose: AuthPurpose;
    codeHash: string;
    ttlMinutes: number;
  }): Promise<void>;
  consumeCode(input: {
    email: string;
    purpose: AuthPurpose;
    codeHash: string;
  }): Promise<{ ok: boolean; userId: string | null; message: string }>;
  setPassword(userId: string, passwordHash: string): Promise<void>;
  recordLoginFailed(input: {
    userId: string;
    email: string;
    maxAttempts: number;
    lockMinutes: number;
    ctx: RequestContext;
  }): Promise<string | null>;
  recordLoginSuccess(input: { userId: string; email: string; ctx: RequestContext }): Promise<void>;
  createSession(input: {
    userId: string;
    tokenHash: string;
    remember: boolean;
    expiresAt: string;
    ctx: RequestContext;
  }): Promise<void>;
  getSessionUser(tokenHash: string): Promise<Profile | null>;
  revokeSession(tokenHash: string): Promise<void>;
  recordTerms(input: {
    userId: string;
    slug: string;
    version: string;
    ctx: RequestContext;
  }): Promise<void>;
}

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_MINUTES = 15;

const DEFAULT_PREFS = {
  emailDeposits: true,
  emailWithdrawals: true,
  emailMining: true,
  emailContract: true,
  productUpdates: false,
};

const WALLET_COINS = ["USD", "USDT", "USDC", "BTC", "ETH", "LTC", "KAS", "ETC", "BNB", "DOGE"] as const;

function defaultPrefs() {
  return { ...DEFAULT_PREFS };
}

/* ------------------------------------------------------------------ */
/* Demo backend                                                        */
/* ------------------------------------------------------------------ */

class DemoAuthBackend implements AuthBackend {
  async findUserByEmail(email: string): Promise<AuthUserRecord | null> {
    const db = getDb();
    const profile = db.profiles.find((p) => p.email.toLowerCase() === email.toLowerCase());
    if (!profile) return null;
    const attempt = getAuthState().attempts[email.toLowerCase()];
    return {
      profile,
      passwordHash: getCredentialHash(email) ?? null,
      failedLoginAttempts: attempt?.count ?? 0,
      lockedUntil: attempt?.lockedUntil ?? null,
    };
  }

  async findProfileById(id: string): Promise<Profile | null> {
    return getDb().profiles.find((p) => p.id === id) ?? null;
  }

  async findAdminByReferralCode(code: string): Promise<Profile | null> {
    const clean = code.trim().toUpperCase();
    return (
      getDb().profiles.find(
        (p) => p.role !== "customer" && p.referralCode?.toUpperCase() === clean && p.status === "active",
      ) ?? null
    );
  }

  async createCustomer(input: CreateCustomerInput): Promise<Profile> {
    const db = getDb();
    const admin = db.profiles.find((p) => p.id === input.adminId && p.role !== "customer" && p.status === "active");
    if (!admin) throw new Error("REFERRAL_INVALID");
    const nextNum = nextCustomerNumber(db.profiles);
    const id = `cus_${String(nextNum).padStart(3, "0")}`;
    const nowIso = new Date().toISOString();
    const profile: Profile = {
      id,
      role: "customer",
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      phone: input.phone,
      country: input.country,
      adminId: admin.id,
      referralCode: null,
      status: "pending",
      kycStatus: "unverified",
      createdAt: nowIso,
      lastLoginAt: nowIso,
      twoFactorEnabled: false,
      notificationPrefs: defaultPrefs(),
      avatarTone: nextNum % 7,
    };
    const wallet: Wallet = {
      userId: id,
      assets: WALLET_COINS.map((coin) => ({ coin, available: 0, locked: 0 })),
    };
    db.profiles.push(profile);
    db.wallets.push(wallet);
    setCredentialHash(profile.email, input.passwordHash);
    addTermsAcceptance(id, "terms", input.termsVersion);

    logActivity({
      userId: id,
      actorName: input.fullName,
      actorType: "customer",
      category: "account",
      action: "Account registration",
      description: `Customer registered under referral code ${admin.referralCode} (${admin.fullName}).`,
      relatedRef: admin.referralCode,
    });
    pushNotification({
      userId: id,
      audience: "customer",
      title: "Welcome to MineCore",
      body: "Verify your email address to activate your account and start exploring mining contracts.",
      type: "announcement",
      href: "/verify-email",
    });
    pushNotification({
      userId: admin.id,
      audience: "admin",
      title: "New customer registered under your referral link",
      body: `${input.fullName} signed up using referral code ${admin.referralCode}. They appear in your book after email verification.`,
      type: "system",
      href: "/admin/customers",
    });
    return profile;
  }

  async issueCode(input: {
    userId: string;
    email: string;
    purpose: AuthPurpose;
    codeHash: string;
    ttlMinutes: number;
  }): Promise<void> {
    const state = getAuthState();
    const nowIso = new Date().toISOString();
    for (const c of state.codes) {
      if (
        c.email.toLowerCase() === input.email.toLowerCase() &&
        c.purpose === input.purpose &&
        !c.consumedAt
      ) {
        c.consumedAt = nowIso;
      }
    }
    state.codes.push({
      id: `code_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      userId: input.userId,
      email: input.email.toLowerCase(),
      purpose: input.purpose,
      codeHash: input.codeHash,
      expiresAt: new Date(Date.now() + input.ttlMinutes * 60_000).toISOString(),
      consumedAt: null,
      attempts: 0,
      createdAt: nowIso,
    });
  }

  async consumeCode(input: {
    email: string;
    purpose: AuthPurpose;
    codeHash: string;
  }): Promise<{ ok: boolean; userId: string | null; message: string }> {
    const state = getAuthState();
    const code = [...state.codes]
      .reverse()
      .find(
        (c) =>
          c.email.toLowerCase() === input.email.toLowerCase() &&
          c.purpose === input.purpose &&
          !c.consumedAt,
      );
    if (!code) return { ok: false, userId: null, message: "INVALID_CODE" };
    if (new Date(code.expiresAt).getTime() < Date.now()) {
      code.consumedAt = new Date().toISOString();
      return { ok: false, userId: null, message: "CODE_EXPIRED" };
    }
    if (code.attempts >= 5) {
      code.consumedAt = new Date().toISOString();
      return { ok: false, userId: null, message: "TOO_MANY_ATTEMPTS" };
    }
    if (code.codeHash !== input.codeHash) {
      code.attempts += 1;
      return { ok: false, userId: code.userId, message: "INVALID_CODE" };
    }
    code.consumedAt = new Date().toISOString();

    if (input.purpose === "signup") {
      const db = getDb();
      const profile = db.profiles.find((p) => p.id === code.userId);
      if (profile && profile.status === "pending") {
        profile.status = "active";
        logActivity({
          userId: profile.id,
          actorName: profile.fullName,
          actorType: "customer",
          category: "account",
          action: "Account verified",
          description: "Email address verified with OTP. Account activated.",
          relatedRef: profile.adminId,
        });
        pushNotification({
          userId: profile.id,
          audience: "customer",
          title: "Account verified",
          body: "Your email is verified and your account is active. Explore the mining marketplace to start your first contract.",
          type: "system",
          href: "/dashboard/machines",
        });
        const admin = profile.adminId ? db.profiles.find((p) => p.id === profile.adminId) : null;
        if (admin) {
          pushNotification({
            userId: admin.id,
            audience: "admin",
            title: "Customer verified email",
            body: `${profile.fullName} is now active in your referral book.`,
            type: "system",
            href: `/admin/customers/${profile.id}`,
          });
        }
      }
    }
    return { ok: true, userId: code.userId, message: "OK" };
  }

  async setPassword(userId: string, passwordHash: string): Promise<void> {
    const db = getDb();
    const profile = db.profiles.find((p) => p.id === userId);
    if (!profile) return;
    setCredentialHash(profile.email, passwordHash);
    const state = getAuthState();
    const nowIso = new Date().toISOString();
    for (const s of state.sessions) {
      if (s.userId === userId && !s.revokedAt) s.revokedAt = nowIso;
    }
  }

  async recordLoginFailed(input: {
    userId: string;
    email: string;
    maxAttempts: number;
    lockMinutes: number;
    ctx: RequestContext;
  }): Promise<string | null> {
    void input.userId;
    void input.email;
    void input.maxAttempts;
    void input.lockMinutes;
    void input.ctx;
    const state = getAuthState();
    const key = input.email.toLowerCase();
    const entry = state.attempts[key] ?? { count: 0, lockedUntil: null };
    entry.count += 1;
    if (entry.count >= input.maxAttempts) {
      entry.count = 0;
      entry.lockedUntil = new Date(Date.now() + input.lockMinutes * 60_000).toISOString();
    }
    state.attempts[key] = entry;
    return entry.lockedUntil;
  }

  async recordLoginSuccess(input: { userId: string; email: string; ctx: RequestContext }): Promise<void> {
    const state = getAuthState();
    delete state.attempts[input.email.toLowerCase()];
    const profile = getDb().profiles.find((p) => p.id === input.userId);
    if (profile) profile.lastLoginAt = new Date().toISOString();
    void input.ctx;
  }

  async createSession(input: {
    userId: string;
    tokenHash: string;
    remember: boolean;
    expiresAt: string;
    ctx: RequestContext;
  }): Promise<void> {
    const state = getAuthState();
    state.sessions.push({
      id: `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      userId: input.userId,
      tokenHash: input.tokenHash,
      remember: input.remember,
      expiresAt: input.expiresAt,
      revokedAt: null,
      createdAt: new Date().toISOString(),
    });
  }

  async getSessionUser(tokenHash: string): Promise<Profile | null> {
    const state = getAuthState();
    const now = Date.now();
    const session = state.sessions.find(
      (s) => s.tokenHash === tokenHash && !s.revokedAt && new Date(s.expiresAt).getTime() > now,
    );
    if (!session) return null;
    const profile = getDb().profiles.find((p) => p.id === session.userId);
    if (!profile) return null;
    if (profile.status === "suspended") return null;
    if (profile.role !== "customer" && profile.status !== "active") return null;
    return profile;
  }

  async revokeSession(tokenHash: string): Promise<void> {
    const state = getAuthState();
    for (const s of state.sessions) {
      if (s.tokenHash === tokenHash && !s.revokedAt) s.revokedAt = new Date().toISOString();
    }
  }

  async recordTerms(input: {
    userId: string;
    slug: string;
    version: string;
    ctx: RequestContext;
  }): Promise<void> {
    addTermsAcceptance(input.userId, input.slug, input.version);
  }
}

/* ------------------------------------------------------------------ */
/* Supabase backend (self-hosted auth tables/functions in seed.db)     */
/* ------------------------------------------------------------------ */

type ProfileRow = {
  id: string;
  role: Profile["role"];
  full_name: string;
  email: string;
  phone: string | null;
  country: string | null;
  admin_id: string | null;
  referral_code: string | null;
  status: Profile["status"];
  kyc_status: Profile["kycStatus"];
  created_at: string;
  last_login_at: string | null;
  two_factor_enabled: boolean | null;
  notification_prefs: Profile["notificationPrefs"] | null;
  avatar_tone: number | null;
  admin_note: string | null;
  password_hash?: string | null;
  failed_login_attempts?: number | null;
  locked_until?: string | null;
};

function rowToProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    role: row.role,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone ?? "",
    country: row.country ?? "",
    adminId: row.admin_id ?? null,
    referralCode: row.referral_code ?? null,
    status: row.status,
    kycStatus: row.kyc_status,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at ?? row.created_at,
    twoFactorEnabled: Boolean(row.two_factor_enabled),
    notificationPrefs: row.notification_prefs ?? defaultPrefs(),
    avatarTone: row.avatar_tone ?? 0,
    adminNote: row.admin_note ?? undefined,
  };
}

function firstRow<T>(data: T | T[] | null): T | null {
  if (!data) return null;
  return Array.isArray(data) ? (data[0] ?? null) : data;
}

class SupabaseAuthBackend implements AuthBackend {
  async findUserByEmail(email: string): Promise<AuthUserRecord | null> {
    const { data, error } = await supabaseAdmin().rpc("minecore_auth_get_user", { p_email: email });
    if (error) throw new Error(error.message);
    const row = firstRow(data as ProfileRow[] | null);
    if (!row) return null;
    return {
      profile: rowToProfile(row),
      passwordHash: row.password_hash ?? null,
      failedLoginAttempts: row.failed_login_attempts ?? 0,
      lockedUntil: row.locked_until ?? null,
    };
  }

  async findProfileById(id: string): Promise<Profile | null> {
    const { data, error } = await supabaseAdmin()
      .from("minecore_profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? rowToProfile(data as ProfileRow) : null;
  }

  async findAdminByReferralCode(code: string): Promise<Profile | null> {
    const { data, error } = await supabaseAdmin().rpc("minecore_auth_get_user_by_referral", { p_code: code });
    if (error) throw new Error(error.message);
    const row = firstRow(data as ProfileRow[] | null);
    return row ? rowToProfile(row) : null;
  }

  async createCustomer(input: CreateCustomerInput): Promise<Profile> {
    const { data, error } = await supabaseAdmin().rpc("minecore_auth_register_customer", {
      p_full_name: input.fullName,
      p_email: input.email,
      p_phone: input.phone,
      p_country: input.country,
      p_admin_id: input.adminId,
      p_password_hash: input.passwordHash,
      p_terms_version: input.termsVersion,
      p_ip: input.ip,
      p_user_agent: input.userAgent,
    });
    if (error) throw new Error(error.message);
    const row = firstRow(data as ProfileRow[] | null);
    if (!row) throw new Error("SIGNUP_FAILED");
    return rowToProfile(row);
  }

  async issueCode(input: {
    userId: string;
    email: string;
    purpose: AuthPurpose;
    codeHash: string;
    ttlMinutes: number;
  }): Promise<void> {
    const { error } = await supabaseAdmin().rpc("minecore_auth_issue_code", {
      p_user_id: input.userId,
      p_email: input.email,
      p_purpose: input.purpose,
      p_code_hash: input.codeHash,
      p_ttl_minutes: input.ttlMinutes,
    });
    if (error) throw new Error(error.message);
  }

  async consumeCode(input: {
    email: string;
    purpose: AuthPurpose;
    codeHash: string;
  }): Promise<{ ok: boolean; userId: string | null; message: string }> {
    const { data, error } = await supabaseAdmin().rpc("minecore_auth_consume_code", {
      p_email: input.email,
      p_purpose: input.purpose,
      p_code_hash: input.codeHash,
    });
    if (error) throw new Error(error.message);
    const row = firstRow(data as Array<{ ok: boolean; user_id: string | null; message: string }> | null);
    return { ok: Boolean(row?.ok), userId: row?.user_id ?? null, message: row?.message ?? "INVALID_CODE" };
  }

  async setPassword(userId: string, passwordHash: string): Promise<void> {
    const { error } = await supabaseAdmin().rpc("minecore_auth_set_password", {
      p_user_id: userId,
      p_password_hash: passwordHash,
    });
    if (error) throw new Error(error.message);
  }

  async recordLoginFailed(input: {
    userId: string;
    email: string;
    maxAttempts: number;
    lockMinutes: number;
    ctx: RequestContext;
  }): Promise<string | null> {
    const { data, error } = await supabaseAdmin().rpc("minecore_auth_login_failed", {
      p_user_id: input.userId,
      p_email: input.email,
      p_max_attempts: input.maxAttempts,
      p_lock_minutes: input.lockMinutes,
      p_ip: input.ctx.ip,
      p_user_agent: input.ctx.userAgent,
    });
    if (error) throw new Error(error.message);
    return (firstRow(data as Array<string | null> | string | null) as string | null) ?? null;
  }

  async recordLoginSuccess(input: { userId: string; email: string; ctx: RequestContext }): Promise<void> {
    const { error } = await supabaseAdmin().rpc("minecore_auth_login_success", {
      p_user_id: input.userId,
      p_email: input.email,
      p_ip: input.ctx.ip,
      p_user_agent: input.ctx.userAgent,
    });
    if (error) throw new Error(error.message);
  }

  async createSession(input: {
    userId: string;
    tokenHash: string;
    remember: boolean;
    expiresAt: string;
    ctx: RequestContext;
  }): Promise<void> {
    const { error } = await supabaseAdmin().rpc("minecore_auth_create_session", {
      p_user_id: input.userId,
      p_token_hash: input.tokenHash,
      p_remember: input.remember,
      p_expires_at: input.expiresAt,
      p_ip: input.ctx.ip,
      p_user_agent: input.ctx.userAgent,
    });
    if (error) throw new Error(error.message);
  }

  async getSessionUser(tokenHash: string): Promise<Profile | null> {
    const { data, error } = await supabaseAdmin().rpc("minecore_auth_get_session", {
      p_token_hash: tokenHash,
    });
    if (error) throw new Error(error.message);
    const row = firstRow(data as ProfileRow[] | null);
    return row ? rowToProfile(row) : null;
  }

  async revokeSession(tokenHash: string): Promise<void> {
    const { error } = await supabaseAdmin().rpc("minecore_auth_revoke_session", {
      p_token_hash: tokenHash,
    });
    if (error) throw new Error(error.message);
  }

  async recordTerms(input: {
    userId: string;
    slug: string;
    version: string;
    ctx: RequestContext;
  }): Promise<void> {
    const { error } = await supabaseAdmin().rpc("minecore_auth_record_terms", {
      p_user_id: input.userId,
      p_document_slug: input.slug,
      p_document_version: input.version,
      p_ip: input.ctx.ip,
      p_user_agent: input.ctx.userAgent,
    });
    if (error) throw new Error(error.message);
  }
}

/* ------------------------------------------------------------------ */

export function authUsesDemoStore(): boolean {
  return process.env.DEMO_MODE === "true" || !supabaseServiceConfigured();
}

export function getAuthBackend(): AuthBackend {
  return authUsesDemoStore() ? new DemoAuthBackend() : new SupabaseAuthBackend();
}

export { DemoAuthBackend, DEMO_OTP, DEMO_PASSWORD };
