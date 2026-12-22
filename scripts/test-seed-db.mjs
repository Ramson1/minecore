// Tests supabase/seed.db end to end in an in-process Postgres (PGlite).
// Run: node scripts/test-seed-db.mjs
// Requires: npm i --no-save @electric-sql/pglite
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";

const sql = readFileSync(new URL("../supabase/seed.db", import.meta.url), "utf8");
const sha = (v) => createHash("sha256").update(v).digest("hex");

const db = new PGlite();
let passed = 0;
function ok(label, cond) {
  assert.ok(cond, `FAILED: ${label}`);
  passed += 1;
  console.log(`  ok - ${label}`);
}
async function q(text, params = []) {
  const res = await db.query(text, params);
  return res.rows;
}

console.log("1. Apply seed.db twice (idempotency)");
await db.exec(sql);
await db.exec(sql);

const tables = await q(
  "select tablename from pg_tables where schemaname = 'public' and tablename not like 'minecore\\_%'",
);
ok("every public table starts with minecore_", tables.length === 0);
const countTables = await q("select count(*)::int as n from pg_tables where schemaname='public' and tablename like 'minecore\\_%'");
console.log(`     ${countTables[0].n} minecore_ tables`);

ok("permissions seeded (23)", (await q("select count(*)::int n from minecore_permissions"))[0].n === 23);
ok("role permissions seeded", (await q("select count(*)::int n from minecore_role_permissions"))[0].n > 50);
ok("legal documents seeded (3)", (await q("select count(*)::int n from minecore_legal_documents"))[0].n === 3);
ok("terms document has body", (await q("select length(body) len from minecore_legal_documents where slug='terms'"))[0].len > 1000);
ok("machines seeded (8)", (await q("select count(*)::int n from minecore_machines"))[0].n === 8);
ok("settings seeded (10)", (await q("select count(*)::int n from minecore_system_settings"))[0].n === 10);

console.log("2. Self-hosted auth");
const adminRows = await q("select * from minecore_auth_get_user_by_referral('MC-GOLD-4821')");
ok("referral lookup finds active admin", adminRows.length === 1 && adminRows[0].role === "operations_admin");
const admin = adminRows[0];

const superRow = (await q("select * from minecore_auth_get_user('super@minecore.io')"))[0];
ok("seeded super admin exists with password hash", superRow && superRow.password_hash.startsWith("scrypt$"));
ok("seeded super admin is active", superRow.status === "active");

const customerRows = await q(
  "select * from minecore_auth_register_customer('Test Customer','test.customer@example.com','+2348000000001','Nigeria',$1,$2,'1.0','127.0.0.1','pglite-test')",
  [admin.id, "scrypt$16384$8$1$aaaa$bbbb"],
);
const customer = customerRows[0];
ok("signup creates pending customer", customer.status === "pending");
ok("referral admin attached", customer.admin_id === admin.id);
ok("terms accepted + version stored", customer.terms_version === "1.0" && customer.terms_accepted_at !== null);
ok("terms acceptance row stored", (await q("select count(*)::int n from minecore_terms_acceptances where user_id=$1", [customer.id]))[0].n === 1);
ok("customer gets 10 wallets", (await q("select count(*)::int n from minecore_wallets where user_id=$1", [customer.id]))[0].n === 10);

let dup = false;
try {
  await q(
    "select * from minecore_auth_register_customer('Dup','test.customer@example.com','+2348000000002','Nigeria',$1,$2,'1.0')",
    [admin.id, "scrypt$16384$8$1$aaaa$bbbb"],
  );
} catch (e) {
  dup = /EMAIL_TAKEN/.test(String(e.message));
}
ok("duplicate email rejected", dup);

await q("select minecore_auth_issue_code($1,'test.customer@example.com','signup',$2,10)", [customer.id, sha("123456")]);
let consume = (await q("select * from minecore_auth_consume_code('test.customer@example.com','signup',$1)", [sha("000000")]))[0];
ok("wrong signup code rejected", consume.ok === false && consume.message === "INVALID_CODE");
consume = (await q("select * from minecore_auth_consume_code('test.customer@example.com','signup',$1)", [sha("123456")]))[0];
ok("correct signup code activates account", consume.ok === true && consume.user_id === customer.id);
ok("account status becomes active", (await q("select status, email_verified_at from minecore_profiles where id=$1", [customer.id]))[0].status === "active");

const token1 = "sess-token-1";
await q("select minecore_auth_create_session($1,$2,true,now() + interval '30 days','127.0.0.1','pglite')", [customer.id, sha(token1)]);
ok("session validates", (await q("select id from minecore_auth_get_session($1)", [sha(token1)]))[0]?.id === customer.id);
await q("select minecore_auth_revoke_session($1)", [sha(token1)]);
ok("revoked session is rejected", (await q("select id from minecore_auth_get_session($1)", [sha(token1)])).length === 0);

const locked = (await q("select minecore_auth_login_failed($1,'test.customer@example.com',5,15) as locked_until from generate_series(1,5)", [customer.id]))[4].locked_until;
ok("five failed logins lock the account", Boolean(locked));
await q("select minecore_auth_login_success($1,'test.customer@example.com','127.0.0.1','pglite')", [customer.id]);
ok("successful login clears lock", (await q("select failed_login_attempts, locked_until from minecore_profiles where id=$1", [customer.id]))[0].locked_until === null);

await q("select minecore_auth_issue_code($1,'test.customer@example.com','password_reset',$2,10)", [customer.id, sha("654321")]);
consume = (await q("select * from minecore_auth_consume_code('test.customer@example.com','password_reset',$1)", [sha("654321")]))[0];
ok("password reset code accepted", consume.ok === true);
await q("select minecore_auth_set_password($1,$2)", [customer.id, "scrypt$16384$8$1$new$hash"]);
ok("password hash updated", (await q("select password_hash from minecore_profiles where id=$1", [customer.id]))[0].password_hash.startsWith("scrypt$"));

console.log("3. Deposits");
let deposit = (await q(
  "select * from minecore_create_deposit($1,'crypto','USDT','usdt-trc20','Tron (TRC-20)',100,'TAddr-demo',6)",
  [customer.id],
))[0];
ok("crypto deposit created pending", deposit.status === "pending" && Number(deposit.usd_value) === 100);
deposit = (await q("select * from minecore_review_deposit($1,$2,'processing','checking')", [deposit.id, admin.id]))[0];
ok("deposit marked processing", deposit.status === "processing");
deposit = (await q("select * from minecore_review_deposit($1,$2,'confirm')", [deposit.id, admin.id]))[0];
ok("deposit confirmed", deposit.status === "confirmed");
let usdt = (await q("select available, locked from minecore_wallets where user_id=$1 and coin='USDT'", [customer.id]))[0];
ok("USDT wallet credited 100", Number(usdt.available) === 100 && Number(usdt.locked) === 0);
ok("deposit transaction written", (await q("select count(*)::int n from minecore_transactions where related_ref=$1 and type='deposit'", [deposit.ref]))[0].n === 1);

let bank = (await q(
  "select * from minecore_create_deposit($1,'bank','USD',null,null,500,null,0,'Demo Bank','MCB-1','receipt.png')",
  [customer.id],
))[0];
ok("bank deposit created", bank.method === "bank" && Number(bank.usd_value) === 500);
bank = (await q("select * from minecore_review_deposit($1,$2,'reject','not received')", [bank.id, admin.id]))[0];
ok("bank deposit rejected", bank.status === "rejected");
ok("rejected deposit does not credit wallet", Number((await q("select available from minecore_wallets where user_id=$1 and coin='USD'", [customer.id]))[0].available) === 0);

bank = (await q("select * from minecore_create_deposit($1,'bank','USD',null,null,500,null,0,'Demo Bank','MCB-2','receipt2.png')", [customer.id]))[0];
await q("select minecore_review_deposit($1,$2,'confirm')", [bank.id, admin.id]);
let usd = (await q("select available, locked from minecore_wallets where user_id=$1 and coin='USD'", [customer.id]))[0];
ok("USD wallet credited 500", Number(usd.available) === 500);

let minDeposit = false;
try {
  await q("select minecore_create_deposit($1,'crypto','USDT','usdt-trc20','Tron',1,'TAddr',6)", [customer.id]);
} catch (e) {
  minDeposit = /BELOW_MINIMUM_DEPOSIT/.test(String(e.message));
}
ok("deposit below minimum rejected", minDeposit);

console.log("4. Contract / subscription purchase");
const machine = (await q("select * from minecore_machines where slug='atlas-s21-pro'"))[0];
let contract = (await q("select * from minecore_purchase_contract($1,$2,10,30)", [customer.id, machine.id]))[0];
// 10 TH/s * 0.092 * 30 days = 27.60; 1.5% fee = 0.41; total = 28.01
ok("contract active with correct total", contract.status === "active" && Number(contract.total_cost) === 28.01);
usd = (await q("select available, locked from minecore_wallets where user_id=$1 and coin='USD'", [customer.id]))[0];
ok("USD available debited 28.01 -> 471.99", Number(usd.available) === 471.99);
ok("USD locked holds 28.01", Number(usd.locked) === 28.01);
ok("machine capacity reduced by 10", Number((await q("select available_capacity from minecore_machines where id=$1", [machine.id]))[0].available_capacity) === Number(machine.available_capacity) - 10);
ok("rental transaction recorded", (await q("select count(*)::int n from minecore_transactions where related_ref=$1 and type='rental'", [contract.code]))[0].n === 1);

let insufficient = false;
try {
  await q("select * from minecore_purchase_contract($1,$2,500,30)", [customer.id, machine.id]);
} catch (e) {
  insufficient = /CAPACITY_UNAVAILABLE/.test(String(e.message));
}
ok("over-capacity purchase rejected", insufficient);

let badDuration = false;
try {
  await q("select * from minecore_purchase_contract($1,$2,1,2)", [customer.id, machine.id]);
} catch (e) {
  badDuration = /DURATION_INVALID/.test(String(e.message));
}
ok("duration below minimum rejected", badDuration);

console.log("5. Accrual (daily mining output)");
const today = new Date().toISOString().slice(0, 10);
const accrued = Number((await q("select minecore_accrue_contract($1,$2) as amt", [contract.id, today]))[0].amt);
ok("one day accrues expected coin", Math.abs(accrued - 10 * 0.00000162) < 1e-10);
ok("accrual is idempotent", Number((await q("select minecore_accrue_contract($1,$2) as amt", [contract.id, today]))[0].amt) === 0);
ok("BTC wallet credited", Number((await q("select available from minecore_wallets where user_id=$1 and coin='BTC'", [customer.id]))[0].available) > 0);
const afterAccrue = (await q("select locked_remaining, accumulated_coin from minecore_contracts where id=$1", [contract.id]))[0];
ok("locked_remaining reduced by 1/30 of cost", Math.abs(Number(afterAccrue.locked_remaining) - (28.01 - Math.round(28.01 / 30 * 100) / 100)) < 0.001);
ok("mining record stored", (await q("select count(*)::int n from minecore_mining_records where contract_id=$1", [contract.id]))[0].n === 1);

console.log("6. Subscription expiry");
const future = new Date(new Date(contract.end_date).getTime() + 1000).toISOString();
const exp = (await q("select minecore_expire_contracts($1::timestamptz) as n", [future]))[0];
ok("expired contract completed", Number(exp.n) === 1);
const done = (await q("select status, locked_remaining from minecore_contracts where id=$1", [contract.id]))[0];
ok("contract status completed, locked cleared", done.status === "completed" && Number(done.locked_remaining) === 0);
ok("machine capacity released", Number((await q("select available_capacity from minecore_machines where id=$1", [machine.id]))[0].available_capacity) === Number(machine.available_capacity));
usd = (await q("select available, locked from minecore_wallets where user_id=$1 and coin='USD'", [customer.id]))[0];
ok("wallet locked back to 0 after expiry", Number(usd.locked) === 0);

console.log("7. Withdrawals");
let kycErr = false;
try {
  await q("select * from minecore_request_withdrawal($1,'crypto','USDT','usdt-trc20','Tron','TAddr-destination',50,true)", [customer.id]);
} catch (e) {
  kycErr = /KYC_REQUIRED/.test(String(e.message));
}
ok("withdrawal blocked until KYC verified", kycErr);
await q("update minecore_profiles set kyc_status='verified' where id=$1", [customer.id]);

let w = (await q("select * from minecore_request_withdrawal($1,'crypto','USDT','usdt-trc20','Tron','TAddr-destination',50,true)", [customer.id]))[0];
ok("withdrawal request pending", w.status === "pending" && Number(w.fee) === 0.25 && Number(w.net_amount) === 49.75);
usdt = (await q("select available, locked from minecore_wallets where user_id=$1 and coin='USDT'", [customer.id]))[0];
ok("withdrawal hold moves 50 USDT available -> locked", Number(usdt.available) === 50 && Number(usdt.locked) === 50);

w = (await q("select * from minecore_review_withdrawal($1,$2,'reject','wrong address')", [w.id, admin.id]))[0];
ok("rejected withdrawal", w.status === "rejected");
usdt = (await q("select available, locked from minecore_wallets where user_id=$1 and coin='USDT'", [customer.id]))[0];
ok("reject returns funds to available", Number(usdt.available) === 100 && Number(usdt.locked) === 0);

w = (await q("select * from minecore_request_withdrawal($1,'crypto','USDT','usdt-trc20','Tron','TAddr-destination',50,true)", [customer.id]))[0];
w = (await q("select * from minecore_review_withdrawal($1,$2,'process')", [w.id, admin.id]))[0];
ok("withdrawal processing", w.status === "processing");
let skipCheck = false;
try {
  await q("select * from minecore_review_withdrawal($1,$2,'record_payout',null,'')", [w.id, admin.id]);
} catch (e) {
  skipCheck = /PAYOUT_REF_REQUIRED/.test(String(e.message));
}
ok("payout reference required", skipCheck);
w = (await q("select * from minecore_review_withdrawal($1,$2,'record_payout',null,'PAYOUT-001')", [w.id, admin.id]))[0];
ok("withdrawal completed with payout ref", w.status === "completed" && w.payout_ref === "PAYOUT-001");
usdt = (await q("select available, locked from minecore_wallets where user_id=$1 and coin='USDT'", [customer.id]))[0];
ok("completed payout consumes the hold", Number(usdt.available) === 50 && Number(usdt.locked) === 0);
ok("withdrawal tx marked completed", (await q("select status from minecore_transactions where related_ref=$1 and type='withdrawal'", [w.ref]))[0].status === "completed");

console.log("8. Cancellation and adjustment");
const c2 = (await q("select * from minecore_purchase_contract($1,$2,5,30)", [customer.id, machine.id]))[0];
const beforeCancel = Number((await q("select available from minecore_wallets where user_id=$1 and coin='USD'", [customer.id]))[0].available);
const lockedBefore = Number((await q("select locked from minecore_wallets where user_id=$1 and coin='USD'", [customer.id]))[0].locked);
const cancelled = (await q("select * from minecore_cancel_contract($1,$2,'test cancel')", [c2.id, admin.id]))[0];
ok("contract cancelled", cancelled.status === "cancelled" && Number(cancelled.locked_remaining) === 0);
usd = (await q("select available, locked from minecore_wallets where user_id=$1 and coin='USD'", [customer.id]))[0];
ok("cancellation refunds locked balance", Number(usd.available) === beforeCancel + lockedBefore && Number(usd.locked) === 0);

await q("select minecore_post_adjustment($1,$2,25,'goodwill')", [customer.id, admin.id]);
ok("positive adjustment credits wallet", Number((await q("select available from minecore_wallets where user_id=$1 and coin='USD'", [customer.id]))[0].available) === beforeCancel + lockedBefore + 25);
await q("select minecore_post_adjustment($1,$2,-5,'correction')", [customer.id, admin.id]);
ok("negative adjustment debits wallet", Number((await q("select available from minecore_wallets where user_id=$1 and coin='USD'", [customer.id]))[0].available) === beforeCancel + lockedBefore + 20);

console.log("9. Scheduled processor (process_subscriptions)");
const c3 = (await q("select * from minecore_purchase_contract($1,$2,2,7)", [customer.id, machine.id]))[0];
const past = new Date(new Date(c3.end_date).getTime() + 1000).toISOString();
const summary = (await q("select minecore_process_subscriptions($1::timestamptz) as res", [past]))[0].res;
ok("process_subscriptions reports totals", Number(summary.expired) >= 1 && summary.accrued !== undefined);
ok("third contract completed by processor", (await q("select status from minecore_contracts where id=$1", [c3.id]))[0].status === "completed");

console.log("10. RLS enabled on all tables");
const noRls = await q(
  "select tablename from pg_tables where schemaname='public' and tablename like 'minecore\\_%' and rowsecurity = false",
);
ok("RLS enabled on every minecore_ table", noRls.length === 0);

console.log(`\nPASS: ${passed} checks`);
await db.close();
