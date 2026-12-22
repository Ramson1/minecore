import type { Metadata } from "next";
import {
  ArrowRight,
  FileLock2,
  Filter,
  KeyRound,
  Search,
  ShieldCheck,
  ShieldHalf,
  X,
} from "lucide-react";

import {
  Alert,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  Input,
  PageHeader,
  StatCard,
  Button,
  ButtonLink,
} from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { roleLabel } from "@/lib/constants";
import { getVisibleAudit } from "@/lib/repo";
import { formatDateTime, timeAgo } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Audit trail",
  description: "Append-only, hash-chained record of administrator actions.",
};

const shortHash = (hash: string) => `${hash.slice(0, 10)}…${hash.slice(-6)}`;

export const instant = false;

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const admin = await requireAdmin("audit.view");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const query = q.toLowerCase();

  const all = getVisibleAudit(admin).sort((a, b) => b.seq - a.seq);
  const filtered = query
    ? all.filter((a) =>
        `${a.seq} ${a.adminName} ${a.adminRole} ${a.action} ${a.targetType} ${a.targetLabel} ${a.summary} ${a.ip}`
          .toLowerCase()
          .includes(query),
      )
    : all;

  const visible = filtered.slice(0, 150);
  const hiddenCount = filtered.length - visible.length;
  const adminCount = new Set(all.map((a) => a.adminId)).size;
  const latestSeq = all.length > 0 ? all[0].seq : 0;
  const fullTrail = admin.role === "super_admin" || admin.role === "compliance";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance"
        title="Audit trail"
        description="Every administrative action is written to an append-only, hash-chained ledger. Entries cannot be edited or deleted; each hash covers the previous entry."
        actions={
          <Badge tone={fullTrail ? "gold" : "neutral"} dot>
            {fullTrail ? "Full trail access" : "Scoped to your book"}
          </Badge>
        }
      />

      <Alert tone="info" icon={FileLock2} title="Append-only ledger">
        Records are immutable. To correct a mistake, post a new compensating action — it will appear as a new entry
        with its own sequence number and hash. Sequence #{latestSeq || "—"} is the latest entry in your scope.
      </Alert>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Visible entries" value={all.length.toLocaleString("en-US")} icon={ShieldHalf} tone="default" hint="Within your scope" />
        <StatCard label="Latest sequence" value={`#${latestSeq}`} icon={ShieldCheck} tone="gold" hint="Most recent ledger entry" />
        <StatCard label="Administrators" value={adminCount.toLocaleString("en-US")} icon={KeyRound} tone="info" hint="Distinct admins represented" />
        <StatCard
          label="Matching entries"
          value={filtered.length.toLocaleString("en-US")}
          icon={Filter}
          tone="default"
          hint={q ? `Search: “${q}”` : "No search applied"}
        />
      </div>

      <Card>
        <CardHeader
          icon={Filter}
          title="Search the audit trail"
          description="Search by administrator, action, target, summary, sequence or IP."
        />
        <div className="px-5 pb-5 sm:px-6">
          <form method="get" className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-strong" />
              <Input
                name="q"
                defaultValue={q}
                placeholder="e.g. financial.adjustment, Tunde Bakare, deposit.confirm…"
                className="pl-9"
                aria-label="Search audit trail"
              />
            </div>
            <Button type="submit" variant="primary" size="md">
              <Search className="h-4 w-4" /> Search
            </Button>
            {q && (
              <ButtonLink href="/admin/audit" variant="outline" size="md">
                <X className="h-4 w-4" /> Clear
              </ButtonLink>
            )}
          </form>
        </div>
      </Card>

      <Card>
        <CardHeader
          icon={ShieldHalf}
          title="Ledger entries"
          description={
            hiddenCount > 0
              ? `Showing the newest ${visible.length} of ${filtered.length} matching entries. Refine your search to narrow the list.`
              : "Newest entries first."
          }
        />

        {filtered.length === 0 ? (
          <EmptyState
            icon={ShieldHalf}
            title={q ? "No entries match your search" : "No audit entries yet"}
            description={
              q
                ? "Try a broader term, an action code, or an administrator name."
                : "Administrative actions will be recorded here as they happen."
            }
            action={
              q ? (
                <ButtonLink href="/admin/audit" variant="outline" size="sm">
                  Clear search
                </ButtonLink>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[1000px] text-left text-[13px]">
                <thead>
                  <tr className="border-y border-line bg-[#fafbfd] text-[11.5px] uppercase tracking-[0.08em] text-muted-strong">
                    <th className="px-5 py-2.5 font-semibold">Seq</th>
                    <th className="px-4 py-2.5 font-semibold">When</th>
                    <th className="px-4 py-2.5 font-semibold">Administrator</th>
                    <th className="px-4 py-2.5 font-semibold">Action &amp; target</th>
                    <th className="px-4 py-2.5 font-semibold">Change</th>
                    <th className="px-4 py-2.5 font-semibold">IP</th>
                    <th className="px-5 py-2.5 font-semibold">Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visible.map((a) => (
                    <tr key={a.id} className="align-top hover:bg-[#fafbfd]">
                      <td className="num px-5 py-3 font-mono text-[12px] font-semibold text-ink">#{a.seq}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <p className="font-medium text-ink">{formatDateTime(a.createdAt)}</p>
                        <p className="text-[11.5px] text-muted-strong">{timeAgo(a.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">{a.adminName}</p>
                        <Badge tone="gold" className="mt-1">
                          {roleLabel(a.adminRole)}
                        </Badge>
                      </td>
                      <td className="max-w-[320px] px-4 py-3">
                        <p className="font-mono text-[12px] text-royal">{a.action}</p>
                        <p className="mt-1 text-[12.5px] leading-snug text-ink">{a.summary}</p>
                        <p className="mt-1 text-[11.5px] text-muted-strong">
                          {a.targetType} · {a.targetLabel}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {a.before === null && a.after === null ? (
                          <span className="text-muted-strong">—</span>
                        ) : (
                          <div className="space-y-1 text-[12px]">
                            {a.before !== null && (
                              <p className="rounded-md bg-[#fdeeee] px-2 py-1 font-mono text-[11.5px] text-[#8f2f2f] line-through decoration-[#c98a8a]">
                                {a.before}
                              </p>
                            )}
                            {a.after !== null && (
                              <p className="rounded-md bg-[#e9f7f0] px-2 py-1 font-mono text-[11.5px] text-[#0f6b46]">
                                {a.after}
                              </p>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="num px-4 py-3 font-mono text-[12px] text-ink">{a.ip}</td>
                      <td className="px-5 py-3">
                        <span
                          className="inline-block rounded-md bg-[#f1f4f8] px-2 py-1 font-mono text-[11px] text-muted-strong"
                          title={a.hash}
                        >
                          {shortHash(a.hash)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-line lg:hidden">
              {visible.map((a) => (
                <div key={a.id} className="px-4 py-4 sm:px-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink">{a.adminName}</p>
                      <p className="text-[11.5px] text-muted-strong">
                        {roleLabel(a.adminRole)} · {formatDateTime(a.createdAt)}
                      </p>
                    </div>
                    <Badge tone="neutral" className="num shrink-0 font-mono">
                      #{a.seq}
                    </Badge>
                  </div>
                  <p className="mt-2 font-mono text-[12px] text-royal">{a.action}</p>
                  <p className="mt-1 text-[13px] leading-snug text-ink">{a.summary}</p>
                  <p className="mt-1 text-[11.5px] text-muted-strong">
                    {a.targetType} · {a.targetLabel}
                  </p>
                  {(a.before !== null || a.after !== null) && (
                    <div className="mt-2 space-y-1 text-[12px]">
                      {a.before !== null && (
                        <p className="rounded-md bg-[#fdeeee] px-2 py-1 font-mono text-[11.5px] text-[#8f2f2f] line-through decoration-[#c98a8a]">
                          {a.before}
                        </p>
                      )}
                      {a.after !== null && (
                        <p className="rounded-md bg-[#e9f7f0] px-2 py-1 font-mono text-[11.5px] text-[#0f6b46]">
                          {a.after}
                        </p>
                      )}
                    </div>
                  )}
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11.5px] text-muted-strong">
                    <span className="num font-mono">{a.ip}</span>
                    <span className="rounded-md bg-[#f1f4f8] px-2 py-0.5 font-mono" title={a.hash}>
                      {shortHash(a.hash)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>

      <nav className="flex flex-wrap gap-2 text-[13px]">
        <ButtonLink href="/admin/activity" variant="outline" size="sm">
          Activity logs <ArrowRight className="h-3.5 w-3.5" />
        </ButtonLink>
        <ButtonLink href="/admin/security" variant="outline" size="sm">
          Security monitoring <ArrowRight className="h-3.5 w-3.5" />
        </ButtonLink>
      </nav>
    </div>
  );
}
