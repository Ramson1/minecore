/* =============================================================
   MineCore domain types — shared by demo store, Supabase adapter
   and every UI surface.
   ============================================================= */

export type Role =
  | "customer"
  | "super_admin"
  | "finance_admin"
  | "operations_admin"
  | "support"
  | "compliance"
  | "analyst";

export type AdminRole = Exclude<Role, "customer">;

export type UserStatus = "active" | "pending" | "suspended" | "restricted";
export type KycStatus = "unverified" | "pending" | "verified" | "rejected";

export type CoinSymbol =
  | "USD"
  | "BTC"
  | "ETH"
  | "USDT"
  | "USDC"
  | "LTC"
  | "DOGE"
  | "KAS"
  | "ETC"
  | "BNB";

export type MachineCategory = "SHA-256" | "Scrypt" | "kHeavyHash" | "Etchash" | "Hydro" | "Immersion";
export type MachineStatus = "active" | "inactive" | "maintenance";
export type MachineArt = "air" | "hydro" | "compact" | "rack";

export type ContractStatus =
  | "active"
  | "pending"
  | "completed"
  | "expired"
  | "cancelled"
  | "suspended";

export type TransactionType =
  | "deposit"
  | "withdrawal"
  | "mining_reward"
  | "rental"
  | "refund"
  | "fee"
  | "adjustment";

export type TransactionStatus = "completed" | "pending" | "processing" | "failed" | "rejected";

export type DepositStatus = "pending" | "processing" | "confirmed" | "failed" | "rejected";
export type WithdrawalStatus =
  | "pending"
  | "verification_required"
  | "processing"
  | "completed"
  | "rejected";

export type NotificationType =
  | "deposit"
  | "withdrawal"
  | "mining"
  | "contract"
  | "security"
  | "announcement"
  | "system";

export type TicketPriority = "low" | "medium" | "high" | "urgent";
export type TicketStatus = "open" | "pending" | "resolved" | "closed";

export type ActivityCategory =
  | "auth"
  | "account"
  | "wallet"
  | "deposit"
  | "withdrawal"
  | "marketplace"
  | "rental"
  | "contract"
  | "support"
  | "security"
  | "admin"
  | "system";

export type ActorType = "customer" | "admin" | "system";
export type ActivityResult = "success" | "failed" | "blocked";

/* ------------------------------------------------------------------ */

export interface NotificationPrefs {
  emailDeposits: boolean;
  emailWithdrawals: boolean;
  emailMining: boolean;
  emailContract: boolean;
  productUpdates: boolean;
}

export interface Profile {
  id: string;
  role: Role;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  /** For customers: the admin they are registered under. */
  adminId: string | null;
  /** For admins: the referral code customers can use to sign up under them. */
  referralCode: string | null;
  status: UserStatus;
  kycStatus: KycStatus;
  createdAt: string;
  lastLoginAt: string;
  twoFactorEnabled: boolean;
  notificationPrefs: NotificationPrefs;
  avatarTone: number;
  /** Internal note shown to admins only. */
  adminNote?: string;
}

export interface AssetBalance {
  coin: CoinSymbol;
  available: number;
  locked: number;
}

export interface Wallet {
  userId: string;
  assets: AssetBalance[];
}

export interface Machine {
  id: string;
  slug: string;
  name: string;
  series: string;
  category: MachineCategory;
  algorithm: string;
  coin: CoinSymbol;
  supportedCoins: CoinSymbol[];
  hashrateValue: number;
  hashrateUnit: string;
  powerW: number;
  efficiency: number;
  efficiencyUnit: string;
  cooling: string;
  totalCapacity: number;
  availableCapacity: number;
  capacityUnit: string;
  /** Rental price per capacity unit per day, in USD. */
  pricePerUnitDay: number;
  /** Illustrative estimated gross mining output per capacity unit per day, in coin. */
  estDailyPerUnitCoin: number;
  minDays: number;
  maxDays: number;
  status: MachineStatus;
  featured: boolean;
  tagline: string;
  description: string;
  features: string[];
  art: MachineArt;
  createdAt: string;
}

export interface Contract {
  id: string;
  code: string;
  userId: string;
  machineId: string;
  machineName: string;
  coin: CoinSymbol;
  capacity: number;
  capacityUnit: string;
  durationDays: number;
  pricePerUnitDay: number;
  totalCost: number;
  serviceFee: number;
  startDate: string;
  endDate: string;
  status: ContractStatus;
  accumulatedCoin: number;
  accumulatedUsd: number;
  createdAt: string;
  payoutFrequency: string;
  /** Remaining deferred cost still held in the customer's locked balance. */
  lockedRemaining: number;
}

export interface Transaction {
  id: string;
  ref: string;
  userId: string;
  type: TransactionType;
  coin: CoinSymbol;
  amount: number;
  usdValue: number;
  status: TransactionStatus;
  createdAt: string;
  description: string;
  relatedRef?: string;
}

export interface Deposit {
  id: string;
  ref: string;
  userId: string;
  method: "crypto" | "bank";
  asset: CoinSymbol;
  network: string | null;
  amount: number;
  usdValue: number;
  status: DepositStatus;
  address: string | null;
  txHash: string | null;
  confirmations: number;
  requiredConfirmations: number;
  bankName: string | null;
  bankReference: string | null;
  proofName: string | null;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  adminId: string | null;
}

export interface Withdrawal {
  id: string;
  ref: string;
  userId: string;
  method: "crypto" | "bank";
  asset: CoinSymbol;
  network: string | null;
  amount: number;
  fee: number;
  netAmount: number;
  usdValue: number;
  destination: string;
  status: WithdrawalStatus;
  twoFactorVerified: boolean;
  payoutRef: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  reviewedBy: string | null;
  adminId: string | null;
}

export interface MiningRecord {
  id: string;
  contractId: string;
  userId: string;
  date: string;
  coin: CoinSymbol;
  amount: number;
  usdValue: number;
}

export interface AppNotification {
  id: string;
  /** user id, or "all" for broadcast. */
  userId: string;
  audience: "customer" | "admin";
  title: string;
  body: string;
  type: NotificationType;
  read: boolean;
  createdAt: string;
  href?: string;
}

export interface TicketMessage {
  id: string;
  authorType: "customer" | "admin" | "system";
  authorName: string;
  body: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
  status: "new" | "read" | "replied" | "archived";
  createdAt: string;
}

export type ContactTopic = "general" | "capacity" | "payments" | "onboarding" | "other";

export interface SupportTicket {
  id: string;
  ref: string;
  userId: string;
  subject: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface ActivityEvent {
  id: string;
  userId: string | null;
  actorName: string;
  actorType: ActorType;
  category: ActivityCategory;
  action: string;
  description: string;
  ip: string;
  device: string;
  browser: string;
  sessionId: string;
  relatedRef: string | null;
  result: ActivityResult;
  createdAt: string;
}

export interface AuditRecord {
  id: string;
  seq: number;
  adminId: string;
  adminName: string;
  adminRole: AdminRole;
  action: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  summary: string;
  before: string | null;
  after: string | null;
  ip: string;
  createdAt: string;
  hash: string;
}

export interface RoleDef {
  id: AdminRole;
  name: string;
  description: string;
  permissions: string[];
  system: boolean;
}

export interface BankAccount {
  id: string;
  userId: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  routingNumber: string | null;
  country: string;
  currency: string;
  isDefault: boolean;
}

export interface PayoutAddress {
  id: string;
  userId: string;
  coin: CoinSymbol;
  network: string;
  address: string;
  label: string;
}

export interface LoginEvent {
  id: string;
  userId: string;
  ip: string;
  device: string;
  browser: string;
  location: string;
  success: boolean;
  createdAt: string;
}

export interface ActiveSession {
  id: string;
  userId: string;
  device: string;
  browser: string;
  ip: string;
  location: string;
  startedAt: string;
  lastActiveAt: string;
  current: boolean;
}

export interface NetworkConfig {
  id: string;
  name: string;
  coin: CoinSymbol;
  minConfirmations: number;
  minDeposit: number;
  withdrawalFee: number;
  depositAddress: string;
  enabled: boolean;
}

export interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  coinPrices: Record<CoinSymbol, number>;
  networks: NetworkConfig[];
  deposit: {
    cryptoEnabled: boolean;
    bankEnabled: boolean;
    minCryptoUsd: number;
    minBankUsd: number;
    confirmationsNote: string;
  };
  withdraw: {
    minUsd: number;
    maxUsdDaily: number;
    cryptoFeePct: number;
    bankFeeFlat: number;
    processingHours: number;
    require2fa: boolean;
  };
  bank: {
    bankName: string;
    accountName: string;
    accountNumber: string;
    referencePrefix: string;
    instructions: string;
  };
  rental: {
    serviceFeePct: number;
    minDurationDays: number;
    maxDurationDays: number;
    earlyTerminationFeePct: number;
    autoRenew: boolean;
  };
  mining: {
    payoutFrequency: string;
    discrepancyThresholdPct: number;
    poolUrl: string;
    workerPrefix: string;
    maintenanceWindow: string;
  };
  security: {
    sessionTimeoutMinutes: number;
    maxLoginAttempts: number;
    lockoutMinutes: number;
    requireAdmin2fa: boolean;
    passwordMinLength: number;
  };
  notifications: {
    emailOnDeposit: boolean;
    emailOnWithdrawal: boolean;
    emailOnMiningPayout: boolean;
    emailOnContractEnd: boolean;
  };
}

export interface DemoDb {
  profiles: Profile[];
  wallets: Wallet[];
  machines: Machine[];
  contracts: Contract[];
  transactions: Transaction[];
  deposits: Deposit[];
  withdrawals: Withdrawal[];
  mining: MiningRecord[];
  notifications: AppNotification[];
  tickets: SupportTicket[];
  contactMessages: ContactMessage[];
  activity: ActivityEvent[];
  audit: AuditRecord[];
  roles: RoleDef[];
  settings: PlatformSettings;
  bankAccounts: BankAccount[];
  payoutAddresses: PayoutAddress[];
  loginHistory: LoginEvent[];
  sessions: ActiveSession[];
}

/* ------------------------------------------------------------------ */
/* Derived view models                                                 */
/* ------------------------------------------------------------------ */

export interface WalletSummary {
  totalUsd: number;
  availableUsd: number;
  lockedUsd: number;
  assets: Array<{
    coin: CoinSymbol;
    available: number;
    locked: number;
    price: number;
    availableUsd: number;
    lockedUsd: number;
    totalUsd: number;
  }>;
}

export interface CustomerOverview {
  profile: Profile;
  wallet: WalletSummary;
  contracts: Contract[];
  transactions: Transaction[];
  mining: MiningRecord[];
  activeContracts: number;
  totalMinedUsd: number;
  totalRented: number;
  admin: Profile | null;
}

/** Aggregated KPIs for the admin overview (scoped to an admin's book). */
export interface AdminOverview {
  totalCustomers: number;
  activeCustomers: number;
  verifiedCustomers: number;
  suspendedCustomers: number;
  totalDepositsUsd: number;
  totalWithdrawalsUsd: number;
  rentalRevenueUsd: number;
  activeContracts: number;
  completedContracts: number;
  totalMiningOutputUsd: number;
  totalCapacity: number;
  usedCapacity: number;
  pendingTransactions: number;
  pendingWithdrawals: number;
  pendingDeposits: number;
}
