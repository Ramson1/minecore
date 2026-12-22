import {
  ADMIN_ROLES,
  COINS,
  DEFAULT_ROLE_PERMISSIONS,
  ROLE_DESCRIPTIONS,
  type CoinMeta,
} from "../constants";
import type {
  ActiveSession,
  ActivityEvent,
  AdminRole,
  AppNotification,
  AssetBalance,
  AuditRecord,
  BankAccount,
  CoinSymbol,
  Contract,
  ContractStatus,
  DemoDb,
  Deposit,
  LoginEvent,
  Machine,
  MiningRecord,
  PayoutAddress,
  PlatformSettings,
  Profile,
  RoleDef,
  SupportTicket,
  TicketMessage,
  Transaction,
  Wallet,
  Withdrawal,
} from "../types";
import { mulberry32 } from "../utils";

/* ------------------------------------------------------------------ */
/* Deterministic helpers                                               */
/* ------------------------------------------------------------------ */

const rng = mulberry32(20261220);
const rand = () => rng();
const between = (min: number, max: number) => min + rand() * (max - min);
const int = (min: number, max: number) => Math.floor(between(min, max + 1));
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
const round = (n: number, d = 2) => {
  const p = 10 ** d;
  return Math.round(n * p) / p;
};

const HEX = "0123456789abcdef";
function hex(len: number) {
  let out = "";
  for (let i = 0; i < len; i++) out += HEX[Math.floor(rand() * 16)];
  return out;
}

function addr(prefix: string, bodyLen: number) {
  const chars = "0123456789abcdefghjkmnpqrstvwxyz";
  let out = "";
  for (let i = 0; i < bodyLen; i++) out += chars[Math.floor(rand() * chars.length)];
  return prefix + out;
}

/* ------------------------------------------------------------------ */

const DAY = 86_400_000;

export function buildSeedDb(nowInput?: Date): DemoDb {
  const now = nowInput ?? new Date();
  const ago = (days: number, hours = 0) =>
    new Date(now.getTime() - days * DAY - hours * 3_600_000).toISOString();

  const coinPrice: Record<CoinSymbol, number> = {
    USD: 1,
    BTC: 96420,
    ETH: 3280,
    USDT: 1,
    USDC: 1,
    LTC: 104,
    DOGE: 0.32,
    KAS: 0.12,
    ETC: 27,
    BNB: 655,
  };

  /* ---------------------------------------------------------------- */
  /* Settings                                                          */
  /* ---------------------------------------------------------------- */

  const settings: PlatformSettings = {
    platformName: "MineCore",
    supportEmail: "support@minecore.io",
    maintenanceMode: false,
    maintenanceMessage: "MineCore is undergoing scheduled maintenance. Mining contracts continue to run; dashboards will return shortly.",
    coinPrices: coinPrice,
    networks: [
      { id: "btc-mainnet", name: "Bitcoin", coin: "BTC", minConfirmations: 2, minDeposit: 0.0005, withdrawalFee: 0.00015, depositAddress: "bc1qmc7x9k2v4l8n3s6f0d5h2w9r4t7y0p3c6z8jia", enabled: true },
      { id: "usdt-trc20", name: "Tron (TRC-20)", coin: "USDT", minConfirmations: 6, minDeposit: 20, withdrawalFee: 1, depositAddress: "TMCore7xQ2vLp9Nw4Sd6Hj8Kb3Yt5Rc1Za", enabled: true },
      { id: "usdc-erc20", name: "Ethereum (ERC-20)", coin: "USDC", minConfirmations: 6, minDeposit: 20, withdrawalFee: 2.5, depositAddress: "0xMc9A2f4C7b1D6e8F0a3B5c7D9e2F4a6B8c0D2e4F", enabled: true },
      { id: "eth-erc20", name: "Ethereum (ERC-20)", coin: "ETH", minConfirmations: 6, minDeposit: 0.01, withdrawalFee: 0.0025, depositAddress: "0xMc4B7d1E9a2C5f8B0d3E6a9C2f5B8d1E4a7C0f3B", enabled: true },
      { id: "ltc-mainnet", name: "Litecoin", coin: "LTC", minConfirmations: 3, minDeposit: 0.1, withdrawalFee: 0.001, depositAddress: "ltc1qmc8x2v5n7s4f9d2h6w3r8t1y5p0c4z7k2j6", enabled: true },
      { id: "bnb-bep20", name: "BNB Smart Chain (BEP-20)", coin: "BNB", minConfirmations: 10, minDeposit: 0.05, withdrawalFee: 0.001, depositAddress: "0xMc2F6a9C3e8B1d4F7c0A3e6B9d2C5f8A1e4B7c0D", enabled: true },
      { id: "kas-mainnet", name: "Kaspa", coin: "KAS", minConfirmations: 12, minDeposit: 50, withdrawalFee: 2, depositAddress: "kaspa:qrmc9x2v5n7s4f9d2h6w3r8t1y5p0c4z7k2j6v8s", enabled: true },
    ],
    deposit: {
      cryptoEnabled: true,
      bankEnabled: true,
      minCryptoUsd: 20,
      minBankUsd: 100,
      confirmationsNote: "Deposits are credited after the required network confirmations. Confirmation times vary by network.",
    },
    withdraw: {
      minUsd: 25,
      maxUsdDaily: 25000,
      cryptoFeePct: 0.5,
      bankFeeFlat: 5,
      processingHours: 24,
      require2fa: true,
    },
    bank: {
      bankName: "Zenith Trust Bank",
      accountName: "MineCore Infrastructure Ltd.",
      accountNumber: "1029485736",
      referencePrefix: "MCB",
      instructions: "Use your unique deposit reference as the transfer narration. Bank deposits are matched within 1 business day.",
    },
    rental: {
      serviceFeePct: 1.5,
      minDurationDays: 7,
      maxDurationDays: 365,
      earlyTerminationFeePct: 5,
      autoRenew: false,
    },
    mining: {
      payoutFrequency: "Daily",
      discrepancyThresholdPct: 4,
      poolUrl: "stratum+tcp://pool.minecore.io:3333",
      workerPrefix: "mc-",
      maintenanceWindow: "Tuesdays 02:00–04:00 UTC",
    },
    security: {
      sessionTimeoutMinutes: 120,
      maxLoginAttempts: 5,
      lockoutMinutes: 15,
      requireAdmin2fa: true,
      passwordMinLength: 10,
    },
    notifications: {
      emailOnDeposit: true,
      emailOnWithdrawal: true,
      emailOnMiningPayout: true,
      emailOnContractEnd: true,
    },
  };

  /* ---------------------------------------------------------------- */
  /* Roles                                                             */
  /* ---------------------------------------------------------------- */

  const roles: RoleDef[] = ADMIN_ROLES.map((id) => ({
    id,
    name: {
      super_admin: "Super Administrator",
      finance_admin: "Finance Administrator",
      operations_admin: "Operations Administrator",
      support: "Customer Support",
      compliance: "Compliance Officer",
      analyst: "Read-only Analyst",
    }[id],
    description: ROLE_DESCRIPTIONS[id],
    permissions: [...DEFAULT_ROLE_PERMISSIONS[id]],
    system: id === "super_admin",
  }));

  /* ---------------------------------------------------------------- */
  /* Admin profiles                                                    */
  /* ---------------------------------------------------------------- */

  const basePrefs = {
    emailDeposits: true,
    emailWithdrawals: true,
    emailMining: true,
    emailContract: true,
    productUpdates: false,
  };

  const admins: Profile[] = [
    {
      id: "adm_super", role: "super_admin", fullName: "Adaeze Nwosu", email: "super@minecore.io",
      phone: "+234 801 000 0001", country: "Nigeria", adminId: null, referralCode: "MC-ROOT-0001",
      status: "active", kycStatus: "verified", createdAt: ago(600), lastLoginAt: ago(0, 2),
      twoFactorEnabled: true, notificationPrefs: basePrefs, avatarTone: 0,
      adminNote: "Platform owner · root administrator · developer access.",
    },
    {
      id: "adm_tunde", role: "operations_admin", fullName: "Tunde Bakare", email: "admin@minecore.io",
      phone: "+234 802 114 4821", country: "Nigeria", adminId: null, referralCode: "MC-GOLD-4821",
      status: "active", kycStatus: "verified", createdAt: ago(520), lastLoginAt: ago(0, 5),
      twoFactorEnabled: true, notificationPrefs: basePrefs, avatarTone: 1,
      adminNote: "Gold partner · Lagos operations · 8 customers in referral book.",
    },
    {
      id: "adm_chidi", role: "operations_admin", fullName: "Chidi Okeke", email: "chidi@minecore.io",
      phone: "+234 803 552 7350", country: "Nigeria", adminId: null, referralCode: "MC-NOVA-7350",
      status: "active", kycStatus: "verified", createdAt: ago(480), lastLoginAt: ago(0, 9),
      twoFactorEnabled: true, notificationPrefs: basePrefs, avatarTone: 2,
      adminNote: "Nova partner · Abuja operations · 8 customers in referral book.",
    },
    {
      id: "adm_finance", role: "finance_admin", fullName: "Zainab Bello", email: "finance@minecore.io",
      phone: "+234 805 201 2210", country: "Nigeria", adminId: null, referralCode: "MC-FIN-2210",
      status: "active", kycStatus: "verified", createdAt: ago(470), lastLoginAt: ago(0, 4),
      twoFactorEnabled: true, notificationPrefs: basePrefs, avatarTone: 3,
    },
    {
      id: "adm_support", role: "support", fullName: "Ifeoma Eze", email: "support@minecore.io",
      phone: "+234 806 730 1140", country: "Nigeria", adminId: null, referralCode: "MC-SUP-1140",
      status: "active", kycStatus: "verified", createdAt: ago(460), lastLoginAt: ago(0, 1),
      twoFactorEnabled: true, notificationPrefs: basePrefs, avatarTone: 4,
    },
    {
      id: "adm_compliance", role: "compliance", fullName: "Daniel Okafor", email: "compliance@minecore.io",
      phone: "+234 807 118 6640", country: "Nigeria", adminId: null, referralCode: "MC-CMP-6640",
      status: "active", kycStatus: "verified", createdAt: ago(420), lastLoginAt: ago(1, 3),
      twoFactorEnabled: true, notificationPrefs: basePrefs, avatarTone: 5,
    },
    {
      id: "adm_analyst", role: "analyst", fullName: "Grace Adeyemi", email: "analyst@minecore.io",
      phone: "+234 808 442 9002", country: "Nigeria", adminId: null, referralCode: "MC-ANL-9002",
      status: "active", kycStatus: "verified", createdAt: ago(300), lastLoginAt: ago(2, 4),
      twoFactorEnabled: false, notificationPrefs: basePrefs, avatarTone: 6,
    },
  ];

  /* ---------------------------------------------------------------- */
  /* Customer profiles                                                 */
  /* ---------------------------------------------------------------- */

  type CustSeed = {
    key: string; fullName: string; email: string; adminId: string; status: Profile["status"];
    kyc: Profile["kycStatus"]; days: number; country: string; phone: string; twoFa?: boolean;
  };

  const custSeed: CustSeed[] = [
    { key: "amara", fullName: "Amara Johnson", email: "customer@minecore.io", adminId: "adm_tunde", status: "active", kyc: "verified", days: 286, country: "Nigeria", phone: "+234 809 112 3456", twoFa: true },
    { key: "emeka", fullName: "Emeka Okafor", email: "emeka.okafor@example.com", adminId: "adm_tunde", status: "active", kyc: "verified", days: 214, country: "Nigeria", phone: "+234 802 441 0021" },
    { key: "fatima", fullName: "Fatima Yusuf", email: "fatima.yusuf@example.com", adminId: "adm_tunde", status: "active", kyc: "verified", days: 168, country: "Ghana", phone: "+233 20 555 0142", twoFa: true },
    { key: "tobi", fullName: "Tobi Adeyemi", email: "tobi.adeyemi@example.com", adminId: "adm_tunde", status: "active", kyc: "pending", days: 41, country: "Nigeria", phone: "+234 813 990 1120" },
    { key: "ngozi", fullName: "Ngozi Eze", email: "ngozi.eze@example.com", adminId: "adm_tunde", status: "active", kyc: "verified", days: 132, country: "Nigeria", phone: "+234 706 320 8891" },
    { key: "samuel", fullName: "Samuel Mensah", email: "samuel.mensah@example.com", adminId: "adm_tunde", status: "restricted", kyc: "unverified", days: 88, country: "Ghana", phone: "+233 24 101 7745" },
    { key: "aisha", fullName: "Aisha Bello", email: "aisha.bello@example.com", adminId: "adm_tunde", status: "suspended", kyc: "rejected", days: 240, country: "Nigeria", phone: "+234 815 774 2020" },
    { key: "david", fullName: "David Okon", email: "david.okon@example.com", adminId: "adm_tunde", status: "active", kyc: "verified", days: 97, country: "Nigeria", phone: "+234 703 552 9014" },

    { key: "chioma", fullName: "Chioma Nwankwo", email: "chioma.nwankwo@example.com", adminId: "adm_chidi", status: "active", kyc: "verified", days: 252, country: "Nigeria", phone: "+234 806 112 9087", twoFa: true },
    { key: "ibrahim", fullName: "Ibrahim Musa", email: "ibrahim.musa@example.com", adminId: "adm_chidi", status: "active", kyc: "verified", days: 176, country: "Nigeria", phone: "+234 807 665 1123" },
    { key: "blessing", fullName: "Blessing Udoh", email: "blessing.udoh@example.com", adminId: "adm_chidi", status: "active", kyc: "pending", days: 58, country: "Nigeria", phone: "+234 809 443 7781" },
    { key: "kelechi", fullName: "Kelechi Umeh", email: "kelechi.umeh@example.com", adminId: "adm_chidi", status: "active", kyc: "verified", days: 305, country: "Nigeria", phone: "+234 802 339 4410", twoFa: true },
    { key: "halima", fullName: "Halima Sani", email: "halima.sani@example.com", adminId: "adm_chidi", status: "active", kyc: "verified", days: 149, country: "Nigeria", phone: "+234 708 220 6654" },
    { key: "olumide", fullName: "Olumide Ajayi", email: "olumide.ajayi@example.com", adminId: "adm_chidi", status: "suspended", kyc: "verified", days: 260, country: "Nigeria", phone: "+234 805 990 3312" },
    { key: "rita", fullName: "Rita Bassey", email: "rita.bassey@example.com", adminId: "adm_chidi", status: "active", kyc: "unverified", days: 34, country: "Nigeria", phone: "+234 813 550 2298" },
    { key: "yakubu", fullName: "Yakubu Danladi", email: "yakubu.danladi@example.com", adminId: "adm_chidi", status: "active", kyc: "verified", days: 118, country: "Nigeria", phone: "+234 704 771 5560" },

    { key: "michael", fullName: "Michael Adebayo", email: "michael.adebayo@example.com", adminId: "adm_finance", status: "active", kyc: "verified", days: 201, country: "Nigeria", phone: "+234 802 115 6673", twoFa: true },
    { key: "sarah", fullName: "Sarah Ibrahim", email: "sarah.ibrahim@example.com", adminId: "adm_finance", status: "active", kyc: "verified", days: 143, country: "Kenya", phone: "+254 712 884 201" },
    { key: "peter", fullName: "Peter Nnamdi", email: "peter.nnamdi@example.com", adminId: "adm_finance", status: "pending", kyc: "unverified", days: 6, country: "Nigeria", phone: "+234 810 220 7743" },
    { key: "linda", fullName: "Linda Okoro", email: "linda.okoro@example.com", adminId: "adm_support", status: "active", kyc: "verified", days: 189, country: "Nigeria", phone: "+234 803 442 1109" },
    { key: "james", fullName: "James Bala", email: "james.bala@example.com", adminId: "adm_support", status: "active", kyc: "verified", days: 101, country: "Nigeria", phone: "+234 806 771 0092" },
    { key: "mariam", fullName: "Mariam Idris", email: "mariam.idris@example.com", adminId: "adm_compliance", status: "active", kyc: "verified", days: 164, country: "Nigeria", phone: "+234 807 112 7740" },
    { key: "victor", fullName: "Victor Chukwu", email: "victor.chukwu@example.com", adminId: "adm_compliance", status: "active", kyc: "verified", days: 79, country: "Nigeria", phone: "+234 809 221 6631" },
    { key: "daniel", fullName: "Daniel Etim", email: "daniel.etim@example.com", adminId: "adm_super", status: "active", kyc: "verified", days: 67, country: "Nigeria", phone: "+234 802 773 1190" },
    { key: "adaeze", fullName: "Adaeze Obi", email: "adaeze.obi@example.com", adminId: "adm_super", status: "active", kyc: "verified", days: 52, country: "Nigeria", phone: "+234 705 662 4471" },
  ];

  const customers: Profile[] = custSeed.map((c, i) => ({
    id: `cus_${String(i + 1).padStart(3, "0")}`,
    role: "customer",
    fullName: c.fullName,
    email: c.email,
    phone: c.phone,
    country: c.country,
    adminId: c.adminId,
    referralCode: null,
    status: c.status,
    kycStatus: c.kyc,
    createdAt: ago(c.days),
    lastLoginAt: ago(between(0, Math.min(12, c.days))),
    twoFactorEnabled: c.twoFa ?? false,
    notificationPrefs: { ...basePrefs, productUpdates: i % 3 === 0 },
    avatarTone: i % 7,
  }));

  const cid = (key: string) => {
    const found = custSeed.findIndex((c) => c.key === key);
    return customers[found].id;
  };

  /* ---------------------------------------------------------------- */
  /* Machines                                                          */
  /* ---------------------------------------------------------------- */

  type MachineSeed = Omit<Machine, "availableCapacity" | "createdAt"> & { used: number };

  const machineSeeds: MachineSeed[] = [
    {
      id: "mac_s21", slug: "atlas-s21-pro", name: "Atlas S21 Pro", series: "Atlas Air Series",
      category: "SHA-256", algorithm: "SHA-256", coin: "BTC", supportedCoins: ["BTC"],
      hashrateValue: 234, hashrateUnit: "TH/s", powerW: 3510, efficiency: 15.0, efficiencyUnit: "J/TH",
      cooling: "Air-cooled dual fan", totalCapacity: 420, used: 234, capacityUnit: "TH/s",
      pricePerUnitDay: 0.092, estDailyPerUnitCoin: 0.00000162, minDays: 7, maxDays: 365,
      status: "active", featured: true,
      tagline: "The flagship workhorse for Bitcoin mining contracts.",
      description: "The Atlas S21 Pro is our most-deployed SHA-256 machine. It pairs high hash rate with disciplined power efficiency, making it the default choice for customers building medium- to long-term Bitcoin mining exposure.",
      features: ["234 TH/s nameplate hashrate", "15.0 J/TH efficiency", "Dual redundant PSU support", "24/7 firmware and thermal monitoring"],
      art: "air",
    },
    {
      id: "mac_hydro", slug: "atlas-hydro-h2", name: "Atlas Hydro H2", series: "Atlas Hydro Series",
      category: "Hydro", algorithm: "SHA-256", coin: "BTC", supportedCoins: ["BTC"],
      hashrateValue: 335, hashrateUnit: "TH/s", powerW: 5360, efficiency: 16.0, efficiencyUnit: "J/TH",
      cooling: "Hydro-cooled loop", totalCapacity: 600, used: 172, capacityUnit: "TH/s",
      pricePerUnitDay: 0.088, estDailyPerUnitCoin: 0.00000155, minDays: 14, maxDays: 365,
      status: "active", featured: true,
      tagline: "Hydro-cooled density for larger Bitcoin allocations.",
      description: "Deployed inside our liquid-cooled halls, the Hydro H2 sustains high hash rate across long contracts with controlled thermals and quieter operation than air-cooled fleets.",
      features: ["335 TH/s per unit", "Liquid-cooled thermal stability", "Ideal for 90-day+ contracts", "Reduced thermal throttling in ambient heat"],
      art: "hydro",
    },
    {
      id: "mac_s19k", slug: "atlas-s19k-value", name: "Atlas S19k Value", series: "Atlas Entry Series",
      category: "SHA-256", algorithm: "SHA-256", coin: "BTC", supportedCoins: ["BTC"],
      hashrateValue: 120, hashrateUnit: "TH/s", powerW: 2760, efficiency: 23.0, efficiencyUnit: "J/TH",
      cooling: "Air-cooled dual fan", totalCapacity: 280, used: 216, capacityUnit: "TH/s",
      pricePerUnitDay: 0.074, estDailyPerUnitCoin: 0.00000138, minDays: 7, maxDays: 180,
      status: "active", featured: false,
      tagline: "Lower entry price per TH/s for flexible terms.",
      description: "A proven generation of SHA-256 hardware offered at a lower entry price per TH/s. Best suited to customers testing capacity or optimising cost per hash over shorter terms.",
      features: ["120 TH/s nameplate hashrate", "Low entry price per TH/s", "Short minimum duration", "Shared-shift monitoring and alarms"],
      art: "air",
    },
    {
      id: "mac_immersion", slug: "atlas-immersion-i4", name: "Atlas Immersion I4", series: "Atlas Immersion Series",
      category: "Immersion", algorithm: "SHA-256", coin: "BTC", supportedCoins: ["BTC"],
      hashrateValue: 280, hashrateUnit: "TH/s", powerW: 4480, efficiency: 16.0, efficiencyUnit: "J/TH",
      cooling: "Dielectric immersion", totalCapacity: 500, used: 185, capacityUnit: "TH/s",
      pricePerUnitDay: 0.086, estDailyPerUnitCoin: 0.00000152, minDays: 14, maxDays: 365,
      status: "active", featured: true,
      tagline: "Immersion-cooled capacity for steady uptime.",
      description: "Immersion-cooled units run inside sealed dielectric tanks with independent telemetry. They are a strong fit for long-duration contracts where thermal headroom matters.",
      features: ["280 TH/s per unit", "Full immersion thermal control", "Independent tank telemetry", "Premium uptime profile"],
      art: "rack",
    },
    {
      id: "mac_mini", slug: "core-mini-c1", name: "Core Mini C1", series: "Core Home Series",
      category: "SHA-256", algorithm: "SHA-256", coin: "BTC", supportedCoins: ["BTC"],
      hashrateValue: 12, hashrateUnit: "TH/s", powerW: 310, efficiency: 25.8, efficiencyUnit: "J/TH",
      cooling: "Air-cooled compact", totalCapacity: 96, used: 24, capacityUnit: "TH/s",
      pricePerUnitDay: 0.062, estDailyPerUnitCoin: 0.00000112, minDays: 30, maxDays: 180,
      status: "active", featured: false,
      tagline: "Small-ticket capacity for first-time customers.",
      description: "A compact SHA-256 line with smaller capacity units, making it easy to start with a modest allocation and scale up as you learn the platform.",
      features: ["12 TH/s per unit", "Low minimum ticket", "Great for first contracts", "Same managed hosting as flagship fleets"],
      art: "compact",
    },
    {
      id: "mac_scrypt", slug: "nova-scrypt-l9", name: "Nova Scrypt L9", series: "Nova Altcoin Series",
      category: "Scrypt", algorithm: "Scrypt", coin: "LTC", supportedCoins: ["LTC", "DOGE"],
      hashrateValue: 16.2, hashrateUnit: "GH/s", powerW: 3360, efficiency: 0.21, efficiencyUnit: "J/MH",
      cooling: "Air-cooled dual fan", totalCapacity: 26, used: 11.5, capacityUnit: "GH/s",
      pricePerUnitDay: 0.126, estDailyPerUnitCoin: 0.00205, minDays: 14, maxDays: 180,
      status: "active", featured: true,
      tagline: "Scrypt capacity settled in Litecoin, mining merge-friendly altcoins.",
      description: "Nova L9 units provide Scrypt hash power for altcoin exposure. Contracts are denominated in GH/s and outputs are tracked in LTC with DOGE merge-mining support.",
      features: ["16.2 GH/s per unit", "LTC output with DOGE merge support", "Higher revenue-per-hash profile", "Air-cooled managed hosting"],
      art: "air",
    },
    {
      id: "mac_kaspa", slug: "kaspa-ks7", name: "Kaspa KS7", series: "Kaspa Series",
      category: "kHeavyHash", algorithm: "kHeavyHash", coin: "KAS", supportedCoins: ["KAS"],
      hashrateValue: 40, hashrateUnit: "TH/s", powerW: 3400, efficiency: 85.0, efficiencyUnit: "J/TH",
      cooling: "Air-cooled dual fan", totalCapacity: 60, used: 16, capacityUnit: "TH/s",
      pricePerUnitDay: 3.1, estDailyPerUnitCoin: 42, minDays: 7, maxDays: 180,
      status: "active", featured: true,
      tagline: "High-throughput kHeavyHash capacity for Kaspa.",
      description: "KS7 machines mine KAS on the kHeavyHash algorithm with fast block times. Output estimates are more sensitive to network hashrate growth, so review the risk disclosure carefully.",
      features: ["40 TH/s per unit", "kHeavyHash algorithm", "KAS settlement", "Short minimum contract"],
      art: "air",
    },
    {
      id: "mac_etc", slug: "etchash-e9-pro", name: "Etchash E9 Pro", series: "Etchash Series",
      category: "Etchash", algorithm: "Etchash", coin: "ETC", supportedCoins: ["ETC"],
      hashrateValue: 11, hashrateUnit: "GH/s", powerW: 3000, efficiency: 0.27, efficiencyUnit: "J/MH",
      cooling: "Air-cooled dual fan", totalCapacity: 24, used: 3, capacityUnit: "GH/s",
      pricePerUnitDay: 0.18, estDailyPerUnitCoin: 0.011, minDays: 14, maxDays: 180,
      status: "maintenance", featured: false,
      tagline: "Etchash capacity — currently in scheduled maintenance.",
      description: "E9 Pro units provide Etchash hash power for Ethereum Classic contracts. This line is undergoing scheduled maintenance; new rentals reopen once the availability check completes.",
      features: ["11 GH/s per unit", "Etchash algorithm", "ETC settlement", "Maintenance window: Tuesdays UTC"],
      art: "air",
    },
  ];

  const machines: Machine[] = machineSeeds.map(({ used, ...m }, i) => ({
    ...m,
    availableCapacity: round(Math.max(0, m.totalCapacity - used), 2),
    createdAt: ago(400 - i * 12),
  }));

  const machineBySlug = (slug: string) => machines.find((m) => m.slug === slug)!;

  /* ---------------------------------------------------------------- */
  /* Contracts + mining records                                        */
  /* ---------------------------------------------------------------- */

  const contracts: Contract[] = [];
  const mining: MiningRecord[] = [];
  let contractSeq = 1;

  const activity: ActivityEvent[] = [];
  let eventSeq = 100000;
  const pushEvent = (e: Omit<ActivityEvent, "id">) => {
    activity.push({ ...e, id: `EVT-${eventSeq++}` });
  };

  const transactions: Transaction[] = [];
  let txSeq = 1;
  const pushTx = (t: Omit<Transaction, "id">) => {
    transactions.push({ ...t, id: `txn_${String(txSeq++).padStart(4, "0")}` });
  };

  type ActiveSpec = {
    slug: string; cust: string; capacity: number; duration: number; started: number; perf: number;
  };

  const activeSpecs: ActiveSpec[] = [
    { slug: "atlas-s21-pro", cust: "amara", capacity: 60, duration: 180, started: 46, perf: 1.02 },
    { slug: "atlas-s21-pro", cust: "emeka", capacity: 24, duration: 90, started: 22, perf: 0.97 },
    { slug: "atlas-s21-pro", cust: "fatima", capacity: 50, duration: 120, started: 64, perf: 1.01 },
    { slug: "atlas-s21-pro", cust: "chioma", capacity: 40, duration: 365, started: 100, perf: 0.99 },
    { slug: "atlas-s21-pro", cust: "michael", capacity: 60, duration: 90, started: 12, perf: 0.95 },

    { slug: "atlas-hydro-h2", cust: "ngozi", capacity: 35, duration: 180, started: 58, perf: 1.03 },
    { slug: "atlas-hydro-h2", cust: "ibrahim", capacity: 42, duration: 120, started: 33, perf: 0.98 },
    { slug: "atlas-hydro-h2", cust: "sarah", capacity: 25, duration: 90, started: 12, perf: 1.0 },
    { slug: "atlas-hydro-h2", cust: "kelechi", capacity: 40, duration: 365, started: 140, perf: 1.01 },
    { slug: "atlas-hydro-h2", cust: "linda", capacity: 30, duration: 60, started: 20, perf: 0.96 },

    { slug: "atlas-s19k-value", cust: "david", capacity: 48, duration: 90, started: 40, perf: 0.94 },
    { slug: "atlas-s19k-value", cust: "blessing", capacity: 36, duration: 90, started: 15, perf: 0.98 },
    { slug: "atlas-s19k-value", cust: "halima", capacity: 42, duration: 120, started: 52, perf: 1.0 },
    { slug: "atlas-s19k-value", cust: "james", capacity: 30, duration: 60, started: 8, perf: 0.97 },
    { slug: "atlas-s19k-value", cust: "mariam", capacity: 60, duration: 180, started: 71, perf: 1.01 },

    { slug: "atlas-immersion-i4", cust: "amara", capacity: 50, duration: 180, started: 30, perf: 1.01 },
    { slug: "atlas-immersion-i4", cust: "fatima", capacity: 45, duration: 90, started: 12, perf: 0.99 },
    { slug: "atlas-immersion-i4", cust: "yakubu", capacity: 40, duration: 120, started: 45, perf: 1.0 },
    { slug: "atlas-immersion-i4", cust: "victor", capacity: 25, duration: 60, started: 20, perf: 0.97 },
    { slug: "atlas-immersion-i4", cust: "daniel", capacity: 25, duration: 180, started: 60, perf: 1.02 },

    { slug: "core-mini-c1", cust: "tobi", capacity: 10, duration: 90, started: 25, perf: 0.95 },
    { slug: "core-mini-c1", cust: "rita", capacity: 6, duration: 60, started: 10, perf: 0.98 },
    { slug: "core-mini-c1", cust: "peter", capacity: 4, duration: 30, started: 5, perf: 1.0 },
    { slug: "core-mini-c1", cust: "adaeze", capacity: 4, duration: 90, started: 15, perf: 1.01 },

    { slug: "nova-scrypt-l9", cust: "emeka", capacity: 4.5, duration: 90, started: 20, perf: 0.97 },
    { slug: "nova-scrypt-l9", cust: "chioma", capacity: 3, duration: 60, started: 8, perf: 1.0 },
    { slug: "nova-scrypt-l9", cust: "michael", capacity: 4, duration: 120, started: 33, perf: 0.99 },

    { slug: "kaspa-ks7", cust: "amara", capacity: 6, duration: 90, started: 18, perf: 1.02 },
    { slug: "kaspa-ks7", cust: "ibrahim", capacity: 6, duration: 60, started: 9, perf: 0.96 },
    { slug: "kaspa-ks7", cust: "linda", capacity: 4, duration: 90, started: 24, perf: 1.0 },

    { slug: "etchash-e9-pro", cust: "samuel", capacity: 2, duration: 120, started: 44, perf: 0.93 },
    { slug: "etchash-e9-pro", cust: "ngozi", capacity: 1, duration: 60, started: 17, perf: 0.95 },
  ];

  const customerById = (id: string) => customers.find((c) => c.id === id)!;

  function addContract(
    machine: Machine,
    userId: string,
    capacity: number,
    duration: number,
    startDate: Date,
    status: ContractStatus,
    perf: number,
    opts?: { recordDays?: number; log?: boolean; pending?: boolean },
  ) {
    const price = machine.pricePerUnitDay;
    const rental = round(capacity * price * duration, 2);
    const fee = round(rental * (settings.rental.serviceFeePct / 100), 2);
    const total = round(rental + fee, 2);
    const end = new Date(startDate.getTime() + duration * DAY);
    const elapsedMs = Math.max(0, Math.min(Date.now() - startDate.getTime(), duration * DAY));
    const elapsedDays = Math.floor(elapsedMs / DAY);
    const remainingDays = Math.max(0, duration - elapsedDays);
    const code = `MC-CT-${startDate.getUTCFullYear()}-${String(contractSeq++).padStart(4, "0")}`;
    const id = `ctr_${String(contractSeq).padStart(3, "0")}`;

    let accumulatedCoin = 0;
    const recordDays =
      opts?.recordDays ?? (status === "active" ? Math.min(elapsedDays, 150) : status === "completed" || status === "expired" ? Math.min(duration, 60) : 0);

    if (recordDays > 0 && (status === "active" || status === "completed" || status === "expired")) {
      for (let d = recordDays; d >= 1; d--) {
        const day = new Date(Date.now() - d * DAY);
        if (day.getTime() < startDate.getTime() || day.getTime() > end.getTime()) continue;
        const noise = 1 + (rand() - 0.5) * 0.1;
        const amount = capacity * machine.estDailyPerUnitCoin * perf * noise;
        accumulatedCoin += amount;
        const isoDay = day.toISOString().slice(0, 10);
        mining.push({
          id: `mng_${mining.length + 1}`,
          contractId: id,
          userId,
          date: isoDay,
          coin: machine.coin,
          amount: round(amount, 8),
          usdValue: round(amount * coinPrice[machine.coin], 2),
        });
      }
    }
    accumulatedCoin = round(accumulatedCoin, 8);

    const contract: Contract = {
      id,
      code,
      userId,
      machineId: machine.id,
      machineName: machine.name,
      coin: machine.coin,
      capacity,
      capacityUnit: machine.capacityUnit,
      durationDays: duration,
      pricePerUnitDay: price,
      totalCost: total,
      serviceFee: fee,
      startDate: startDate.toISOString(),
      endDate: end.toISOString(),
      status,
      accumulatedCoin,
      accumulatedUsd: round(accumulatedCoin * coinPrice[machine.coin], 2),
      createdAt: startDate.toISOString(),
      payoutFrequency: settings.mining.payoutFrequency,
      lockedRemaining: status === "active" ? round(total * (remainingDays / duration), 2) : 0,
    };
    contracts.push(contract);

    // Rental transaction
    pushTx({
      ref: `TX-R${String(contractSeq).padStart(5, "0")}`,
      userId,
      type: "rental",
      coin: "USD",
      amount: total,
      usdValue: total,
      status: status === "pending" ? "pending" : status === "cancelled" ? "rejected" : "completed",
      createdAt: startDate.toISOString(),
      description: `${machine.name} · ${capacity} ${machine.capacityUnit} × ${duration} days`,
      relatedRef: code,
    });

    // Weekly mining reward transactions for active/completed contracts
    if (accumulatedCoin > 0) {
      const weeks = Math.max(1, Math.floor(recordDays / 7));
      const perWeek = accumulatedCoin / weeks;
      for (let w = 0; w < weeks; w++) {
        const when = new Date(Date.now() - (recordDays - w * 7) * DAY);
        if (when.getTime() < startDate.getTime()) continue;
        pushTx({
          ref: `TX-M${String(txSeq).padStart(5, "0")}`,
          userId,
          type: "mining_reward",
          coin: machine.coin,
          amount: round(perWeek, 8),
          usdValue: round(perWeek * coinPrice[machine.coin], 2),
          status: "completed",
          createdAt: when.toISOString(),
          description: `Mining output · ${machine.name} · weekly credit`,
          relatedRef: code,
        });
      }
    }

    const cust = customerById(userId);
    if (opts?.log !== false && (status === "active" || opts?.pending)) {
      pushEvent({
        userId,
        actorName: cust.fullName,
        actorType: "customer",
        category: "rental",
        action: status === "pending" ? "Rental checkout initiated" : "Mining contract activated",
        description:
          status === "pending"
            ? `Started checkout for ${machine.name} · ${capacity} ${machine.capacityUnit} · ${duration} days.`
            : `Rented ${capacity} ${machine.capacityUnit} on ${machine.name} for ${duration} days (${code}).`,
        ip: `105.112.${int(1, 240)}.${int(2, 250)}`,
        device: pick(["Desktop", "Mobile", "Tablet"]),
        browser: pick(["Chrome 131", "Safari 18", "Edge 131"]),
        sessionId: `sess_${hex(10)}`,
        relatedRef: code,
        result: "success",
        createdAt: startDate.toISOString(),
      });
    }

    return contract;
  }

  // Active contracts (capacity already reserved in machine.availableCapacity)
  for (const spec of activeSpecs) {
    const machine = machineBySlug(spec.slug);
    const start = new Date(now.getTime() - spec.started * DAY - int(1, 9) * 3_600_000);
    addContract(machine, cid(spec.cust), spec.capacity, spec.duration, start, "active", spec.perf);
  }

  // Historical contracts
  const history: Array<{
    slug: string; cust: string; capacity: number; duration: number; endedDaysAgo: number; status: ContractStatus; perf: number;
  }> = [
    { slug: "atlas-s21-pro", cust: "amara", capacity: 40, duration: 90, endedDaysAgo: 38, status: "completed", perf: 1.0 },
    { slug: "atlas-s21-pro", cust: "amara", capacity: 25, duration: 30, endedDaysAgo: 120, status: "completed", perf: 0.96 },
    { slug: "atlas-hydro-h2", cust: "kelechi", capacity: 30, duration: 90, endedDaysAgo: 52, status: "completed", perf: 1.02 },
    { slug: "atlas-s19k-value", cust: "emeka", capacity: 20, duration: 60, endedDaysAgo: 76, status: "completed", perf: 0.95 },
    { slug: "nova-scrypt-l9", cust: "chioma", capacity: 2.5, duration: 60, endedDaysAgo: 33, status: "completed", perf: 0.99 },
    { slug: "kaspa-ks7", cust: "ibrahim", capacity: 5, duration: 60, endedDaysAgo: 110, status: "completed", perf: 1.01 },
    { slug: "atlas-immersion-i4", cust: "victor", capacity: 20, duration: 90, endedDaysAgo: 61, status: "completed", perf: 1.0 },
    { slug: "core-mini-c1", cust: "tobi", capacity: 6, duration: 30, endedDaysAgo: 20, status: "completed", perf: 0.97 },
    { slug: "atlas-s21-pro", cust: "michael", capacity: 30, duration: 60, endedDaysAgo: 145, status: "expired", perf: 0.98 },
    { slug: "atlas-s19k-value", cust: "halima", capacity: 25, duration: 90, endedDaysAgo: 170, status: "expired", perf: 0.96 },
    { slug: "nova-scrypt-l9", cust: "michael", capacity: 3, duration: 60, endedDaysAgo: 198, status: "expired", perf: 1.0 },
    { slug: "kaspa-ks7", cust: "linda", capacity: 3, duration: 30, endedDaysAgo: 132, status: "expired", perf: 0.99 },
    { slug: "atlas-s21-pro", cust: "olumide", capacity: 35, duration: 120, endedDaysAgo: 28, status: "cancelled", perf: 0.9 },
    { slug: "atlas-hydro-h2", cust: "aisha", capacity: 40, duration: 90, endedDaysAgo: 14, status: "cancelled", perf: 0.92 },
  ];
  for (const h of history) {
    const machine = machineBySlug(h.slug);
    const start = new Date(now.getTime() - (h.endedDaysAgo + h.duration) * DAY);
    addContract(machine, cid(h.cust), h.capacity, h.duration, start, h.status, h.perf, {
      recordDays: h.status === "cancelled" ? 0 : Math.min(h.duration, 45),
      log: false,
    });
  }

  // Pending contracts (awaiting activation)
  addContract(machineBySlug("atlas-immersion-i4"), cid("fatima"), 20, 90, new Date(now.getTime() - 0.2 * DAY), "pending", 1.0, { pending: true, recordDays: 0 });
  addContract(machineBySlug("atlas-s21-pro"), cid("chioma"), 15, 60, new Date(now.getTime() - 0.05 * DAY), "pending", 1.0, { pending: true, recordDays: 0 });

  /* ---------------------------------------------------------------- */
  /* Wallets                                                           */
  /* ---------------------------------------------------------------- */

  const wallets: Wallet[] = customers.map((c) => {
    const userContracts = contracts.filter((k) => k.userId === c.id && (k.status === "active" || k.status === "completed"));
    const minedByCoin: Partial<Record<CoinSymbol, number>> = {};
    for (const k of userContracts) {
      minedByCoin[k.coin] = (minedByCoin[k.coin] ?? 0) + k.accumulatedCoin;
    }
    const lockedUsd = round(
      contracts.filter((k) => k.userId === c.id && k.status === "active").reduce((s, k) => s + k.lockedRemaining, 0),
      2,
    );
    const baseUsd =
      c.email === "customer@minecore.io" ? 2450 : c.status === "suspended" ? between(60, 300) : between(180, 4200);

    const mk = (coin: CoinSymbol, available: number, locked = 0): AssetBalance => ({ coin, available: round(available, 8), locked: round(locked, 8) });

    const assets: AssetBalance[] = [
      mk("USD", baseUsd, lockedUsd),
      mk("USDT", pick([0, 0, 250, 600, 1200, 3400]) * (c.status === "active" ? 1 : 0)),
      mk("USDC", pick([0, 0, 150, 800, 1500]) * (c.status === "active" ? 1 : 0)),
      mk("BTC", (minedByCoin.BTC ?? 0) + (cid("amara") === c.id ? 0.0042 : 0)),
      mk("ETH", pick([0, 0, 0.04, 0.12, 0.35])),
      mk("LTC", minedByCoin.LTC ?? 0),
      mk("KAS", minedByCoin.KAS ?? 0),
      mk("ETC", minedByCoin.ETC ?? 0),
      mk("BNB", pick([0, 0, 0.15, 0.6])),
      mk("DOGE", pick([0, 0, 120, 450])),
    ];
    return { userId: c.id, assets };
  });

  /* ---------------------------------------------------------------- */
  /* Deposits                                                          */
  /* ---------------------------------------------------------------- */

  const deposits: Deposit[] = [];
  let depositSeq = 1;

  const pushDeposit = (d: Omit<Deposit, "id" | "ref">) => {
    deposits.push({ ...d, id: `dep_${String(depositSeq).padStart(3, "0")}`, ref: `DEP-${String(8400 + depositSeq).padStart(6, "0")}` });
    depositSeq++;
  };

  const makDeposit = (
    userId: string,
    method: "crypto" | "bank",
    asset: CoinSymbol,
    amount: number,
    status: Deposit["status"],
    daysAgo: number,
    opts?: { network?: string; confirmations?: number; required?: number; proof?: string; adminId?: string },
  ) => {
    const created = new Date(now.getTime() - daysAgo * DAY);
    const reviewed = status === "pending" ? null : new Date(created.getTime() + between(2, 30) * 3_600_000);
    pushDeposit({
      userId,
      method,
      asset,
      network: method === "crypto" ? (opts?.network ?? COINS[asset].network) : null,
      amount,
      usdValue: round(amount * coinPrice[asset], 2),
      status,
      address: method === "crypto" ? settings.networks.find((n) => n.coin === asset)?.depositAddress ?? null : null,
      txHash: method === "crypto" && status !== "failed" && status !== "pending" ? `0x${hex(40)}` : method === "crypto" && rand() > 0.5 ? `${hex(64)}` : null,
      confirmations: status === "confirmed" ? (opts?.required ?? 6) : opts?.confirmations ?? (status === "processing" ? 2 : 0),
      requiredConfirmations: opts?.required ?? 6,
      bankName: method === "bank" ? "Zenith Trust Bank" : null,
      bankReference: method === "bank" ? `MCB-${hex(6).toUpperCase()}` : null,
      proofName: opts?.proof ?? (method === "bank" && (status === "pending" || status === "processing" || status === "confirmed") ? "transfer-receipt.pdf" : null),
      createdAt: created.toISOString(),
      reviewedAt: reviewed ? reviewed.toISOString() : null,
      reviewedBy: reviewed ? (opts?.adminId ?? (rand() > 0.4 ? admins[3].id : "adm_super")) : null,
      adminId: customerById(userId).adminId,
    });

    if (status === "confirmed") {
      pushTx({
        ref: `TX-D${String(txSeq).padStart(5, "0")}`,
        userId,
        type: "deposit",
        coin: asset,
        amount,
        usdValue: round(amount * coinPrice[asset], 2),
        status: "completed",
        createdAt: created.toISOString(),
        description: method === "crypto" ? `${COINS[asset].name} deposit · ${opts?.network ?? COINS[asset].network}` : "Bank transfer deposit",
        relatedRef: `DEP-${String(8400 + depositSeq - 1).padStart(6, "0")}`,
      });
    }
    pushEvent({
      userId,
      actorName: customerById(userId).fullName,
      actorType: "customer",
      category: "deposit",
      action: status === "confirmed" ? "Deposit confirmed" : status === "pending" ? "Deposit initiated" : `Deposit ${status.replace(/_/g, " ")}`,
      description: `${method === "crypto" ? "Crypto" : "Bank"} deposit of ${amount} ${asset} (${round(amount * coinPrice[asset], 2)} USD).`,
      ip: `105.112.${int(1, 240)}.${int(2, 250)}`,
      device: pick(["Mobile", "Desktop", "Tablet"]),
      browser: pick(["Chrome 131", "Safari 18", "Samsung Internet 27"]),
      sessionId: `sess_${hex(10)}`,
      relatedRef: `DEP-${String(8400 + depositSeq - 1).padStart(6, "0")}`,
      result: status === "rejected" || status === "failed" ? "failed" : "success",
      createdAt: created.toISOString(),
    });
  };

  // Amara's history
  makDeposit(cid("amara"), "crypto", "BTC", 0.015, "confirmed", 12, { network: "Bitcoin", required: 2 });
  makDeposit(cid("amara"), "bank", "USD", 2000, "confirmed", 25, { proof: "zenith-transfer-0921.pdf" });
  makDeposit(cid("amara"), "bank", "USD", 750, "pending", 1, { proof: "bank-receipt-1220.jpg", adminId: "adm_tunde" });
  // Other pending deposits under Tunde's book (so admin sees queue)
  makDeposit(cid("emeka"), "crypto", "USDT", 1200, "pending", 0.4, { network: "Tron (TRC-20)" });
  makDeposit(cid("ngozi"), "crypto", "USDC", 900, "processing", 0.8, { network: "Ethereum (ERC-20)", confirmations: 3, required: 6 });
  makDeposit(cid("fatima"), "bank", "USD", 1500, "processing", 1.5, { proof: "bank-draft-4412.pdf" });
  makDeposit(cid("tobi"), "crypto", "BTC", 0.004, "pending", 0.1, { network: "Bitcoin", required: 2 });
  // Confirmed deposits across books
  makDeposit(cid("emeka"), "crypto", "USDT", 2500, "confirmed", 20, { network: "Tron (TRC-20)", required: 6 });
  makDeposit(cid("fatima"), "bank", "USD", 3200, "confirmed", 34, { proof: "bank-receipt-22.pdf" });
  makDeposit(cid("ngozi"), "crypto", "BTC", 0.008, "confirmed", 42, { required: 2 });
  makDeposit(cid("david"), "crypto", "USDT", 600, "confirmed", 9, { required: 6 });
  makDeposit(cid("chioma"), "crypto", "USDC", 2000, "confirmed", 16, { required: 6 });
  makDeposit(cid("ibrahim"), "crypto", "KAS", 5200, "confirmed", 22, { required: 12 });
  makDeposit(cid("kelechi"), "bank", "USD", 3500, "confirmed", 40);
  makDeposit(cid("halima"), "crypto", "BTC", 0.012, "confirmed", 28, { required: 2 });
  makDeposit(cid("blessing"), "crypto", "USDT", 450, "confirmed", 11, { required: 6 });
  makDeposit(cid("yakubu"), "bank", "USD", 1000, "confirmed", 17);
  makDeposit(cid("michael"), "crypto", "USDT", 5000, "confirmed", 27, { required: 6 });
  makDeposit(cid("sarah"), "crypto", "BTC", 0.02, "confirmed", 31, { required: 2 });
  makDeposit(cid("linda"), "crypto", "KAS", 3000, "confirmed", 8, { required: 12 });
  makDeposit(cid("james"), "bank", "USD", 800, "confirmed", 6);
  makDeposit(cid("mariam"), "crypto", "USDT", 1500, "confirmed", 19, { required: 6 });
  makDeposit(cid("daniel"), "crypto", "USDC", 1100, "confirmed", 14, { required: 6 });
  // Failed / rejected
  makDeposit(cid("samuel"), "crypto", "USDT", 300, "failed", 6, { network: "Tron (TRC-20)", confirmations: 0, required: 6 });
  makDeposit(cid("aisha"), "bank", "USD", 900, "rejected", 8, { proof: "unclear-receipt.png", adminId: "adm_super" });
  makDeposit(cid("rita"), "crypto", "LTC", 12, "rejected", 3, { network: "Litecoin", confirmations: 1, required: 3 });
  makDeposit(cid("peter"), "bank", "USD", 260, "pending", 2.2, { proof: "receipt-260.png" });
  makDeposit(cid("chioma"), "bank", "USD", 1800, "pending", 0.6, { proof: "transfer-chioma.pdf" });

  /* ---------------------------------------------------------------- */
  /* Withdrawals                                                       */
  /* ---------------------------------------------------------------- */

  const withdrawals: Withdrawal[] = [];
  let wdSeq = 1;
  const pushWithdrawal = (w: Omit<Withdrawal, "id" | "ref">) => {
    withdrawals.push({ ...w, id: `wdr_${String(wdSeq).padStart(3, "0")}`, ref: `WDR-${String(5300 + wdSeq).padStart(6, "0")}` });
    wdSeq++;
  };

  const makeWithdrawal = (
    userId: string,
    method: "crypto" | "bank",
    asset: CoinSymbol,
    amount: number,
    status: Withdrawal["status"],
    daysAgo: number,
    opts?: { network?: string; destination?: string; payoutRef?: string; rejection?: string; twoFa?: boolean },
  ) => {
    const fee =
      method === "bank"
        ? settings.withdraw.bankFeeFlat
        : round(Math.max(amount * (settings.withdraw.cryptoFeePct / 100), 0.0001), 6);
    const created = new Date(now.getTime() - daysAgo * DAY);
    const updated = new Date(created.getTime() + between(1, 14) * 3_600_000);
    pushWithdrawal({
      userId,
      method,
      asset,
      network: method === "crypto" ? (opts?.network ?? COINS[asset].network) : null,
      amount,
      fee,
      netAmount: round(amount - fee, 8),
      usdValue: round(amount * coinPrice[asset], 2),
      destination:
        method === "bank"
          ? opts?.destination ?? "Zenith Trust Bank •••• 4471"
          : opts?.destination ?? addr(asset === "BTC" ? "bc1q" : "T", 30),
      status,
      twoFactorVerified: opts?.twoFa ?? true,
      payoutRef: status === "completed" ? opts?.payoutRef ?? `PAY-${hex(8).toUpperCase()}` : null,
      rejectionReason: status === "rejected" ? opts?.rejection ?? "Destination details could not be verified." : null,
      createdAt: created.toISOString(),
      updatedAt: updated.toISOString(),
      reviewedBy: status === "pending" ? null : status === "rejected" ? "adm_finance" : "adm_finance",
      adminId: customerById(userId).adminId,
    });
    pushEvent({
      userId,
      actorName: customerById(userId).fullName,
      actorType: "customer",
      category: "withdrawal",
      action: status === "pending" ? "Withdrawal requested" : status === "completed" ? "Withdrawal completed" : `Withdrawal ${status.replace(/_/g, " ")}`,
      description: `${method === "crypto" ? "Crypto" : "Bank"} withdrawal of ${amount} ${asset} (${round(amount * coinPrice[asset], 2)} USD) to ${method === "bank" ? "saved bank account" : "external wallet"}.`,
      ip: `105.112.${int(1, 240)}.${int(2, 250)}`,
      device: pick(["Mobile", "Desktop"]),
      browser: pick(["Chrome 131", "Safari 18"]),
      sessionId: `sess_${hex(10)}`,
      relatedRef: `WDR-${String(5300 + wdSeq - 1).padStart(6, "0")}`,
      result: status === "rejected" ? "failed" : "success",
      createdAt: created.toISOString(),
    });
  };

  // Pending — finance queue
  makeWithdrawal(cid("amara"), "bank", "USD", 450, "pending", 0.8, { destination: "Zenith Trust Bank •••• 4821" });
  makeWithdrawal(cid("emeka"), "crypto", "USDT", 800, "pending", 0.3, { network: "Tron (TRC-20)", destination: "TQm5xR2vLp9Nw4Sd6Hj8Kb3Yt5Rc1Za" });
  makeWithdrawal(cid("chioma"), "crypto", "BTC", 0.006, "pending", 0.5, { network: "Bitcoin", destination: "bc1qmc8x2v5n7s4f9d2h6w3r8t1y5p0c4z7" });
  makeWithdrawal(cid("fatima"), "crypto", "USDC", 300, "verification_required", 1.2, { network: "Ethereum (ERC-20)", destination: "0xMc71a9C3e8B1d4F7c0A3e6B9d2C5f8A1e4B7c0D" });
  // Processing
  makeWithdrawal(cid("ngozi"), "crypto", "BTC", 0.003, "processing", 1.4, { network: "Bitcoin" });
  makeWithdrawal(cid("michael"), "bank", "USD", 1200, "processing", 2.1, { destination: "UBA •••• 7702" });
  // Completed
  makeWithdrawal(cid("amara"), "crypto", "USDT", 300, "completed", 10, { network: "Tron (TRC-20)", destination: "TQm7kR2vLp9Nw4Sd6Hj8Kb3Yt5Rc9Za" });
  makeWithdrawal(cid("kelechi"), "crypto", "BTC", 0.008, "completed", 22, { network: "Bitcoin" });
  makeWithdrawal(cid("halima"), "bank", "USD", 500, "completed", 16, { destination: "Access Bank •••• 2290" });
  makeWithdrawal(cid("sarah"), "crypto", "USDT", 1500, "completed", 13, { network: "Tron (TRC-20)" });
  makeWithdrawal(cid("ibrahim"), "crypto", "KAS", 2000, "completed", 9, { network: "Kaspa" });
  makeWithdrawal(cid("linda"), "bank", "USD", 260, "completed", 6, { destination: "GTBank •••• 1187" });
  makeWithdrawal(cid("yakubu"), "crypto", "USDT", 600, "completed", 5, { network: "Tron (TRC-20)" });
  // Rejected
  makeWithdrawal(cid("david"), "crypto", "USDT", 450, "rejected", 7, { network: "Tron (TRC-20)", rejection: "Destination address is on a different network than selected." });
  makeWithdrawal(cid("samuel"), "bank", "USD", 150, "rejected", 4, { rejection: "Account is restricted pending verification. Contact support." });
  makeWithdrawal(cid("james"), "crypto", "USDT", 250, "completed", 3, { network: "Tron (TRC-20)" });

  /* ---------------------------------------------------------------- */
  /* Tickets                                                           */
  /* ---------------------------------------------------------------- */

  const tickets: SupportTicket[] = [];
  let ticketSeq = 1;
  const msg = (authorType: TicketMessage["authorType"], authorName: string, body: string, daysAgo: number): TicketMessage => ({
    id: `msg_${hex(8)}`,
    authorType,
    authorName,
    body,
    createdAt: ago(daysAgo),
  });
  const makeTicket = (
    userId: string,
    subject: string,
    category: string,
    priority: SupportTicket["priority"],
    status: SupportTicket["status"],
    createdDaysAgo: number,
    messages: TicketMessage[],
  ) => {
    const t: SupportTicket = {
      id: `tkt_${String(ticketSeq).padStart(3, "0")}`,
      ref: `TKT-${String(2100 + ticketSeq).padStart(5, "0")}`,
      userId,
      subject,
      category,
      priority,
      status,
      messages,
      createdAt: ago(createdDaysAgo),
      updatedAt: messages[messages.length - 1]?.createdAt ?? ago(createdDaysAgo),
    };
    ticketSeq++;
    tickets.push(t);
    pushEvent({
      userId,
      actorName: customerById(userId).fullName,
      actorType: "customer",
      category: "support",
      action: "Support ticket created",
      description: `Opened ticket ${t.ref}: ${subject}`,
      ip: `105.112.${int(1, 240)}.${int(2, 250)}`,
      device: "Mobile",
      browser: "Chrome 131",
      sessionId: `sess_${hex(10)}`,
      relatedRef: t.ref,
      result: "success",
      createdAt: ago(createdDaysAgo),
    });
    return t;
  };

  makeTicket(cid("amara"), "Withdrawal still pending after 24 hours", "Withdrawals", "high", "open", 0.7, [
    msg("customer", "Amara Johnson", "Hi, I requested a bank withdrawal of $450 yesterday and it still shows pending. My contract payouts are fine — is there anything else you need from me to complete the review?", 0.7),
    msg("system", "MineCore", "Ticket received. A support specialist has been assigned. Typical first response time is under 4 hours.", 0.7),
  ]);
  makeTicket(cid("amara"), "How do I enable two-factor authentication?", "Account & Security", "medium", "resolved", 34, [
    msg("customer", "Amara Johnson", "I want to add an extra layer of security before increasing my mining allocation. How do I turn on 2FA?", 34),
    msg("admin", "Ifeoma Eze · Customer Support", "Open Profile & Settings → Security, then toggle Two-factor authentication on. You will receive a 6-digit code each time you sign in from a new device.", 33.9),
    msg("customer", "Amara Johnson", "Done — enabled. Thank you!", 33.6),
  ]);
  makeTicket(cid("emeka"), "USDT deposit not credited yet", "Deposits", "high", "open", 0.4, [
    msg("customer", "Emeka Okafor", "I sent 1,200 USDT on Tron about 10 hours ago. The deposit shows pending with no confirmations yet. TxID starts 0x9f3c…", 0.4),
  ]);
  makeTicket(cid("fatima"), "Can I extend my contract duration?", "Mining Contracts", "medium", "pending", 1.6, [
    msg("customer", "Fatima Yusuf", "I have an active Atlas S21 Pro contract on a 120-day term. Can I extend it to 180 days at the same rate?", 1.6),
    msg("admin", "Ifeoma Eze · Customer Support", "We have asked our operations desk to check availability on the same machine line. We will update you within one business day.", 1.2),
  ]);
  makeTicket(cid("chioma"), "KYC verification timeline", "Verification", "low", "resolved", 12, [
    msg("customer", "Chioma Nwankwo", "I submitted my verification documents three days ago. How long does review usually take?", 12),
    msg("admin", "Ifeoma Eze · Customer Support", "Verification reviews are typically completed within 2 business days. Your account was approved this morning — you are all set.", 11.4),
  ]);
  makeTicket(cid("michael"), "Bank deposit missing from wallet", "Deposits", "urgent", "open", 0.9, [
    msg("customer", "Michael Adebayo", "I transferred $5,000 to the Zenith Trust account this morning using my reference. The deposit is not showing on my wallet yet.", 0.9),
    msg("system", "MineCore", "Escalated to the finance desk because an urgent priority ticket was raised.", 0.88),
  ]);
  makeTicket(cid("linda"), "Cannot log in on new phone", "Account & Security", "medium", "pending", 2.2, [
    msg("customer", "Linda Okoro", "I switched phones and the login code is not arriving by email. I can still access on my laptop.", 2.2),
    msg("admin", "Ifeoma Eze · Customer Support", "We have triggered a security review on the new device. Please confirm the last login location you recognise from your login history.", 2),
  ]);
  makeTicket(cid("ibrahim"), "Mining output lower than estimate", "Mining Performance", "medium", "resolved", 8, [
    msg("customer", "Ibrahim Musa", "My Kaspa contract shows about 7% less than the estimate over the last week. Is the machine offline?", 8),
    msg("admin", "Ifeoma Eze · Customer Support", "We checked the telemetry: the network difficulty rose during that period, which affects all kHeavyHash contracts. The machine had 100% uptime. Estimates are illustrative and not guaranteed — details are in the risk disclosure.", 7.8),
    msg("customer", "Ibrahim Musa", "Understood, thanks for checking.", 7.6),
  ]);

  /* ---------------------------------------------------------------- */
  /* Bank accounts, payout addresses, logins, sessions                 */
  /* ---------------------------------------------------------------- */

  const bankAccounts: BankAccount[] = [
    { id: "bank_001", userId: cid("amara"), bankName: "Zenith Trust Bank", accountName: "Amara Johnson", accountNumber: "1029447821", routingNumber: null, country: "Nigeria", currency: "USD", isDefault: true },
    { id: "bank_002", userId: cid("emeka"), bankName: "Guaranty Trust Bank", accountName: "Emeka Okafor", accountNumber: "0148829012", routingNumber: null, country: "Nigeria", currency: "USD", isDefault: true },
    { id: "bank_003", userId: cid("chioma"), bankName: "Access Bank", accountName: "Chioma Nwankwo", accountNumber: "0729934410", routingNumber: null, country: "Nigeria", currency: "USD", isDefault: true },
    { id: "bank_004", userId: cid("michael"), bankName: "United Bank for Africa", accountName: "Michael Adebayo", accountNumber: "2087740092", routingNumber: null, country: "Nigeria", currency: "USD", isDefault: true },
    { id: "bank_005", userId: cid("linda"), bankName: "Guaranty Trust Bank", accountName: "Linda Okoro", accountNumber: "0188711120", routingNumber: null, country: "Nigeria", currency: "USD", isDefault: true },
  ];

  const payoutAddresses: PayoutAddress[] = [
    { id: "pa_001", userId: cid("amara"), coin: "BTC", network: "Bitcoin", address: "bc1qmc7x9k2v4l8n3s6f0d5h2w9r4t7y0p3c6z8jia", label: "Primary BTC wallet", },
    { id: "pa_002", userId: cid("amara"), coin: "USDT", network: "Tron (TRC-20)", address: "TQm7kR2vLp9Nw4Sd6Hj8Kb3Yt5Rc9Za", label: "Binance TRC-20" },
    { id: "pa_003", userId: cid("emeka"), coin: "USDT", network: "Tron (TRC-20)", address: "TQm5xR2vLp9Nw4Sd6Hj8Kb3Yt5Rc1Za", label: "Personal TRC-20" },
    { id: "pa_004", userId: cid("chioma"), coin: "BTC", network: "Bitcoin", address: "bc1qmc8x2v5n7s4f9d2h6w3r8t1y5p0c4z7", label: "Cold storage" },
    { id: "pa_005", userId: cid("michael"), coin: "USDT", network: "Tron (TRC-20)", address: "TQm9kR2vLp9Nw4Sd6Hj8Kb3Yt5Rc3Za", label: "Treasury wallet" },
  ];

  const loginHistory: LoginEvent[] = [];
  const sessions: ActiveSession[] = [];
  const cities = ["Lagos, NG", "Abuja, NG", "Accra, GH", "Nairobi, KE", "Port Harcourt, NG", "London, UK"];
  for (const c of customers) {
    const count = int(2, 5);
    for (let i = 0; i < count; i++) {
      loginHistory.push({
        id: `lgn_${hex(8)}`,
        userId: c.id,
        ip: `105.112.${int(1, 240)}.${int(2, 250)}`,
        device: pick(["Desktop", "Mobile", "Tablet"]),
        browser: pick(["Chrome 131", "Safari 18", "Edge 131", "Samsung Internet 27"]),
        location: pick(cities),
        success: i === count - 1 ? true : rand() > 0.18,
        createdAt: ago(between(0, 30), int(0, 20)),
      });
    }
    if (c.status === "active") {
      sessions.push({
        id: `ses_${hex(10)}`,
        userId: c.id,
        device: pick(["iPhone 15", "MacBook Pro", "Windows 11 PC", "Samsung Galaxy S24"]),
        browser: pick(["Safari 18", "Chrome 131", "Edge 131"]),
        ip: `105.112.${int(1, 240)}.${int(2, 250)}`,
        location: pick(cities),
        startedAt: ago(between(0, 3), int(0, 12)),
        lastActiveAt: ago(between(0, 0.2)),
        current: false,
      });
    }
  }
  loginHistory.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  for (const a of admins) {
    sessions.push({
      id: `ses_${hex(10)}`,
      userId: a.id,
      device: "MacBook Pro",
      browser: "Chrome 131",
      ip: "102.89.34.112",
      location: "Lagos, NG",
      startedAt: ago(0, 3),
      lastActiveAt: ago(0, 0.05),
      current: false,
    });
  }

  /* ---------------------------------------------------------------- */
  /* Notifications                                                     */
  /* ---------------------------------------------------------------- */

  const notifications: AppNotification[] = [];
  let notifSeq = 1;
  const pushNotif = (n: Omit<AppNotification, "id">) => {
    notifications.push({ ...n, id: `ntf_${String(notifSeq++).padStart(4, "0")}` });
  };

  // Amara — rich notification centre
  pushNotif({ userId: cid("amara"), audience: "customer", title: "Mining payout credited", body: "A weekly mining reward of 0.00186 BTC has been credited from your Atlas S21 Pro contract.", type: "mining", read: false, createdAt: ago(0.2), href: "/dashboard/transactions" });
  pushNotif({ userId: cid("amara"), audience: "customer", title: "Withdrawal request received", body: "Your bank withdrawal of $450.00 is queued for review. We will notify you once it is processed.", type: "withdrawal", read: false, createdAt: ago(0.8), href: "/dashboard/withdraw" });
  pushNotif({ userId: cid("amara"), audience: "customer", title: "Deposit pending verification", body: "Your bank deposit of $750.00 is being matched against your reference. Bank transfers can take up to 1 business day.", type: "deposit", read: true, createdAt: ago(1.1), href: "/dashboard/deposit" });
  pushNotif({ userId: cid("amara"), audience: "customer", title: "Contract performing above estimate", body: "Atlas Immersion I4 has tracked slightly above its illustrative daily estimate over the last 7 days. Estimates are not guarantees.", type: "contract", read: true, createdAt: ago(2.4), href: "/dashboard/performance" });
  pushNotif({ userId: cid("amara"), audience: "customer", title: "New sign-in detected", body: "A new sign-in was recorded from Lagos, NG on Chrome. If this wasn't you, change your password immediately.", type: "security", read: true, createdAt: ago(4.2), href: "/dashboard/profile" });
  pushNotif({ userId: cid("amara"), audience: "customer", title: "A note on mining risk", body: "Network difficulty and coin prices change daily. Review the Mining Risk Disclosure so you understand how estimates can move.", type: "announcement", read: true, createdAt: ago(7), href: "/legal/risk-disclosure" });

  // Other customers get 1-3 notifications each
  for (const c of customers) {
    if (cid("amara") === c.id) continue;
    const kind = int(0, 2);
    if (kind === 0) pushNotif({ userId: c.id, audience: "customer", title: "Mining payout credited", body: "Your latest mining reward has been credited to your wallet.", type: "mining", read: rand() > 0.5, createdAt: ago(between(0.2, 4)), href: "/dashboard/wallet" });
    if (kind === 1) pushNotif({ userId: c.id, audience: "customer", title: "Contract update", body: "Your active mining contract has updated performance data available in your dashboard.", type: "contract", read: rand() > 0.6, createdAt: ago(between(0.5, 6)), href: "/dashboard/contracts" });
    if (kind === 2) pushNotif({ userId: c.id, audience: "customer", title: "Security reminder", body: "Enable two-factor authentication to add an extra layer of protection to withdrawals.", type: "security", read: rand() > 0.4, createdAt: ago(between(1, 8)), href: "/dashboard/profile" });
    if (rand() > 0.6) pushNotif({ userId: c.id, audience: "customer", title: "Welcome to MineCore", body: "Your account is active. Explore the mining marketplace to start your first contract.", type: "announcement", read: true, createdAt: c.createdAt, href: "/dashboard/machines" });
  }

  // Admin notifications
  pushNotif({ userId: "adm_super", audience: "admin", title: "Withdrawal approvals waiting", body: "3 withdrawal requests are awaiting review in the approval queue.", type: "withdrawal", read: false, createdAt: ago(0.3), href: "/admin/withdrawals" });
  pushNotif({ userId: "adm_super", audience: "admin", title: "Deposit verification queue", body: "4 deposits are pending verification across the platform.", type: "deposit", read: false, createdAt: ago(0.5), href: "/admin/deposits" });
  pushNotif({ userId: "adm_super", audience: "admin", title: "Machine in maintenance", body: "Etchash E9 Pro is in scheduled maintenance. 2 active contracts are affected.", type: "system", read: false, createdAt: ago(1.1), href: "/admin/operations" });
  pushNotif({ userId: "adm_tunde", audience: "admin", title: "Deposit awaiting your review", body: "Amara Johnson submitted a bank deposit of $750.00 with payment evidence.", type: "deposit", read: false, createdAt: ago(0.9), href: "/admin/deposits" });
  pushNotif({ userId: "adm_tunde", audience: "admin", title: "New ticket in your book", body: "Amara Johnson opened a high-priority ticket about a pending withdrawal.", type: "system", read: false, createdAt: ago(0.6), href: "/admin/support" });
  pushNotif({ userId: "adm_tunde", audience: "admin", title: "Withdrawal queue updated", body: "Emeka Okafor requested a USDT withdrawal of 800.00.", type: "withdrawal", read: true, createdAt: ago(0.3), href: "/admin/withdrawals" });
  pushNotif({ userId: "adm_finance", audience: "admin", title: "3 withdrawals awaiting approval", body: "Review the approval queue. All actions are recorded in the audit trail.", type: "withdrawal", read: false, createdAt: ago(0.3), href: "/admin/withdrawals" });
  pushNotif({ userId: "adm_chidi", audience: "admin", title: "Customer ticket escalated", body: "A customer in your book needs a contract duration review.", type: "system", read: true, createdAt: ago(1.5), href: "/admin/support" });

  /* ---------------------------------------------------------------- */
  /* Extra activity events (browsing, auth, security, admin)           */
  /* ---------------------------------------------------------------- */

  const loginActs: ActivityEvent[] = [];
  for (const e of loginHistory.slice(0, 60)) {
    const c = customerById(e.userId);
    loginActs.push({
      id: `EVT-${eventSeq++}`,
      userId: c.id,
      actorName: c.fullName,
      actorType: "customer",
      category: "auth",
      action: e.success ? "Login" : "Failed login",
      description: e.success ? `Successful login from ${e.location}.` : `Failed login attempt from ${e.location}.`,
      ip: e.ip,
      device: e.device,
      browser: e.browser,
      sessionId: `sess_${hex(10)}`,
      relatedRef: null,
      result: e.success ? "success" : "failed",
      createdAt: e.createdAt,
    });
  }
  activity.push(...loginActs);

  for (const c of customers) {
    pushEvent({
      userId: c.id,
      actorName: c.fullName,
      actorType: "customer",
      category: "account",
      action: "Account registration",
      description: `Registered under referral code ${admins.find((a) => a.id === c.adminId)?.referralCode}.`,
      ip: `105.112.${int(1, 240)}.${int(2, 250)}`,
      device: pick(["Mobile", "Desktop"]),
      browser: pick(["Chrome 131", "Safari 18"]),
      sessionId: `sess_${hex(10)}`,
      relatedRef: null,
      result: "success",
      createdAt: c.createdAt,
    });
  }

  // Marketplace browsing + checkout events
  for (let i = 0; i < 26; i++) {
    const c = pick(customers.filter((x) => x.status === "active"));
    const m = pick(machines);
    pushEvent({
      userId: c.id,
      actorName: c.fullName,
      actorType: "customer",
      category: "marketplace",
      action: "Machine viewed",
      description: `Viewed ${m.name} (${m.hashrateValue} ${m.hashrateUnit}) in the mining marketplace.`,
      ip: `105.112.${int(1, 240)}.${int(2, 250)}`,
      device: pick(["Mobile", "Desktop", "Tablet"]),
      browser: pick(["Chrome 131", "Safari 18", "Edge 131"]),
      sessionId: `sess_${hex(10)}`,
      relatedRef: m.slug,
      result: "success",
      createdAt: ago(between(0.1, 20)),
    });
  }
  for (let i = 0; i < 10; i++) {
    const c = pick(customers.filter((x) => x.status === "active"));
    const m = pick(machines.filter((x) => x.status === "active"));
    pushEvent({
      userId: c.id,
      actorName: c.fullName,
      actorType: "customer",
      category: "rental",
      action: "Rental checkout initiated",
      description: `Entered checkout for ${m.name}.`,
      ip: `105.112.${int(1, 240)}.${int(2, 250)}`,
      device: pick(["Mobile", "Desktop"]),
      browser: pick(["Chrome 131", "Safari 18"]),
      sessionId: `sess_${hex(10)}`,
      relatedRef: m.slug,
      result: "success",
      createdAt: ago(between(0.05, 10)),
    });
  }
  // Security events
  for (const key of ["amara", "chioma", "kalechi", "michael", "ngozi", "fatima"]) {
    const id = custSeed.findIndex((c) => c.key === key);
    if (id < 0) continue;
    const c = customers[id];
    pushEvent({
      userId: c.id, actorName: c.fullName, actorType: "customer", category: "security",
      action: "Two-factor authentication enabled",
      description: "Updated two-factor authentication setting.",
      ip: `105.112.${int(1, 240)}.${int(2, 250)}`, device: "Mobile", browser: "Chrome 131", sessionId: `sess_${hex(10)}`,
      relatedRef: null, result: "success", createdAt: ago(between(3, 60)),
    });
  }
  for (const a of admins) {
    pushEvent({
      userId: a.id, actorName: a.fullName, actorType: "admin", category: "admin",
      action: "Admin login", description: `${a.role.replace(/_/g, " ")} signed in to the operations console.`,
      ip: "102.89.34.112", device: "Desktop", browser: "Chrome 131", sessionId: `sess_${hex(10)}`,
      relatedRef: null, result: "success", createdAt: a.lastLoginAt,
    });
  }
  activity.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  /* ---------------------------------------------------------------- */
  /* Notifications for all customers (ticket replies)                  */
  /* ---------------------------------------------------------------- */
  pushNotif({ userId: cid("amara"), audience: "customer", title: "Support ticket received", body: "Ticket TKT-02101 has been received and assigned to a specialist.", type: "system", read: false, createdAt: ago(0.69), href: "/dashboard/support" });

  /* ---------------------------------------------------------------- */
  /* Audit trail (append-only, hash-chained)                           */
  /* ---------------------------------------------------------------- */

  const audit: AuditRecord[] = [];
  let auditSeq = 1;
  let prevHash = "genesis";
  const pseudoHash = (input: string) => {
    let h1 = 0xdeadbeef ^ input.length;
    let h2 = 0x41c6ce57 ^ input.length;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(16, "0");
  };
  const pushAudit = (
    admin: Profile,
    action: string,
    targetType: string,
    targetId: string,
    targetLabel: string,
    summary: string,
    daysAgo: number,
    opts?: { before?: string; after?: string },
  ) => {
    const at = ago(daysAgo, int(0, 12));
    const seq = auditSeq++;
    const hash = pseudoHash(prevHash + seq + action + targetId + at);
    prevHash = hash;
    audit.push({
      id: `AUD-${String(7000 + seq).padStart(6, "0")}`,
      seq,
      adminId: admin.id,
      adminName: admin.fullName,
      adminRole: admin.role as AdminRole,
      action,
      targetType,
      targetId,
      targetLabel,
      summary,
      before: opts?.before ?? null,
      after: opts?.after ?? null,
      ip: "102.89.34.112",
      createdAt: at,
      hash,
    });
  };

  const fin = admins[3];
  const superA = admins[0];
  const tunde = admins[1];
  const chidi = admins[2];
  const support = admins[4];

  pushAudit(superA, "settings.updated", "settings", "rental.serviceFeePct", "Rental service fee", "Updated rental service fee from 2.0% to 1.5%.", 58, { before: "2.0%", after: "1.5%" });
  pushAudit(superA, "admin.created", "admin", "adm_finance", fin.fullName, "Appointed Zainab Bello as Finance Administrator.", 55, { after: "finance_admin" });
  pushAudit(superA, "role.permissions_updated", "role", "compliance", "Compliance Officer", "Granted withdrawals.manage permission to Compliance Officer.", 52, { before: "withdrawals.view", after: "withdrawals.view, withdrawals.manage" });
  pushAudit(superA, "machine.created", "machine", "mac_kaspa", "Kaspa KS7", "Added Kaspa KS7 to the mining fleet (60 TH/s capacity).", 44, { after: "active" });
  pushAudit(tunde, "customer.suspended", "customer", cid("aisha"), "Aisha Bello", "Suspended account pending compliance review of withdrawal destination mismatch.", 31, { before: "active", after: "suspended" });
  pushAudit(chidi, "customer.suspended", "customer", cid("olumide"), "Olumide Ajayi", "Suspended account after repeated failed verification attempts.", 27, { before: "active", after: "suspended" });
  pushAudit(fin, "deposit.confirmed", "deposit", "dep_002", "DEP-008402 · $2,000.00", "Verified bank transfer against reference and confirmed deposit.", 24.8, { before: "pending", after: "confirmed" });
  pushAudit(fin, "withdrawal.approved", "withdrawal", "wdr_008", "WDR-005308 · 0.008 BTC", "Approved Bitcoin withdrawal after 2FA and destination screening.", 21.6, { before: "pending", after: "processing" });
  pushAudit(fin, "withdrawal.payout_recorded", "withdrawal", "wdr_008", "WDR-005308 · 0.008 BTC", "Recorded payout reference for completed withdrawal.", 21.2, { before: "processing", after: "completed" });
  pushAudit(tunde, "machine.updated", "machine", "mac_s21", "Atlas S21 Pro", "Adjusted available capacity after fleet rebalancing.", 19, { before: "186 TH/s", after: "186 TH/s" });
  pushAudit(fin, "deposit.confirmed", "deposit", "dep_003", "DEP-008403 · $3,200.00", "Confirmed bank deposit after matching payment evidence.", 17.5, { before: "pending", after: "confirmed" });
  pushAudit(support, "ticket.replied", "ticket", "tkt_002", "TKT-02102", "Replied to customer on enabling two-factor authentication.", 33.9);
  pushAudit(support, "ticket.status_changed", "ticket", "tkt_002", "TKT-02102", "Marked ticket as resolved.", 33.5, { before: "open", after: "resolved" });
  pushAudit(fin, "withdrawal.rejected", "withdrawal", "wdr_011", "WDR-005311 · 450 USDT", "Rejected withdrawal: destination address on a different network.", 6.8, { before: "pending", after: "rejected" });
  pushAudit(tunde, "customer.reactivated", "customer", cid("samuel"), "Samuel Mensah", "Moved account from suspended to restricted pending KYC.", 12, { before: "suspended", after: "restricted" });
  pushAudit(superA, "machine.updated", "machine", "mac_etc", "Etchash E9 Pro", "Set machine status to maintenance for scheduled cooling service.", 2.4, { before: "active", after: "maintenance" });
  pushAudit(fin, "withdrawal.approved", "withdrawal", "wdr_006", "WDR-005306 · $1,200.00", "Approved bank withdrawal for Michael Adebayo.", 2.2, { before: "pending", after: "processing" });
  pushAudit(superA, "notification.sent", "notification", "all", "All customers", "Sent in-app announcement about updated risk disclosure.", 6.5);
  pushAudit(superA, "admin.created", "admin", "adm_support", support.fullName, "Appointed Ifeoma Eze as Customer Support.", 48, { after: "support" });
  pushAudit(superA, "settings.updated", "settings", "withdraw.maxUsdDaily", "Daily withdrawal limit", "Increased daily withdrawal limit from $10,000 to $25,000.", 40, { before: "$10,000", after: "$25,000" });
  pushAudit(fin, "deposit.rejected", "deposit", "dep_024", "DEP-008424 · $900.00", "Rejected bank deposit: payment evidence unreadable.", 7.6, { before: "pending", after: "rejected" });
  pushAudit(tunde, "customer.restricted", "customer", cid("tobi"), "Tobi Adeyemi", "Placed account under restriction pending KYC submission.", 16, { before: "active", after: "restricted" });
  pushAudit(superA, "role.permissions_updated", "role", "analyst", "Read-only Analyst", "Confirmed read-only permission matrix.", 29);
  pushAudit(fin, "financial.adjustment", "finance", "adj_002", "Fee correction", "Posted $12.50 service fee correction for contract MC-CT-2026-0004.", 9.2, { before: "—", after: "$12.50 credit" });

  // Sort audit oldest → newest by seq order already chronological? created in mixed order; re-sort ascending seq (seq is insertion order). For realism, keep insertion order (audit log = append order).
  assertAuditSequential(audit);

  /* ---------------------------------------------------------------- */
  /* Tables sorting                                                    */
  /* ---------------------------------------------------------------- */

  const txSorted: Transaction[] = transactions.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  deposits.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  withdrawals.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  notifications.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  tickets.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

  return {
    profiles: [...admins, ...customers],
    wallets,
    machines,
    contracts: contracts.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    transactions: txSorted,
    deposits,
    withdrawals,
    mining,
    notifications,
    tickets,
    contactMessages: [],
    activity,
    audit,
    roles,
    settings,
    bankAccounts,
    payoutAddresses,
    loginHistory,
    sessions,
  };
}

function assertAuditSequential(list: AuditRecord[]) {
  for (let i = 0; i < list.length; i++) {
    list[i].seq = i + 1;
  }
}

export type SeedCoin = CoinMeta;
