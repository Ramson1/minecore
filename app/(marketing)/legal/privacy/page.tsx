import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "MineCore Privacy Policy (v1.0): what data we collect, how we use it, who can see it and your rights.",
  alternates: { canonical: "/legal/privacy" },
};

const EFFECTIVE = "22 December 2026";
const VERSION = "1.0";

export default function PrivacyPage() {
  return (
    <>
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-gold">Legal</p>
      <h1 className="mt-2 font-display text-[30px] font-extrabold tracking-[-0.03em] text-ink">Privacy Policy</h1>
      <p className="mt-2 text-[13px] text-muted-strong">
        Version: {VERSION} &middot; Effective date: {EFFECTIVE}
      </p>

      <div className="mt-7 rounded-xl border border-line bg-[#f8fafc] p-4 text-[13px] leading-relaxed text-[#3a4a5d]">
        <strong className="text-ink">Plain-language summary.</strong> We collect the information needed to run your
        account, process deposits and withdrawals, operate contracts and meet legal obligations. Your account is
        visible to your referring administrator and the root administrator - not to other administrators. We do not
        sell personal data. This summary is not a substitute for the full policy.
      </div>

      <h2>1. Controller and scope</h2>
      <p>
        This Privacy Policy explains how MineCore (&ldquo;we&rdquo;, &ldquo;us&rdquo;) handles personal data
        collected through the website, customer dashboard and related support channels. MineCore Infrastructure
        Ltd. is the data controller for the Platform. The controller&apos;s registered address and the representative in
        your region (where required) are to be confirmed by counsel before launch.
      </p>

      <h2>2. Data we collect</h2>
      <h3>Account data</h3>
      <ul>
        <li>Full name, email address, phone number and country of residence.</li>
        <li>Role, account status and the administrator referral code you registered under.</li>
        <li>Password in hashed form (we never store plaintext passwords) and verification status.</li>
      </ul>
      <h3>Financial and transaction data</h3>
      <ul>
        <li>Wallet balances, ledger and transaction history, contract records and estimated output records.</li>
        <li>Deposit and withdrawal requests, amounts, assets, networks, transaction hashes, bank reference details and payout references.</li>
        <li>Saved payout destinations you choose to add, such as wallet addresses or bank account details.</li>
      </ul>
      <h3>Technical and security data</h3>
      <ul>
        <li>IP address, device and browser information, session identifiers and approximate login location.</li>
        <li>Login history, security events and an append-only administrative audit trail.</li>
      </ul>
      <h3>Support data</h3>
      <ul>
        <li>Messages you send through contact forms, support tickets and email.</li>
      </ul>

      <h2>3. How we use personal data</h2>
      <ul>
        <li>
          <strong>To provide the service:</strong> creating and administering accounts, processing deposits and
          withdrawals, activating contracts and displaying your dashboard.
        </li>
        <li>
          <strong>To operate safely and securely:</strong> authenticating users, preventing fraud and abuse,
          reviewing transactions, maintaining audit records and troubleshooting.
        </li>
        <li>
          <strong>To communicate:</strong> service notifications about deposits, withdrawals, contracts and
          security, and announcements you have not opted out of.
        </li>
        <li>
          <strong>To comply with law:</strong> record-keeping, responding to lawful requests and enforcing our
          terms.
        </li>
      </ul>
      <p>
        We do not sell personal data. Where consent is the legal basis for an optional communication, you can
        withdraw it at any time from your notification preferences.
      </p>

      <h2>4. Who can see your data</h2>
      <ul>
        <li>
          <strong>You</strong> - your profile, wallet, contracts, transactions and tickets.
        </li>
        <li>
          <strong>Your referring administrator</strong> - the staff member whose referral code you registered with,
          for support and oversight of their referral book.
        </li>
        <li>
          <strong>The root administrator</strong> - platform-wide access for operations, finance and compliance.
        </li>
        <li>
          <strong>Staff with a specific role</strong> - finance staff for payment review, support staff for
          tickets, and compliance staff for audits, each limited to what their role requires.
        </li>
        <li>
          <strong>Service providers</strong> - hosting, database, email delivery and infrastructure providers who
          process data on our behalf under contract.
        </li>
        <li>
          <strong>Authorities</strong> - where required by law or to protect rights and safety.
        </li>
      </ul>
      <p>
        Other administrators cannot see your account. Access by staff is logged in the audit trail. Administrative
        staff cannot edit or delete audit records.
      </p>

      <h2>5. Cookies and session storage</h2>
      <p>
        We use strictly necessary cookies to keep you signed in and to protect forms against cross-site request
        forgery. We do not currently use advertising cookies or third-party tracking pixels. If analytics or
        non-essential cookies are added, this policy and a consent mechanism will be updated before they are used.
      </p>

      <h2>6. Retention</h2>
      <ul>
        <li>Account and profile data is kept while your account is active and for a period after closure as required by law.</li>
        <li>Transaction, contract and payout records are kept for the period required for financial and tax record-keeping.</li>
        <li>Security and audit logs are kept for as long as needed to investigate incidents and demonstrate compliance.</li>
        <li>
          Exact retention periods by data category and jurisdiction are to be confirmed by counsel and recorded
          here before launch.
        </li>
      </ul>

      <h2>7. Security</h2>
      <p>
        We apply access controls, row-level database security, session management and audit logging designed to
        protect personal data. No method of transmission or storage is completely secure; you should protect your
        password and verification codes and tell us immediately about suspected unauthorised access.
      </p>

      <h2>8. Your rights</h2>
      <p>
        Depending on your jurisdiction you may have the right to access, correct or delete personal data, to object
        to or restrict certain processing, to data portability and to complain to a supervisory authority. To make a
        request, contact <strong>support@minecore.io</strong>. We may need to verify your identity before acting on a
        request.
      </p>

      <h2>9. International transfers</h2>
      <p>
        Our service providers may process data in countries other than your own. Where required, we will use
        appropriate safeguards for international transfers. The specific transfer mechanisms are to be confirmed
        with counsel before launch.
      </p>

      <h2>10. Changes to this policy</h2>
      <p>
        We may update this Privacy Policy to reflect changes in our practices or the law. Material changes will be
        communicated through the Platform or by email. The effective date above will always show when the policy
        last changed.
      </p>

      <h2>11. Contact</h2>
      <p>
        Privacy questions can be sent through the <Link href="/contact">contact page</Link>, by opening a support
        ticket from your dashboard, or by emailing <strong>support@minecore.io</strong>.
      </p>
    </>
  );
}
