#!/usr/bin/env node
/**
 * Builds the WebGL slab textures for the machine-detail 3D figure.
 * Source: public/images/design-refresh/hardware-*.jpg (Pexels License).
 * Output: public/textures/slab/<photoKey>.webp (1024x768, 4:3, lightly graded)
 *         public/textures/slab-manifest.json (sizes, hashes, source credits)
 *
 * Re-run:  node scripts/build-slab-textures.mjs
 * Verify:  node scripts/build-slab-textures.mjs --check   (no writes, exits 1 on drift)
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "public", "images", "design-refresh");
const outDir = path.join(root, "public", "textures", "slab");
const manifestPath = path.join(root, "public", "textures", "slab-manifest.json");
const check = process.argv.includes("--check");

/** Hardware photos that can appear on a machine-detail slab (see ART_PHOTOS in lib/visual/photos.ts). */
const KEYS = [
  "hardware-gpu-white",
  "hardware-gpu-triple-fan",
  "hardware-gpu-dual",
  "hardware-gpu-stacked",
  "hardware-liquid-cooler",
  "hardware-liquid-cooler-rgb",
  "hardware-liquid-cooler-display",
  "hardware-gpu-fan-macro",
  "hardware-rack-units",
];

const FILTER =
  "scale=1024:768:force_original_aspect_ratio=increase,crop=1024:768,eq=saturation=0.82:contrast=1.06:brightness=-0.07";
const QUALITY = "78";
/** Per-key quality overrides keep every derivative under the 140 KB QA budget. */
const QUALITY_OVERRIDES = { "hardware-gpu-white": "60" };

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

const outputs = [];
for (const key of KEYS) {
  const input = path.join(srcDir, `${key}.jpg`);
  const name = `${key}.webp`;
  const output = path.join(outDir, name);
  const quality = QUALITY_OVERRIDES[key] ?? QUALITY;
  if (!existsSync(input)) throw new Error(`Missing source photo: ${input}`);

  if (!check) {
    mkdirSync(outDir, { recursive: true });
    execFileSync(
      "ffmpeg",
      ["-y", "-loglevel", "error", "-i", input, "-vf", FILTER, "-frames:v", "1", "-c:v", "libwebp", "-quality", quality, output],
      { stdio: "inherit" },
    );
  }
  const buf = readFileSync(output);
  outputs.push({
    key,
    path: `/textures/slab/${name}`,
    width: 1024,
    height: 768,
    quality: Number(quality),
    bytes: buf.length,
    sha256: sha256(buf),
    source: { file: `public/images/design-refresh/${key}.jpg`, licence: "Pexels License" },
  });
}

const manifest = {
  schema: 1,
  generator: "scripts/build-slab-textures.mjs",
  settings: {
    width: 1024,
    height: 768,
    format: "webp",
    quality: Number(QUALITY),
    qualityOverrides: QUALITY_OVERRIDES,
    filter: FILTER,
  },
  outputs,
};

if (check) {
  const prev = JSON.parse(readFileSync(manifestPath, "utf8"));
  const same =
    prev.outputs?.length === outputs.length &&
    prev.outputs.every((o, i) => o.sha256 === outputs[i].sha256 && o.bytes === outputs[i].bytes);
  if (!same) {
    console.error("slab textures out of date — run node scripts/build-slab-textures.mjs");
    process.exit(1);
  }
  console.log(`slab textures OK (${outputs.length} files, ${(outputs.reduce((a, o) => a + o.bytes, 0) / 1024).toFixed(0)} KB)`);
} else {
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`wrote ${outputs.length} slab textures (${(outputs.reduce((a, o) => a + o.bytes, 0) / 1024).toFixed(0)} KB)`);
}
