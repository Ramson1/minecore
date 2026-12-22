import type { Metadata } from "next";
import Link from "next/link";

import { LEGAL_EFFECTIVE_DATE, TERMS_VERSION } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description:
    "MineCore Terms and Conditions (v1.0): accounts and referral onboarding, mining capacity rental contracts, deposits, withdrawals, estimated output, acceptable use and liability.",
  alternates: { canonical: "/legal/terms" },
};

export default function TermsPage() {
  return (
    <>
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-gold">Legal</p>
      <h1 className="mt-2 font-display text-[30px] font-extrabold tracking-[-0.03em] text-ink">Terms and Conditions</h1>
      <p className="mt-2 text-[13px] text-muted-strong">
        Version: {TERMS_VERSION} &middot; Effective date: {LEGAL_EFFECTIVE_DATE}
      </p>

      <div className="mt-7 rounded-xl border border-line bg-[#f8fafc] p-4 text-[13px] leading-relaxed text-[#3a4a5d]">
        <strong className="text-ink">Plain-language summary.</strong> MineCore rents mining capacity to customers
        under fixed-term contracts (subscriptions). Rental costs are fixed when a contract starts; estimated mining
        output is not guaranteed and you can lose the rental cost. Deposits and withdrawals are reviewed by our team.
        You must be at least 18 years old and must follow the acceptable-use rules below. By creating an account and
        ticking the acceptance box at sign-up, you agree to these Terms, the Privacy Policy and the Mining Risk
        Disclosure.
      </div>

      <h2>1. Acceptance of these Terms</h2>
      <p>
        These Terms and Conditions (&ldquo;Terms&rdquo;) govern the MineCore platform, website, customer dashboard and
        related services (together, the &ldquo;Platform&rdquo;), operated by MineCore Infrastructure Ltd.
        (&ldquo;MineCore&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). By creating an account, ticking the acceptance box
        at sign-up, or using the Platform, you agree to these Terms, the{" "}
        <Link href="/legal/privacy">Privacy Policy</Link> and the{" "}
        <Link href="/legal/mining-risk-disclosure">Mining Risk Disclosure</Link>. If you do not agree, do not create
        an account or use the Platform.
      </p>

      <h2>2. Eligibility and accounts</h2>
      <ul>
        <li>You must be at least 18 years old and legally able to enter into binding contracts in your jurisdiction.</li>
        <li>
          Customer accounts are opened with a valid administrator referral code. Your account is registered under the
          administrator whose code you used. That administrator and the root administrator can view your account for
          support and compliance purposes.
        </li>
        <li>You must give accurate registration details and keep them current.</li>
        <li>
          You are responsible for keeping your password, email verification codes and devices secure. Notify support
          immediately if you believe your account has been accessed without authorisation.
        </li>
        <li>
          We may refuse, suspend or restrict an account for security, compliance, suspected fraud or breach of these
          Terms. Staff actions are recorded in the audit trail.
        </li>
      </ul>

      <h2>3. The service</h2>
      <p>
        MineCore owns or operates mining hardware and makes a portion of its capacity available to customers for fixed
        terms (a &ldquo;Contract&rdquo; or &ldquo;Subscription&rdquo;). Renting capacity does not give you ownership of
        any machine, physical possession of equipment, or any share, security or investment product. MineCore is not a
        bank, custodian, exchange, investment adviser or collective investment scheme.
      </p>
      <p>
        Capacity shown on the Platform is indicative until a Contract is confirmed. A Contract is formed when the
        Platform reserves the rental cost from your available balance, reduces the machine&apos;s available capacity
        and records the Contract in your dashboard.
      </p>

      <h2>4. Pricing, fees and payment</h2>
      <ul>
        <li>Rental pricing is shown per capacity unit per day and is fixed for a Contract when confirmed. A service fee, shown as a percentage of rental cost at checkout, is added to each Contract.</li>
        <li>Deposits can be made in supported crypto assets or by bank transfer. Crypto deposits are credited after the required confirmations and review. Bank deposits are matched using the deposit reference shown on the deposit screen.</li>
        <li>Withdrawal fees and minimum amounts are shown before you submit a withdrawal. Withdrawals are reviewed and may be held for additional verification.</li>
        <li>You are responsible for sending assets on the correct network and giving accurate destination details. Assets sent on the wrong network or to the wrong address may be lost permanently.</li>
        <li>All fees and limits come from the live platform configuration and may change for future transactions.</li>
      </ul>

      <h2>5. Mining output - no guarantee</h2>
      <p>
        Any output, revenue, yield or return figure shown on the Platform is an estimate derived from machine
        specifications, network conditions and reference prices. It is illustrative only and is not a forecast, promise
        or guarantee of future results. Actual output may be lower than any estimate or may be zero. You should read
        the <Link href="/legal/mining-risk-disclosure">Mining Risk Disclosure</Link> in full before renting. You can
        lose the full rental cost.
      </p>

      <h2>6. Contract term, cancellation and suspension</h2>
      <ul>
        <li>Contracts run for the fixed number of days selected at checkout.</li>
        <li>
          Administrators may suspend or cancel a Contract where these Terms, the operations policy, the law or a
          security or compliance review require it. If an active Contract is cancelled, any unearned reserved amount
          is returned to your available balance and recorded in your transaction ledger.
        </li>
        <li>
          When a Contract reaches its end date it is completed automatically and the rented capacity is released. If
          auto-renew is enabled for your account, a new term starts only where you have agreed to it.
        </li>
        <li>Early termination by a customer, where offered, may be subject to the early-termination fee shown in the platform settings.</li>
      </ul>

      <h2>7. Deposits, withdrawals and wallet</h2>
      <ul>
        <li>Your wallet shows available and locked balances. Funds are locked while held for a withdrawal review or reserved for an active Contract.</li>
        <li>A withdrawal request moves the requested amount from available to locked. On approval and payout it leaves the wallet. On rejection the held amount returns to available.</li>
        <li>Identity verification (KYC) must be complete before withdrawals. We may request more information before approving a deposit or withdrawal.</li>
      </ul>

      <h2>8. Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>use the Platform for any unlawful purpose, including money laundering, terrorist financing or sanctions evasion;</li>
        <li>impersonate another person, administrator or support agent, or create accounts through invalid referral codes;</li>
        <li>attempt to access another customer&apos;s account, probe or bypass access controls, or interfere with platform security;</li>
        <li>use automated means to scrape, overload or disrupt the Platform except as permitted by written agreement;</li>
        <li>infringe the rights of MineCore or third parties.</li>
      </ul>

      <h2>9. Suspension and termination</h2>
      <p>
        We may suspend, restrict or close an account or Contract where we reasonably believe there is a security risk,
        a breach of these Terms, a legal or regulatory requirement, or a failed verification check. Where permitted by
        law we will give notice and explain the reason. Funds not subject to a lawful hold remain yours and can be
        withdrawn after verification.
      </p>

      <h2>10. Availability and changes to the Platform</h2>
      <p>
        The Platform is provided on an &ldquo;as available&rdquo; basis. We may perform maintenance, change features and
        change fees and limits for the future. We do not warrant that the Platform will be uninterrupted or error-free.
        Machines may be taken offline for maintenance; the platform operations policy determines how affected periods
        are treated.
      </p>

      <h2>11. Intellectual property</h2>
      <p>
        The MineCore name, logo, interface, text and software are owned by MineCore or its licensors. You receive a
        limited, non-transferable right to use the Platform for your own lawful use. You may not copy, resell or
        reverse engineer the Platform except as permitted by law.
      </p>

      <h2>12. Limitation of liability</h2>
      <p>
        To the fullest extent permitted by law, MineCore is not liable for indirect, incidental, special or
        consequential losses, including loss of profits, loss of digital assets or loss of data, arising from use of
        the Platform or from mining output being lower than estimated. Nothing in these Terms excludes liability that
        cannot be excluded by law.
      </p>

      <h2>13. Changes to these Terms</h2>
      <p>
        We may update these Terms for legal, regulatory or operational reasons. Material changes are communicated
        through the Platform or by email before they take effect. Continued use after the effective date means you
        accept the updated Terms. The version you accepted at sign-up is recorded with your account.
      </p>

      <h2>14. Governing law and disputes</h2>
      <p>
        These Terms are governed by the laws of the jurisdiction stated by MineCore on its website at the time of the
        dispute. The operator&apos;s registered address and dispute forum are to be confirmed by counsel before launch.
        Nothing here removes consumer rights you have under mandatory local law.
      </p>

      <h2>15. Contact</h2>
      <p>
        Questions about these Terms can be sent through the <Link href="/contact">contact page</Link> or to{" "}
        <strong>support@minecore.io</strong>.
      </p>

      <p className="mt-6 rounded-xl border border-line bg-[#f8fafc] p-4 text-[13px] text-[#3a4a5d]">
        By ticking the acceptance box at sign-up you confirm that you have read and agree to these Terms and
        Conditions, the Privacy Policy and the Mining Risk Disclosure.
      </p>
    </>
  );
}
