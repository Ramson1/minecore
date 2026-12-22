import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Cpu, Info, ShieldAlert } from "lucide-react";

import { MachineForm } from "@/components/forms/admin-forms";
import { Alert, Card, CardHeader, PageHeader, RiskNote } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Add machine",
  description: "Add a new mining machine to the MineCore fleet catalog.",
};

export default async function AdminMachineNewPage() {
  const admin = await requireAdmin("machines.manage");

  return (
    <div>
      <Link
        href="/admin/machines"
        className="mb-4 inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-muted-strong transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to machines
      </Link>

      <PageHeader
        eyebrow="Mining fleet"
        title="Add a machine"
        description="Create a new hardware listing. Specifications, capacity and pricing feed directly into the marketplace, checkout calculator and customer contracts."
      />

      <div className="grid gap-5 lg:grid-cols-[1.65fr_1fr] lg:items-start">
        <Card>
          <CardHeader
            title="Machine configuration"
            description="All fields marked with an asterisk are required. Estimated output is illustrative only."
            icon={Cpu}
          />
          <div className="border-t border-line px-5 py-5 sm:px-6">
            <MachineForm />
          </div>
        </Card>

        <div className="space-y-4 lg:sticky lg:top-24">
          <Alert tone="info" icon={Info} title="Estimated output rule">
            <span className="text-[12.5px] leading-relaxed">
              The estimated daily output per unit is a planning figure based on current network conditions and coin price.
              It is displayed to customers with risk disclosures and <strong>must never be presented as guaranteed</strong>.
            </span>
          </Alert>

          <Card>
            <CardHeader title="How checkout uses these values" icon={ShieldAlert} />
            <ul className="space-y-2.5 border-t border-line px-5 py-4 text-[12.5px] leading-relaxed text-muted-strong sm:px-6">
              <li>
                <strong className="text-ink">Total cost</strong> = capacity × price per unit/day × duration days, plus the
                configured service fee.
              </li>
              <li>
                <strong className="text-ink">Available capacity</strong> is reduced when a customer rents and restored
                when a contract completes or is cancelled.
              </li>
              <li>
                <strong className="text-ink">Duration limits</strong> are clamped to the platform rental settings as well as
                the machine&apos;s own minimum and maximum.
              </li>
              <li>
                <strong className="text-ink">Status</strong> — only <em>Active</em> machines are visible and rentable on the
                public marketplace. Use <em>Maintenance</em> for scheduled work and <em>Inactive</em> to retire a listing
                without deleting it.
              </li>
              <li>
                <strong className="text-ink">Supported coins</strong> are comma-separated symbols (e.g. BTC, BCH, BSV). The
                primary coin drives payout records.
              </li>
            </ul>
          </Card>

          <RiskNote>
            Adding or editing a machine is recorded in the administrator audit trail with your identity (
            {admin.fullName}).
          </RiskNote>
        </div>
      </div>
    </div>
  );
}
