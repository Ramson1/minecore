import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export const metadata: Metadata = {
  title: "Mining Risk Disclosure",
  description:
    "Read the MineCore Mining Risk Disclosure: variable output, network difficulty, coin price volatility, downtime, contract commitment and platform risks.",
  alternates: { canonical: "/legal/mining-risk-disclosure" },
};

const EFFECTIVE = "22 December 2026";
const VERSION = "1.0";

export default function RiskDisclosurePage() {
  return (
    <>
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-gold">Risk</p>
      <h1 className="mt-2 font-display text-[30px] font-extrabold tracking-[-0.03em] text-ink">Mining Risk Disclosure</h1>
      <p className="mt-2 text-[13px] text-muted-strong">
        Version: {VERSION} &middot; Effective date: {EFFECTIVE}
      </p>

      <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#ecdcbd] bg-[#fbf7ef] p-4 text-[13.5px] leading-relaxed text-[#5c4720]">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#8b683e]" />
        <div>
          <strong className="text-ink">Read this before renting.</strong> Mining capacity rental is risky. The
          estimated output shown anywhere on MineCore is an illustration, not a promise. You can lose money on a
          contract, including the full rental cost, if output is lower than expected or zero. Only commit funds you
          can afford to have tied up for the full contract term.
        </div>
      </div>

      <h2>1. No guaranteed returns</h2>
      <p>
        MineCore does not guarantee any level of mining output, revenue, yield or profit. Every figure labelled
        &ldquo;estimated&rdquo;, &ldquo;illustrative&rdquo; or &ldquo;projected&rdquo; is based on assumptions that
        may not hold. Past performance of a machine or network is not a reliable indicator of future results.
      </p>

      <h2>2. Network difficulty and protocol changes</h2>
      <p>
        Mining difficulty adjusts over time based on the total hashrate on a network. When difficulty rises, the
        same machine earns less. Protocol changes, including halving events, algorithm changes or network upgrades,
        can reduce rewards or change how a machine can participate. Some networks also reduce or eliminate mining
        rewards over time.
      </p>

      <h2>3. Coin price volatility</h2>
      <p>
        Mining rewards are denominated in a cryptocurrency but your rental cost is paid in US dollars. A fall in
        the coin&apos;s price reduces the USD value of the same amount of output, and can make a contract unprofitable
        even when the machine is running normally. Crypto prices can move sharply and without warning.
      </p>

      <h2>4. Operational risk and downtime</h2>
      <ul>
        <li>Machines can fail, require repair or be taken offline for scheduled or emergency maintenance.</li>
        <li>Hosting facilities can experience power interruptions, cooling failures, network outages or connectivity problems.</li>
        <li>Pool luck, orphaned blocks and reward variance mean day-to-day output fluctuates around any average.</li>
        <li>Supply-chain delays can affect replacement parts and repair times.</li>
      </ul>
      <p>
        Downtime reduces actual output compared with estimates. The platform operations policy determines how
        interrupted periods are treated; it does not turn estimates into guarantees.
      </p>

      <h2>5. Contract commitment</h2>
      <p>
        Rental cost is reserved from your available cash balance when a contract is activated and is earned over
        the term. Early termination may not be available, or may be subject to a fee. You should not rent with funds
        you may need before the contract ends.
      </p>

      <h2>6. Payment, custody and counterparty risk</h2>
      <ul>
        <li>Deposits and withdrawals are reviewed manually; processing can take time and may require additional verification.</li>
        <li>Crypto transfers are irreversible. Sending an asset on the wrong network or to a wrong address can result in permanent loss.</li>
        <li>Third-party services including payment networks, blockchain networks, banks and hosting providers can fail or become unavailable.</li>
        <li>Holding assets on a platform carries custody risk that differs from holding them in your own wallet.</li>
      </ul>

      <h2>7. Regulatory and legal risk</h2>
      <p>
        The legal and regulatory treatment of crypto assets and mining varies by country and can change. New laws,
        tax rules, sanctions requirements or restrictions could affect your ability to use the Platform, the
        availability of certain machines or the value of your assets. You are responsible for understanding and
        complying with the rules that apply to you, including tax obligations.
      </p>

      <h2>8. Platform and account risk</h2>
      <ul>
        <li>Accounts may be suspended or restricted for security, compliance or breach of the Terms.</li>
        <li>Withdrawals may be held for additional verification before payout.</li>
        <li>Security incidents cannot be ruled out despite reasonable controls, and credentials you fail to protect can be used to access your account.</li>
        <li>Machine availability and platform fees can change prospectively.</li>
      </ul>

      <h2>9. No financial, legal or tax advice</h2>
      <p>
        Nothing on MineCore is financial, investment, legal or tax advice or a recommendation to rent any machine.
        Estimates are illustrative calculations, not advice. Consider seeking independent advice appropriate to your
        circumstances, and read the <Link href="/legal/terms">Terms of Service</Link> and{" "}
        <Link href="/legal/privacy">Privacy Policy</Link> alongside this disclosure.
      </p>

      <p className="mt-6 rounded-xl border border-line bg-[#f8fafc] p-4 text-[13px] text-[#3a4a5d]">
        By confirming a rental you acknowledge that you have read this Mining Risk Disclosure and understand that
        estimated output is variable and not guaranteed.
      </p>
    </>
  );
}
