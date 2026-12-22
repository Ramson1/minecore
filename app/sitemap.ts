import type { MetadataRoute } from "next";

import { listMachines } from "@/lib/repo";

const base = (process.env.NEXT_PUBLIC_APP_URL ?? "https://minecore.io").replace(/\/$/, "");

async function getBuildData() {
  "use cache";
  return { now: new Date(), machines: listMachines() };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { now, machines } = await getBuildData();

  const staticPaths: Array<{ path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" | "yearly" }> = [
    { path: "", priority: 1, changeFrequency: "weekly" },
    { path: "/machines", priority: 0.9, changeFrequency: "daily" },
    { path: "/how-it-works", priority: 0.8, changeFrequency: "monthly" },
    { path: "/about", priority: 0.7, changeFrequency: "monthly" },
    { path: "/faq", priority: 0.7, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
    { path: "/legal/terms", priority: 0.4, changeFrequency: "yearly" },
    { path: "/legal/privacy", priority: 0.4, changeFrequency: "yearly" },
    { path: "/legal/mining-risk-disclosure", priority: 0.4, changeFrequency: "yearly" },
  ];

  const machineEntries = machines
    .filter((m) => m.status === "active")
    .map((m) => ({
      url: `${base}/machines/${m.slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.75,
    }));

  return [
    ...staticPaths.map((p) => ({
      url: `${base}${p.path}`,
      lastModified: now,
      changeFrequency: p.changeFrequency,
      priority: p.priority,
    })),
    ...machineEntries,
  ];
}
