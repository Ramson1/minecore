import type {
  ActivityCategory,
  AdminRole,
  CoinSymbol,
  ContractStatus,
  DepositStatus,
  KycStatus,
  MachineCategory,
  MachineStatus,
  NotificationType,
  Role,
  TicketPriority,
  TicketStatus,
  TransactionStatus,
  TransactionType,
  UserStatus,
  WithdrawalStatus,
} from "./types";

/* ------------------------------------------------------------------ */
/* Brand                                                               */
/* ------------------------------------------------------------------ */

export const BRAND = {
  name: "MineCore",
  legalName: "MineCore Infrastructure Ltd.",
  tagline: "Power Your Crypto Mining Journey.",
  domain: "minecore.io",
  supportEmail: "support@minecore.io",
};

/* ------------------------------------------------------------------ */
/* Coins                                                               */
/* ------------------------------------------------------------------ */

export interface CoinMeta {
  symbol: CoinSymbol;
  name: string;
  color: string;
  glyph: string;
  network: string;
}

export const COINS: Record<CoinSymbol, CoinMeta> = {
  USD: { symbol: "USD", name: "US Dollar", color: "#B58A4A", glyph: "$", network: "MineCore Cash Balance" },
  BTC: { symbol: "BTC", name: "Bitcoin", color: "#F7931A", glyph: "₿", network: "Bitcoin" },
  ETH: { symbol: "ETH", name: "Ethereum", color: "#627EEA", glyph: "Ξ", network: "Ethereum (ERC-20)" },
  USDT: { symbol: "USDT", name: "Tether USD", color: "#26A17B", glyph: "₮", network: "Tron (TRC-20)" },
  USDC: { symbol: "USDC", name: "USD Coin", color: "#2775CA", glyph: "$", network: "Ethereum (ERC-20)" },
  LTC: { symbol: "LTC", name: "Litecoin", color: "#5A7FB8", glyph: "Ł", network: "Litecoin" },
  DOGE: { symbol: "DOGE", name: "Dogecoin", color: "#C2A633", glyph: "Ð", network: "Dogecoin" },
  KAS: { symbol: "KAS", name: "Kaspa", color: "#70C7BA", glyph: "K", network: "Kaspa" },
  ETC: { symbol: "ETC", name: "Ethereum Classic", color: "#3AB83A", glyph: "ξ", network: "Ethereum Classic" },
  BNB: { symbol: "BNB", name: "BNB", color: "#F3BA2F", glyph: "B", network: "BNB Smart Chain (BEP-20)" },
};

export const COIN_LIST = Object.values(COINS);
export const DEPOSIT_COINS: CoinSymbol[] = ["BTC", "ETH", "USDT", "USDC", "LTC", "KAS", "BNB"];
export const PAYOUT_COINS: CoinSymbol[] = ["BTC", "LTC", "KAS", "ETC", "DOGE"];

/* ------------------------------------------------------------------ */
/* Status presentation maps                                            */
/* ------------------------------------------------------------------ */

export type Tone = "success" | "warning" | "error" | "info" | "neutral" | "gold" | "violet";

export const TONE_CLASSES: Record<Tone, string> = {
  success: "bg-[#16A36A]/10 text-[#0f7a50] ring-[#16A36A]/20",
  warning: "bg-[#E5A13B]/14 text-[#94620d] ring-[#E5A13B]/25",
  error: "bg-[#D94C4C]/10 text-[#b13232] ring-[#D94C4C]/20",
  info: "bg-[#2f7ec7]/10 text-[#1d5f9e] ring-[#2f7ec7]/20",
  neutral: "bg-[#172334]/[0.055] text-[#4b596b] ring-[#172334]/10",
  gold: "bg-[#B58A4A]/14 text-[#7d5c28] ring-[#B58A4A]/25",
  violet: "bg-[#6d5bd0]/10 text-[#5443b0] ring-[#6d5bd0]/20",
};

export const TONE_DOT: Record<Tone, string> = {
  success: "bg-[#16A36A]",
  warning: "bg-[#E5A13B]",
  error: "bg-[#D94C4C]",
  info: "bg-[#2f7ec7]",
  neutral: "bg-[#8794a6]",
  gold: "bg-[#B58A4A]",
  violet: "bg-[#6d5bd0]",
};

const statusMeta: Record<string, { label: string; tone: Tone }> = {
  // contracts
  active: { label: "Active", tone: "success" },
  pending: { label: "Pending", tone: "warning" },
  completed: { label: "Completed", tone: "info" },
  expired: { label: "Expired", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  suspended: { label: "Suspended", tone: "error" },
  // users
  restricted: { label: "Restricted", tone: "warning" },
  // kyc
  verified: { label: "Verified", tone: "success" },
  unverified: { label: "Unverified", tone: "neutral" },
  rejected: { label: "Rejected", tone: "error" },
  // deposits/withdrawals/tx
  processing: { label: "Processing", tone: "info" },
  confirmed: { label: "Confirmed", tone: "success" },
  failed: { label: "Failed", tone: "error" },
  verification_required: { label: "Verification Required", tone: "warning" },
  // tickets
  open: { label: "Open", tone: "info" },
  resolved: { label: "Resolved", tone: "success" },
  closed: { label: "Closed", tone: "neutral" },
  // priority
  low: { label: "Low", tone: "neutral" },
  medium: { label: "Medium", tone: "info" },
  high: { label: "High", tone: "warning" },
  urgent: { label: "Urgent", tone: "error" },
  // machines
  inactive: { label: "Inactive", tone: "neutral" },
  maintenance: { label: "Maintenance", tone: "warning" },
  // misc
  system: { label: "System", tone: "neutral" },
  blocked: { label: "Blocked", tone: "error" },
  success: { label: "Success", tone: "success" },
};

export function statusLabel(status: string) {
  return statusMeta[status]?.label ?? status.replace(/_/g, " ");
}

export function statusTone(status: string): Tone {
  return statusMeta[status]?.tone ?? "neutral";
}

export function roleLabel(role: Role | string) {
  const map: Record<string, string> = {
    customer: "Customer",
    super_admin: "Super Administrator",
    finance_admin: "Finance Administrator",
    operations_admin: "Operations Administrator",
    support: "Customer Support",
    compliance: "Compliance Officer",
    analyst: "Read-only Analyst",
  };
  return map[role] ?? role;
}

export const TX_TYPE_LABEL: Record<TransactionType, string> = {
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  mining_reward: "Mining reward",
  rental: "Machine rental",
  refund: "Refund",
  fee: "Fee",
  adjustment: "Adjustment",
};

export const DEPOSIT_STATUSES: DepositStatus[] = ["pending", "processing", "confirmed", "failed", "rejected"];
export const WITHDRAWAL_STATUSES: WithdrawalStatus[] = [
  "pending",
  "verification_required",
  "processing",
  "completed",
  "rejected",
];
export const CONTRACT_STATUSES: ContractStatus[] = [
  "active",
  "pending",
  "completed",
  "expired",
  "cancelled",
  "suspended",
];
export const TX_STATUSES: TransactionStatus[] = ["completed", "pending", "processing", "failed", "rejected"];
export const TX_TYPES: TransactionType[] = [
  "deposit",
  "withdrawal",
  "mining_reward",
  "rental",
  "refund",
  "fee",
  "adjustment",
];
export const USER_STATUSES: UserStatus[] = ["active", "pending", "suspended", "restricted"];
export const KYC_STATUSES: KycStatus[] = ["unverified", "pending", "verified", "rejected"];
export const MACHINE_CATEGORIES: MachineCategory[] = [
  "SHA-256",
  "Scrypt",
  "kHeavyHash",
  "Etchash",
  "Hydro",
  "Immersion",
];
export const MACHINE_STATUSES: MachineStatus[] = ["active", "inactive", "maintenance"];
export const TICKET_STATUSES: TicketStatus[] = ["open", "pending", "resolved", "closed"];
export const TICKET_PRIORITIES: TicketPriority[] = ["low", "medium", "high", "urgent"];
export const NOTIFICATION_TYPES: NotificationType[] = [
  "deposit",
  "withdrawal",
  "mining",
  "contract",
  "security",
  "announcement",
  "system",
];
export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  "auth",
  "account",
  "wallet",
  "deposit",
  "withdrawal",
  "marketplace",
  "rental",
  "contract",
  "support",
  "security",
  "admin",
  "system",
];

/* ------------------------------------------------------------------ */
/* RBAC                                                                */
/* ------------------------------------------------------------------ */

export interface PermissionDef {
  key: string;
  group: string;
  label: string;
  description: string;
  risk?: "standard" | "sensitive" | "critical";
}

export const PERMISSIONS: PermissionDef[] = [
  { key: "customers.view", group: "Customers", label: "View customers", description: "See customers registered under own referral book." },
  { key: "customers.manage", group: "Customers", label: "Manage customers", description: "Suspend, reactivate and restrict customer accounts.", risk: "sensitive" },
  { key: "machines.view", group: "Mining", label: "View machines", description: "See the mining fleet and availability." },
  { key: "machines.manage", group: "Mining", label: "Manage machines", description: "Create, edit, activate and deactivate mining machines.", risk: "sensitive" },
  { key: "contracts.view", group: "Mining", label: "View contracts", description: "View rental contracts and performance." },
  { key: "contracts.manage", group: "Mining", label: "Manage contracts", description: "Suspend, cancel or adjust contracts.", risk: "sensitive" },
  { key: "operations.view", group: "Mining", label: "View operations", description: "Access mining operations, pool and maintenance data." },
  { key: "deposits.view", group: "Finance", label: "View deposits", description: "Inspect crypto and bank deposit requests." },
  { key: "deposits.manage", group: "Finance", label: "Verify deposits", description: "Confirm, reject or flag deposits.", risk: "critical" },
  { key: "withdrawals.view", group: "Finance", label: "View withdrawals", description: "Inspect withdrawal requests and destinations." },
  { key: "withdrawals.manage", group: "Finance", label: "Approve withdrawals", description: "Approve, process, reject and record payouts.", risk: "critical" },
  { key: "finance.view", group: "Finance", label: "View financial reports", description: "View revenue, liabilities and financial exports." },
  { key: "finance.adjust", group: "Finance", label: "Post adjustments", description: "Post manual financial adjustments.", risk: "critical" },
  { key: "support.view", group: "Support", label: "View support tickets", description: "Read customer support conversations." },
  { key: "support.manage", group: "Support", label: "Manage support tickets", description: "Reply, prioritise and resolve tickets." },
  { key: "notifications.send", group: "Governance", label: "Send announcements", description: "Send in-app notifications to customers.", risk: "sensitive" },
  { key: "logs.view", group: "Governance", label: "View activity logs", description: "Inspect customer and system activity logs." },
  { key: "audit.view", group: "Governance", label: "View audit trail", description: "Inspect the append-only administrator audit trail." },
  { key: "security.view", group: "Governance", label: "View security monitoring", description: "See failed logins, sessions and system status." },
  { key: "admins.manage", group: "Administration", label: "Manage admin users", description: "Appoint, suspend and edit administrator accounts.", risk: "critical" },
  { key: "roles.manage", group: "Administration", label: "Manage roles & permissions", description: "Edit role permission matrices.", risk: "critical" },
  { key: "settings.view", group: "Administration", label: "View system settings", description: "View platform configuration." },
  { key: "settings.manage", group: "Administration", label: "Manage system settings", description: "Change platform, payment, fee and security settings.", risk: "critical" },
];

export const ALL_PERMISSION_KEYS = PERMISSIONS.map((p) => p.key);

export const DEFAULT_ROLE_PERMISSIONS: Record<AdminRole, string[]> = {
  super_admin: ALL_PERMISSION_KEYS,
  finance_admin: [
    "customers.view",
    "contracts.view",
    "deposits.view",
    "deposits.manage",
    "withdrawals.view",
    "withdrawals.manage",
    "finance.view",
    "finance.adjust",
    "logs.view",
    "audit.view",
    "security.view",
    "notifications.send",
  ],
  operations_admin: [
    "customers.view",
    "customers.manage",
    "machines.view",
    "machines.manage",
    "contracts.view",
    "contracts.manage",
    "operations.view",
    "logs.view",
    "support.view",
    "support.manage",
    "notifications.send",
  ],
  support: [
    "customers.view",
    "contracts.view",
    "deposits.view",
    "withdrawals.view",
    "support.view",
    "support.manage",
    "logs.view",
  ],
  compliance: [
    "customers.view",
    "customers.manage",
    "contracts.view",
    "deposits.view",
    "withdrawals.view",
    "withdrawals.manage",
    "finance.view",
    "logs.view",
    "audit.view",
    "security.view",
  ],
  analyst: [
    "customers.view",
    "machines.view",
    "contracts.view",
    "operations.view",
    "deposits.view",
    "withdrawals.view",
    "finance.view",
    "logs.view",
    "audit.view",
    "security.view",
  ],
};

export const ADMIN_ROLES: AdminRole[] = [
  "super_admin",
  "finance_admin",
  "operations_admin",
  "support",
  "compliance",
  "analyst",
];

export const ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  super_admin: "Root administrator and platform developer. Full CRUD across every system, including admins and settings.",
  finance_admin: "Owns deposits, withdrawals and financial reporting. Cannot alter machines or administrator accounts.",
  operations_admin: "Runs the mining fleet, machines and contracts. Can manage customers in own book.",
  support: "Handles customer support conversations and can view customer context. No financial approvals.",
  compliance: "Reviews withdrawals, account restrictions and audit records. Read-heavy with approval authority.",
  analyst: "Read-only access to scoped operational and financial data for reporting.",
};

/* ------------------------------------------------------------------ */
/* Demo accounts (shown only in demo mode)                             */
/* ------------------------------------------------------------------ */

export const DEMO_PASSWORD = "MineCore#2026";

export const DEMO_OTP = "123456";

export const DEMO_ACCOUNTS = [
  {
    email: "super@minecore.io",
    role: "super_admin" as Role,
    label: "Super Admin",
    description: "Root access · all customers · all systems",
    redirect: "/admin",
  },
  {
    email: "admin@minecore.io",
    role: "operations_admin" as Role,
    label: "Admin · Tunde",
    description: "Ref book MC-GOLD-4821 · 8 customers",
    redirect: "/admin",
  },
  {
    email: "finance@minecore.io",
    role: "finance_admin" as Role,
    label: "Finance Admin",
    description: "Deposit & withdrawal approvals",
    redirect: "/admin",
  },
  {
    email: "customer@minecore.io",
    role: "customer" as Role,
    label: "Customer · Amara",
    description: "Active contracts · wallet · insights",
    redirect: "/dashboard",
  },
];

/* ------------------------------------------------------------------ */
/* Misc labels                                                         */
/* ------------------------------------------------------------------ */

export const DEVICES = ["Desktop", "Mobile", "Tablet"];
export const BROWSERS = ["Chrome 131", "Safari 18", "Edge 131", "Firefox 133", "Samsung Internet 27"];

export const FAQ_ITEMS = [
  {
    q: "How does mining power rental work?",
    a: "MineCore owns and operates the physical mining hardware. When you rent capacity, your contract is assigned a portion of a machine's hashrate for a fixed term. The platform tracks the estimated output attributable to that capacity and credits it to your wallet according to your contract terms.",
  },
  {
    q: "Do I need to own or host mining hardware?",
    a: "No. We handle procurement, hosting, power, cooling and maintenance. You select a machine, choose capacity and duration from the available pool, and manage your contract from your dashboard.",
  },
  {
    q: "Are mining outputs guaranteed?",
    a: "No. Estimated output figures are illustrative projections based on current network difficulty, coin price and machine performance. Actual results vary with network conditions, halving events, pool luck, downtime and market prices. You should read the Mining Risk Disclosure before renting.",
  },
  {
    q: "How do I create an account?",
    a: "MineCore uses a referral onboarding model. Every administrator has a referral code and a sign-up link. You need a valid referral code during registration to create an account; your account is then registered under that administrator's book for support and oversight.",
  },
  {
    q: "Which payment methods are supported?",
    a: "Crypto deposits are supported on selected networks for BTC, ETH, USDT, USDC, LTC, KAS and BNB. Bank deposits are available where enabled in your region; each bank deposit request includes a unique reference for reconciliation.",
  },
  {
    q: "How long do withdrawals take?",
    a: "Withdrawal requests are reviewed before payout. Crypto withdrawals are typically processed within the time shown on the withdrawal screen after approval. Bank withdrawals may take longer depending on the banking network. Requests may be held for additional verification.",
  },
  {
    q: "Who can see my account activity?",
    a: "Your account is registered under the administrator whose referral code you used. That administrator and the platform's super administrator can view your account activity for operational and compliance purposes. Other administrators cannot see your data.",
  },
  {
    q: "How do I get support?",
    a: "Open the Support section of your dashboard to create a ticket. Our support team can see your account context, and urgent security issues are escalated immediately.",
  },
];
