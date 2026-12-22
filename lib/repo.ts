import { COINS } from "./constants";
import { getDb } from "./demo/store";
import type {
  ActivityEvent,
  AdminOverview,
  AppNotification,
  AuditRecord,
  Contract,
  CoinSymbol,
  CustomerOverview,
  Deposit,
  Machine,
  MiningRecord,
  PlatformSettings,
  Profile,
  SupportTicket,
  Transaction,
  Wallet,
  WalletSummary,
  Withdrawal,
} from "./types";

/* ------------------------------------------------------------------ */
/* Lookups                                                             */
/* ------------------------------------------------------------------ */

export function getSettings(): PlatformSettings {
  return getDb().settings;
}

export function coinPrice(coin: CoinSymbol, settings: PlatformSettings = getSettings()) {
  return settings.coinPrices[coin] ?? 0;
}

export function getProfile(id: string): Profile | undefined {
  return getDb().profiles.find((p) => p.id === id);
}

export function getProfileByEmail(email: string): Profile | undefined {
  return getDb().profiles.find((p) => p.email.toLowerCase() === email.toLowerCase());
}

export function getAdminByReferralCode(code: string): Profile | undefined {
  const clean = code.trim().toUpperCase();
  return getDb().profiles.find(
    (p) => p.role !== "customer" && p.referralCode?.toUpperCase() === clean && p.status === "active",
  );
}

export function listAdmins(): Profile[] {
  return getDb().profiles.filter((p) => p.role !== "customer");
}

export function listCustomers(): Profile[] {
  return getDb().profiles.filter((p) => p.role === "customer");
}

export function getCustomersUnderAdmin(admin: Profile): Profile[] {
  const customers = listCustomers();
  if (admin.role === "super_admin") return customers;
  return customers.filter((c) => c.adminId === admin.id);
}

/* ------------------------------------------------------------------ */
/* Wallet                                                              */
/* ------------------------------------------------------------------ */

export function walletSummary(userId: string, settings: PlatformSettings = getSettings()): WalletSummary {
  const db = getDb();
  const wallet: Wallet = db.wallets.find((w) => w.userId === userId) ?? { userId, assets: [] };
  const map = new Map<CoinSymbol, { available: number; locked: number }>();
  for (const a of wallet.assets) map.set(a.coin, { available: a.available, locked: a.locked });

  const assets = Array.from(map.entries()).map(([coin, bal]) => {
    const price = coinPrice(coin, settings);
    return {
      coin,
      available: bal.available,
      locked: bal.locked,
      price,
      availableUsd: bal.available * price,
      lockedUsd: bal.locked * price,
      totalUsd: (bal.available + bal.locked) * price,
    };
  });

  const availableUsd = assets.reduce((s, a) => s + a.availableUsd, 0);
  const lockedUsd = assets.reduce((s, a) => s + a.lockedUsd, 0);
  return { totalUsd: availableUsd + lockedUsd, availableUsd, lockedUsd, assets };
}

export function getWallet(userId: string): Wallet {
  return getDb().wallets.find((w) => w.userId === userId) ?? { userId, assets: [] };
}

export function assetBalance(userId: string, coin: CoinSymbol) {
  const w = getWallet(userId);
  return w.assets.find((a) => a.coin === coin) ?? { coin, available: 0, locked: 0 };
}

/* ------------------------------------------------------------------ */
/* Machines                                                            */
/* ------------------------------------------------------------------ */

export function listMachines(opts?: { includeInactive?: boolean }): Machine[] {
  const machines = getDb().machines;
  if (opts?.includeInactive) return machines;
  return machines.filter((m) => m.status === "active");
}

export function getMachine(idOrSlug: string): Machine | undefined {
  return getDb().machines.find((m) => m.id === idOrSlug || m.slug === idOrSlug);
}

export function featuredMachines(): Machine[] {
  return listMachines()
    .filter((m) => m.featured)
    .slice(0, 4);
}

export function machineUtilization(m: Machine) {
  const used = Math.max(0, m.totalCapacity - m.availableCapacity);
  return m.totalCapacity > 0 ? Math.min(100, (used / m.totalCapacity) * 100) : 0;
}

/* ------------------------------------------------------------------ */
/* Contracts, mining, transactions                                     */
/* ------------------------------------------------------------------ */

export function listContractsByUser(userId: string): Contract[] {
  return getDb()
    .contracts.filter((c) => c.userId === userId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function getContract(id: string): Contract | undefined {
  return getDb().contracts.find((c) => c.id === id || c.code === id);
}

export function listMiningByUser(userId: string): MiningRecord[] {
  return getDb().mining.filter((m) => m.userId === userId);
}

export function listTransactionsByUser(userId: string): Transaction[] {
  return getDb()
    .transactions.filter((t) => t.userId === userId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function listDepositsByUser(userId: string): Deposit[] {
  return getDb()
    .deposits.filter((d) => d.userId === userId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function listWithdrawalsByUser(userId: string): Withdrawal[] {
  return getDb()
    .withdrawals.filter((w) => w.userId === userId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function getTicketForUser(id: string, userId: string): SupportTicket | undefined {
  return getDb().tickets.find((t) => (t.id === id || t.ref === id) && t.userId === userId);
}

export function listTicketsByUser(userId: string): SupportTicket[] {
  return getDb()
    .tickets.filter((t) => t.userId === userId)
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
}

export function listNotificationsForUser(userId: string): AppNotification[] {
  return getDb()
    .notifications.filter((n) => n.audience === "customer" && (n.userId === userId || n.userId === "all"))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function listNotificationsForAdmin(admin: Profile): AppNotification[] {
  return getDb()
    .notifications.filter((n) => n.audience === "admin" && (n.userId === admin.id || n.userId === "all"))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

/* ------------------------------------------------------------------ */
/* Mining analytics                                                    */
/* ------------------------------------------------------------------ */

export function dateKey(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function lastNDates(n: number): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    out.push(new Date(now.getTime() - i * 86_400_000).toISOString().slice(0, 10));
  }
  return out;
}

export function miningSeries(records: MiningRecord[], days: number) {
  // Deterministic and prerender-safe: build the series from the dates
  // actually present in the records, anchored to the most recent record date.
  // No current-time reads (no `new Date()` / `Date.now()`).
  const byDate = new Map<string, number>();
  const coinTotals = new Map<CoinSymbol, number>();
  for (const r of records) {
    const key = r.date.slice(0, 10);
    byDate.set(key, (byDate.get(key) ?? 0) + r.usdValue);
    coinTotals.set(r.coin, (coinTotals.get(r.coin) ?? 0) + r.usdValue);
  }
  const dates = Array.from(byDate.keys()).sort();
  const end = dates.length - 1;
  const start = Math.max(0, end - days + 1);
  const labels = dates.slice(start);
  const values = labels.map((d) => Math.round(byDate.get(d)! * 100) / 100);
  return {
    labels,
    values,
    total: values.reduce((s, v) => s + v, 0),
    coinTotals: Array.from(coinTotals.entries()).map(([coin, usd]) => ({ coin, usd })),
  };
}

export function miningTotals(records: MiningRecord[]) {
  const today = dateKey(new Date());
  const week = new Set(lastNDates(7));
  const month = new Set(lastNDates(30));
  const prevMonth = new Set(lastNDates(60).slice(0, 30));
  let todayUsd = 0;
  let weekUsd = 0;
  let monthUsd = 0;
  let prevMonthUsd = 0;
  let allUsd = 0;
  const byCoin = new Map<CoinSymbol, number>();
  for (const r of records) {
    allUsd += r.usdValue;
    if (r.date.slice(0, 10) === today) todayUsd += r.usdValue;
    if (week.has(r.date.slice(0, 10))) weekUsd += r.usdValue;
    if (month.has(r.date.slice(0, 10))) monthUsd += r.usdValue;
    if (prevMonth.has(r.date.slice(0, 10))) prevMonthUsd += r.usdValue;
    byCoin.set(r.coin, (byCoin.get(r.coin) ?? 0) + r.usdValue);
  }
  return {
    todayUsd,
    weekUsd,
    monthUsd,
    prevMonthUsd,
    monthDeltaPct: prevMonthUsd > 0 ? ((monthUsd - prevMonthUsd) / prevMonthUsd) * 100 : 0,
    allUsd,
    byCoin: Array.from(byCoin.entries())
      .map(([coin, usd]) => ({ coin, usd }))
      .sort((a, b) => b.usd - a.usd),
  };
}

export function contractProgress(c: Contract) {
  const start = new Date(c.startDate).getTime();
  const end = new Date(c.endDate).getTime();
  const now = Date.now();
  if (c.status === "completed") return 100;
  if (c.status === "pending") return 0;
  if (c.status === "cancelled") return 0;
  if (end <= start) return 100;
  return Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
}

/* ------------------------------------------------------------------ */
/* Customer overview                                                   */
/* ------------------------------------------------------------------ */

export function getCustomerOverview(user: Profile): CustomerOverview {
  const contracts = listContractsByUser(user.id);
  const mining = listMiningByUser(user.id);
  const transactions = listTransactionsByUser(user.id);
  const wallet = walletSummary(user.id);
  const admin = user.adminId ? getProfile(user.adminId) ?? null : null;
  return {
    profile: user,
    wallet,
    contracts,
    transactions,
    mining,
    activeContracts: contracts.filter((c) => c.status === "active").length,
    totalMinedUsd: contracts.reduce((s, c) => s + c.accumulatedUsd, 0),
    totalRented: contracts.reduce((s, c) => s + c.totalCost, 0),
    admin,
  };
}

/* ------------------------------------------------------------------ */
/* Admin scoped book                                                   */
/* ------------------------------------------------------------------ */

export interface AdminBook {
  admin: Profile;
  customerIds: string[];
  customers: Profile[];
  contracts: Contract[];
  transactions: Transaction[];
  deposits: Deposit[];
  withdrawals: Withdrawal[];
  mining: MiningRecord[];
  tickets: SupportTicket[];
}

export function getAdminBook(admin: Profile): AdminBook {
  const db = getDb();
  const customers = getCustomersUnderAdmin(admin);
  const customerIds = new Set(customers.map((c) => c.id));
  return {
    admin,
    customerIds: [...customerIds],
    customers,
    contracts: db.contracts.filter((c) => customerIds.has(c.userId)),
    transactions: db.transactions.filter((t) => customerIds.has(t.userId)),
    deposits: db.deposits.filter((d) => customerIds.has(d.userId)),
    withdrawals: db.withdrawals.filter((w) => customerIds.has(w.userId)),
    mining: db.mining.filter((m) => customerIds.has(m.userId)),
    tickets: db.tickets.filter((t) => customerIds.has(t.userId)),
  };
}

export function getAdminOverview(admin: Profile): AdminOverview {
  const book = getAdminBook(admin);
  const db = getDb();
  const totalCapacity = db.machines.reduce((s, m) => s + m.totalCapacity, 0);
  const availableCapacity = db.machines.reduce((s, m) => s + m.availableCapacity, 0);
  const active = book.customers.filter((c) => c.status === "active").length;
  const verified = book.customers.filter((c) => c.kycStatus === "verified").length;
  const suspended = book.customers.filter((c) => c.status === "suspended" || c.status === "restricted").length;
  const totalDepositsUsd = book.deposits
    .filter((d) => d.status === "confirmed")
    .reduce((s, d) => s + d.usdValue, 0);
  const totalWithdrawalsUsd = book.withdrawals
    .filter((w) => w.status === "completed" || w.status === "processing")
    .reduce((s, w) => s + w.usdValue, 0);
  const rentalRevenueUsd = book.contracts
    .filter((c) => c.status !== "cancelled" && c.status !== "pending")
    .reduce((s, c) => s + c.totalCost, 0);

  return {
    totalCustomers: book.customers.length,
    activeCustomers: active,
    verifiedCustomers: verified,
    suspendedCustomers: suspended,
    totalDepositsUsd,
    totalWithdrawalsUsd,
    rentalRevenueUsd,
    activeContracts: book.contracts.filter((c) => c.status === "active").length,
    completedContracts: book.contracts.filter((c) => c.status === "completed").length,
    totalMiningOutputUsd: book.contracts.reduce((s, c) => s + c.accumulatedUsd, 0),
    totalCapacity,
    usedCapacity: totalCapacity - availableCapacity,
    pendingTransactions: book.transactions.filter((t) => t.status === "pending" || t.status === "processing").length,
    pendingWithdrawals: book.withdrawals.filter((w) => w.status === "pending" || w.status === "verification_required").length,
    pendingDeposits: book.deposits.filter((d) => d.status === "pending" || d.status === "processing").length,
  };
}

export interface CustomerRow {
  profile: Profile;
  wallet: WalletSummary;
  activeContracts: number;
  totalContracts: number;
  adminName: string;
  referralCode: string;
}

export function getAdminCustomerRows(admin: Profile): CustomerRow[] {
  const book = getAdminBook(admin);
  return book.customers
    .map((c) => {
      const contracts = book.contracts.filter((k) => k.userId === c.id);
      const owner = c.adminId ? getProfile(c.adminId) : null;
      return {
        profile: c,
        wallet: walletSummary(c.id),
        activeContracts: contracts.filter((k) => k.status === "active").length,
        totalContracts: contracts.length,
        adminName: owner?.fullName ?? "—",
        referralCode: owner?.referralCode ?? "—",
      };
    })
    .sort((a, b) => (a.profile.createdAt < b.profile.createdAt ? 1 : -1));
}

export function getAdminCustomerDetail(admin: Profile, customerId: string) {
  const book = getAdminBook(admin);
  const profile = book.customers.find((c) => c.id === customerId);
  if (!profile) return null;
  const db = getDb();
  return {
    profile,
    owner: profile.adminId ? getProfile(profile.adminId) ?? null : null,
    wallet: walletSummary(profile.id),
    contracts: book.contracts.filter((c) => c.userId === customerId).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    transactions: book.transactions.filter((t) => t.userId === customerId).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    deposits: book.deposits.filter((d) => d.userId === customerId).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    withdrawals: book.withdrawals.filter((w) => w.userId === customerId).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    mining: book.mining.filter((m) => m.userId === customerId),
    tickets: book.tickets.filter((t) => t.userId === customerId),
    loginHistory: db.loginHistory.filter((l) => l.userId === customerId).slice(0, 12),
    activity: db.activity.filter((a) => a.userId === customerId).slice(0, 30),
    sessions: db.sessions.filter((s) => s.userId === customerId),
  };
}

/* ------------------------------------------------------------------ */
/* Activity + audit scoping                                            */
/* ------------------------------------------------------------------ */

export function getVisibleActivity(admin: Profile): ActivityEvent[] {
  const db = getDb();
  const book = getAdminBook(admin);
  const ids = new Set(book.customerIds);
  if (admin.role === "super_admin") return db.activity;
  return db.activity.filter(
    (e) =>
      (e.userId && ids.has(e.userId)) ||
      e.userId === admin.id ||
      (e.actorType === "admin" && (e.actorName === admin.fullName || e.userId === admin.id)),
  );
}

export function getVisibleAudit(admin: Profile): AuditRecord[] {
  const db = getDb();
  const book = getAdminBook(admin);
  const ids = new Set(book.customerIds);
  if (admin.role === "super_admin") return db.audit;
  if (admin.role === "compliance") return db.audit;
  return db.audit.filter((a) => a.adminId === admin.id || ids.has(a.targetId) || a.targetId === admin.id);
}

/* ------------------------------------------------------------------ */
/* Formatting helpers for UI                                           */
/* ------------------------------------------------------------------ */

export function coinMeta(coin: CoinSymbol) {
  return COINS[coin];
}
