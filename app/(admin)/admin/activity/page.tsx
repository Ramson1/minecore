import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Ban,
  CheckCircle2,
  FileClock,
  Filter,
  Search,
  X,
} from "lucide-react";

import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  Input,
  PageHeader,
  Select,
  StatCard,
  Button,
  ButtonLink,
} from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { ACTIVITY_CATEGORIES, statusLabel } from "@/lib/constants";
import { getVisibleActivity } from "@/lib/repo";
import type { ActivityResult } from "@/lib/types";
import { formatDateTime, timeAgo, titleCase } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Activity logs",
  description: "Customer and administrator activity scoped to the customers you can see.",
};

const RESULTS: ActivityResult[] = ["success", "failed", "blocked"];

const RESULT_TONE: Record<ActivityResult, "success" | "error" | "warning"> = {
  success: "success",
  failed: "error",
  blocked: "warning",
};

export const instant = false;

export default async function AdminActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; result?: string; q?: string }>;
}) {
  const admin = await requireAdmin("logs.view");
  const sp = await searchParams;

  const category = ACTIVITY_CATEGORIES.includes(sp.category as (typeof ACTIVITY_CATEGORIES)[number])
    ? (sp.category as string)
    : "";
  const result = RESULTS.includes(sp.result as ActivityResult) ? (sp.result as ActivityResult) : "";
  const q = (sp.q ?? "").trim();
  const query = q.toLowerCase();

  const all = getVisibleActivity(admin).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  const filtered = all.filter((e) => {
    if (category && e.category !== category) return false;
    if (result && e.result !== result) return false;
    if (query) {
      const hay = `${e.actorName} ${e.action} ${e.description} ${e.relatedRef ?? ""} ${e.ip} ${e.device} ${e.browser}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const counts = {
    total: all.length,
    success: all.filter((e) => e.result === "success").length,
    failed: all.filter((e) => e.result === "failed").length,
    blocked: all.filter((e) => e.result === "blocked").length,
  };
  const activeFilters = Boolean(category || result || q);
  const visible = filtered.slice(0, 120);
  const hiddenCount = filtered.length - visible.length;

  const buildHref = (nextCategory: string) => {
    const params = new URLSearchParams();
    if (nextCategory) params.set("category", nextCategory);
    if (result) params.set("result", result);
    if (q) params.set("q", q);
    const qs = params.toString();
    return qs ? `/admin/activity?${qs}` : "/admin/activity";
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance"
        title="Activity logs"
        description="Chronological record of customer, administrator and system events. Super admins see the full platform; other administrators see their own book and actions."
        actions={
          <Badge tone="neutral" dot>
            {filtered.length.toLocaleString("en-US")} of {all.length.toLocaleString("en-US")} events
          </Badge>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Visible events" value={counts.total.toLocaleString("en-US")} icon={Activity} tone="default" hint="All time, within your scope" />
        <StatCard label="Successful" value={counts.success.toLocaleString("en-US")} icon={CheckCircle2} tone="success" hint="Completed actions" />
        <StatCard label="Failed" value={counts.failed.toLocaleString("en-US")} icon={AlertTriangle} tone="warning" hint="Rejected or errored attempts" />
        <StatCard label="Blocked" value={counts.blocked.toLocaleString("en-US")} icon={Ban} tone="info" hint="Stopped by permissions or checks" />
      </div>

      <Card>
        <CardHeader icon={Filter} title="Filter activity" description="Narrow by category, result or keyword." />
        <div className="space-y-3 px-5 pb-5 sm:px-6">
          <form method="get" className="grid gap-3 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-strong" />
              <Input name="q" defaultValue={q} placeholder="Actor, action, reference, IP…" className="pl-9" aria-label="Search activity" />
            </div>
            <Select name="category" defaultValue={category} aria-label="Category">
              <option value="">All categories</option>
              {ACTIVITY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {titleCase(c)}
                </option>
              ))}
            </Select>
            <Select name="result" defaultValue={result} aria-label="Result">
              <option value="">All results</option>
              {RESULTS.map((r) => (
                <option key={r} value={r}>
                  {statusLabel(r)}
                </option>
              ))}
            </Select>
            <Button type="submit" variant="primary" size="md">
              <Filter className="h-4 w-4" /> Apply
            </Button>
          </form>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            <ButtonLink
              href={buildHref("")}
              variant={category === "" ? "primary" : "soft"}
              size="sm"
              className="shrink-0"
            >
              All
            </ButtonLink>
            {ACTIVITY_CATEGORIES.map((c) => (
              <ButtonLink
                key={c}
                href={buildHref(c)}
                variant={category === c ? "primary" : "soft"}
                size="sm"
                className="shrink-0"
              >
                {titleCase(c)}
              </ButtonLink>
            ))}
          </div>
          {activeFilters && (
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-muted-strong">
              <span>Active filters:</span>
              {category && <Badge tone="info">Category: {titleCase(category)}</Badge>}
              {result && <Badge tone={RESULT_TONE[result]}>{statusLabel(result)}</Badge>}
              {q && <Badge tone="neutral">Search: {q}</Badge>}
              <Link href="/admin/activity" className="inline-flex items-center gap-1 font-semibold text-royal hover:underline">
                <X className="h-3.5 w-3.5" /> Clear all
              </Link>
            </div>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader
          icon={FileClock}
          title="Event stream"
          description={
            hiddenCount > 0
              ? `Showing the newest ${visible.length} matching events of ${filtered.length}. Narrow the filters to see older records.`
              : "Newest events first."
          }
        />

        {filtered.length === 0 ? (
          <EmptyState
            icon={FileClock}
            title="No activity matches these filters"
            description="Try a different category, result or search term."
            action={
              activeFilters ? (
                <ButtonLink href="/admin/activity" variant="outline" size="sm">
                  Clear filters
                </ButtonLink>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px] text-left text-[13px]">
                <thead>
                  <tr className="border-y border-line bg-[#fafbfd] text-[11.5px] uppercase tracking-[0.08em] text-muted-strong">
                    <th className="px-5 py-2.5 font-semibold">Time</th>
                    <th className="px-4 py-2.5 font-semibold">Actor</th>
                    <th className="px-4 py-2.5 font-semibold">Action</th>
                    <th className="px-4 py-2.5 font-semibold">Category</th>
                    <th className="px-4 py-2.5 font-semibold">Reference</th>
                    <th className="px-4 py-2.5 font-semibold">Result</th>
                    <th className="px-5 py-2.5 font-semibold">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visible.map((e) => (
                    <tr key={e.id} className="align-top hover:bg-[#fafbfd]">
                      <td className="whitespace-nowrap px-5 py-3">
                        <p className="font-medium text-ink">{formatDateTime(e.createdAt)}</p>
                        <p className="text-[11.5px] text-muted-strong">{timeAgo(e.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">{e.actorName}</p>
                        <Badge tone={e.actorType === "admin" ? "gold" : e.actorType === "system" ? "neutral" : "info"} className="mt-1">
                          {titleCase(e.actorType)}
                        </Badge>
                      </td>
                      <td className="max-w-[280px] px-4 py-3">
                        <p className="font-mono text-[12px] text-royal">{e.action}</p>
                        <p className="mt-0.5 text-[12.5px] leading-snug text-muted-strong">{e.description}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone="neutral">{titleCase(e.category)}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        {e.relatedRef ? (
                          <span className="font-mono text-[12px] text-ink">{e.relatedRef}</span>
                        ) : (
                          <span className="text-muted-strong">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={RESULT_TONE[e.result]} dot>
                          {statusLabel(e.result)}
                        </Badge>
                      </td>
                      <td className="px-5 py-3">
                        <p className="num font-mono text-[12px] text-ink">{e.ip}</p>
                        <p className="text-[11.5px] text-muted-strong">
                          {e.device} · {e.browser}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-line md:hidden">
              {visible.map((e) => (
                <div key={e.id} className="px-4 py-4 sm:px-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{e.actorName}</p>
                      <p className="text-[11.5px] text-muted-strong">
                        {titleCase(e.actorType)} · {formatDateTime(e.createdAt)}
                      </p>
                    </div>
                    <Badge tone={RESULT_TONE[e.result]} dot className="shrink-0">
                      {statusLabel(e.result)}
                    </Badge>
                  </div>
                  <p className="mt-2 font-mono text-[12px] text-royal">{e.action}</p>
                  <p className="mt-0.5 text-[13px] leading-snug text-muted-strong">{e.description}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <Badge tone="neutral">{titleCase(e.category)}</Badge>
                    {e.relatedRef && <Badge tone="info">{e.relatedRef}</Badge>}
                  </div>
                  <p className="mt-2 text-[12px] text-muted-strong">
                    <span className="num font-mono text-ink">{e.ip}</span> · {e.device} · {e.browser}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
