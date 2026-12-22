# MineCore — 3D + Scroll-Driven Motion Layer Plan

**Status:** Final · **Date:** 2026-12-21
**Author:** organizer subagent (reconciled with `3D-RESEARCH.md` Final 2026-12-21)
**Scope:** Add a professional WebGL/3D layer and scroll-choreographed motion to the existing Next.js 16 app
without changing palette, fonts, art direction, copy, routes, RBAC, server actions or legal/`ESTIMATED` labels.
**Supersedes:** nothing. Extends `docs/design-refresh/RESEARCH.md` (§3 P6–P8, §6.5 motion tokens, §9 checklist).
**Code state:** v1 3D code already shipped (`components/three/`, `components/scroll/`, slab canvas) — this plan reconciles the research into the spec; apply rules P1–P18 reflect `3D-RESEARCH.md`.

---

## 0. Interpretation of the brief (read first)

Operator wording: *"a 3D website … HR contents and motions with the content (contents will be moving based on
scrolling effects) … professional 3D website … redesign the UI."*

| Phrase | Interpretation used in this plan | Why |
|---|---|---|
| "HR contents" | Read as **"rich/hero contents"** — content blocks (headline, lead, chips, photos, steps) that move *with* the scroll, not an HR/people module. | MineCore has no HR surface; an HR module would be a new product area, not a UI layer. **Confirm at §12 D1.** |
| "3D website" | A **restrained WebGL layer on the marketing surface**: photo-depth hero, 3D hardware slab on machine detail, scroll-choreographed chapters. Not a full-3D world, not a game. | RESEARCH §1: "institutional luxury infrastructure"; neon/glow/coin 3D is explicitly rejected. |
| "redesign the UI" | **Recompose the marketing pages around the 3D/scroll layer** (hero becomes a scroll stage; chapters get scrub choreography). App/dashboard gets CSS-only polish. Design tokens, type scale and components stay. | Hard constraint: palette, fonts, art direction stay. A full visual redesign is a separate brief. **Confirm at §12 D2.** |

Guardrails that never bend (from the brief): no neon cyberpunk, no fake HUDs, no spinning coins, no fabricated UI
or statistics; real photos/catalogue data only; `prefers-reduced-motion` and low-end mobile degrade gracefully;
nothing is committed.

---

## 1. Verified current state (2026-12-21)

Read from the working tree, not assumed:

- **Stack:** Next.js 16.5.3 (App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`),
  React 19.3.1, Tailwind 4.3.3 via `@tailwindcss/turbopack`, TypeScript strict, ESLint 10.
- **Baseline is green:** `npx tsc --noEmit --incremental false` exits 0 with the new dependencies installed;
  `PROJECT_PROGRESS.md` records `npm run lint` clean and `npm run build` 58/58 pages.
- **Dependencies are already installed and saved** (package.json + package-lock.json modified at 14:43 today —
  by another session, not this one): `three@0.188.0`, `@react-three/fiber@9.8.2`, `@react-three/drei@10.7.9`,
  `gsap@3.15.1`, `lenis@1.3.32`, dev `@types/three@0.187.0`. No code imports them yet.
- **Motion folders already exist:** `components/three/` (slab-canvas.tsx, slab-3d.tsx, data-hall.tsx,
  aisle-canvas.tsx, aisle-3d.tsx) and `components/scroll/` are present; `lib/motion/` is planned at M0.
  `scripts/` has `build-slab-textures.mjs` and `qa/shoot.mjs`.
- **3D code already built:** slab canvas + lazy wrapper with reduced-motion/max-width guard and navy radial-plate
  poster; `HardwarePhoto` → slab texture mapping on `/machines/[slug]`; textures 9 slabs (62 KB) in
  `public/textures/slab/` with `slab-manifest.json`. App mounts `<Slab3D src={slabSrc} />` over `HardwarePhoto` in
  the machine-detail hero figure.
- **Existing motion is CSS-first** (`app/globals.css` lines ~799–1101: hero line masks, `[data-reveal]`, ticker,
  conic arc, step panels; `components/visual/motion-boot.tsx` adds `html.motion-ok`, IntersectionObservers, and
  honours reduced motion). This system stays; the new layer sits beside it.
- **Existing sticky usage** already in the tree: `ProcessSteps` left column (`lg:sticky`), machine-detail rental
  panel (`lg:sticky`), legal nav (`lg:sticky`).
- **Conflicts found that the plan must neutralise:**
  1. `html { scroll-behavior: smooth }` in `app/globals.css` (line 116) fights Lenis.
  2. `html, body { overflow-x: hidden }` (lines 118, 130) can break `position: sticky`; switch to
     `overflow-x: clip` if the sticky hero stage misbehaves (verify at M2).
  3. `ProcessSteps.goTo()` uses `scrollIntoView({ behavior: "smooth" })` — conflicts with Lenis (see §4.5).
  4. `components/app-shell.tsx` line 565 uses class `lc-anim` that has **no CSS definition anywhere** (dead hook).
  5. `lib/visual/photos.ts` header points to `docs/design-refresh/CREDITS.md` and
     `public/images/design-refresh/photo-manifest.json` — **neither file exists**.
  6. `app/(marketing)/layout.tsx`, `app/(customer)/layout.tsx`, `app/(admin)/layout.tsx` all set
     `export const instant = false` to keep `usePathname()` inside Suspense under `cacheComponents`.
  7. With `cacheComponents`, Next 16 keeps recently visited routes mounted **hidden** via React `<Activity>`;
     effects are cleaned up on hide and re-run on show. Every new effect must be cleanup-complete and idempotent.
- **Photo masters:** 22 JPEGs in `public/images/design-refresh/` (179 KB–1.1 MB; hero aisle is 284 KB). No
  textures folder. `ffmpeg`/`ffprobe` are available on this machine; `sharp` is not installed.
- **Working tree is dirty and uncommitted.** Do not commit, reset or reinstall.

---

## 2. Dependency plan

All five runtime packages are **already in `package.json`**; this section records why each is used, the real
compatibility facts, the bundle cost, and the fallback if one is unusable.

| Package | Installed | Role | Compatibility facts (verified in `node_modules`) | Fallback if unusable |
|---|---|---|---|---|
| `three` | 0.188.0 | WebGL renderer. Used directly; **no addons** in v1 (no GLTF/DRACO/Troika/postprocessing). | ESM (`three.module.js` + `three.core.js`). Unminified source gzip = **433 KB** (135 + 298). Exports `./addons/*` if ever needed. | Drop WebGL: CSS 3D parallax planes (`transform-style: preserve-3d`) inside the same `[data-scene]` wrapper. Scene code is isolated in `components/three/` so this is a one-folder swap. |
| `@react-three/fiber` | 9.8.2 | React renderer for three. `Canvas`, `useFrame`, `useLoader`. | Peer: `react >=19 <19.4`, `react-dom >=19 <19.4`, `three >=0.156` → **React 19.3.1 OK**. Events chunk unminified gzip 162 KB. R3F v9 = React 19 reconciler. | If React is ever bumped to 19.4 before fiber supports it: render the scene with plain `three` in a `useEffect` + own rAF driven by the GSAP ticker (no React binding). |
| `@react-three/drei` | 10.7.9 | **Not imported in v1.** | Peers OK (`react ^19`, `fiber ^9.0.0`, `three >=0.159`), but it declares **21 runtime deps** incl. `hls.js`, `@mediapipe/tasks-vision`, `three-stdlib`, `troika-three-text`. A barrel import is a bundle and supply-chain risk. | Write the two helpers we would have used ourselves (~30 lines): `use-texture.ts` (cached `TextureLoader`) and a DPR clamp in `scene-root.tsx`. Remove drei from `package.json` at M3 if still unimported (decision D3). |
| `gsap` | 3.15.1 | **ScrollTrigger** for scroll-scrubbed DOM choreography; GSAP ticker as the single rAF driver for Lenis. | No peer deps. Since 3.13 GSAP incl. ScrollTrigger is free under the standard license (no Club membership). `gsap/gsap-core.js` gz 50.5 KB + `gsap/ScrollTrigger.js` gz 32.4 KB unminified → **≈ 45–50 KB gz minified**. Import path `gsap/ScrollTrigger` exists. | CSS `animation-timeline: view()/scroll()` for scrub + a 20-line rAF scroll reader. Browser support is narrower than GSAP's; only as fallback. |
| `lenis` | 1.3.32 | Smooth wheel scrolling **marketing routes only**, and the single scroll smoothing layer. | Zero deps. Unminified gzip 10.9 KB (≈ 5 KB gz minified). `lenis.mjs` ESM; no CSS import needed (rules added to `globals.css`). | Native scroll; ScrollTrigger still works (`scroller: window`). Nothing else in the plan depends on Lenis. |
| `@types/three` (dev) | 0.187.0 | Types for three 0.188 (close enough; `skipLibCheck: true`). | Already in devDependencies. | — |

**Not added:** `@gsap/react` (`useGSAP`) — a 20-line `use-motion-context.ts` hook wraps `gsap.context()`; no new
package. No postprocessing library (no bloom — banned look), no physics, no model loaders.

**Bundle expectations (measured at M3, not assumed):**
- Motion runtime chunk (`gsap` + `ScrollTrigger` + `lenis` + scroll runtime): **≤ 55 KB gz** (cap 60 KB gz),
  loaded asynchronously only on motion-enabled marketing routes (§3.4), never on `/legal/*`, `/faq`, `/dashboard`,
  `/admin`, or auth. Motion JS added overall ≤ **250 KB gz**.
- Lazy canvas chunk (`three` + `fiber` + scene): **≤ 300 KB gz** (hard cap 340 KB gz), fetched only after the tier
  check passes (`full`). Combined motion + 3D layer ≤ **650 KB gz** payload.
- Canvas chunk is never in any route's initial JS — effect-driven `import()` behind the tier gate (§3.3).

**Risks / compatibility notes**
- **React 19.3.1** is inside fiber's peer range today; `package.json` pins `react`/`react-dom` exactly at
  `19.3.1` — keep them exact (no `^`). QA gate re-checks `npm ls react` after any dependency change.
- **Next 16 `next/dynamic` with `ssr: false`** is only allowed inside a Client Component (verified in
  `node_modules/next/dist/docs/app/guides/lazy-loading.md`). Our canvas loader is a Client Component; pages stay
  Server Components.
- **Turbopack:** three/fiber/gsap/lenis ship ESM and need no `transpilePackages`. The custom CSS loader rule
  (`*.css` → `@tailwindcss/turbopack`) only matters if a package CSS file is imported — none is (Lenis CSS rules
  go into `app/globals.css` by hand). Early smoke test at M1 (empty `import("three")` behind a flag + `npm run build`)
  so a bundler problem surfaces before any scene work.
- **`cacheComponents` prerender checks:** no `Math.random()`, `Date.now()`, `window`, `matchMedia` during render.
  All capability probing lives in effects (`lib/motion/capabilities.ts` is called from `useEffect` only).

---

## 3. Architecture

### 3.1 File layout (kebab-case, named exports, JSDoc header, matching `components/visual/*` style)

**Already in tree (shipped, lint-clean):**
```text
components/three/
  slab-canvas.tsx   # lazy wrapper: reduced-motion/max-width guard + navy radial-plate poster
  slab-3d.tsx       # slab canvas mount (detail scene)
  data-hall.tsx     # procedural data-hall geometry
  aisle-canvas.tsx  # aisle scene mount
  aisle-3d.tsx      # aisle scene contents
public/textures/slab/
  slab-manifest.json + 9 WebP textures (62 KB total)
```

**Planned (M0–M6; not yet written):**

```text
lib/motion/
  capabilities.ts          # getMotionTier(): "full" | "lite" | "static"; canUseWebGL(); prefersReducedMotion();
                          #   watchReducedMotion(cb); isSaveData(); — browser probes only, no React
  scroll-store.ts          # frame-rate mutable store + quantised subscribe(); zero dependencies
  motion-gsap.ts           # loadMotionGsap(): Promise<{gsap, ScrollTrigger}> — dynamic import, register once,
                          #   ScrollTrigger.config({ ignoreMobileResize: true }), default ease
  motion-lenis.ts          # createLenis()/destroyLenis(); singleton controller wired to gsap.ticker;
                          #   scrollToElement(el, opts) — used by ProcessSteps.goTo
  use-motion-context.ts    # useMotionContext(scopeRef, setup) — gsap.context + revert on cleanup
  use-section-progress.ts  # ScrollTrigger.create per section → writes scroll-store + CSS var --sp; no setState
  scenes.ts                # typed registry: scene ids, routes, trigger ranges, copy hooks (mirrors 3D-MANIFEST)
  textures.ts              # generated-style typed map: textureId → "/textures/<file>.webp" (mirrors manifest)

components/scroll/
  scroll-runtime.tsx       # "use client" · mounted once in app/(marketing)/layout.tsx · renders null
  scroll-section.tsx       # "use client" · registers a section trigger, sets --sp, exposes data-scene
  parallax-media.tsx       # "use client" · ±6% translateY on photos, desktop full tier only
  scrub-lines.tsx          # "use client" · line-mask scrub for headings / pull-quotes (opacity + translateY)
  chapter-progress.tsx     # "use client" · gold hairline + mono 01/04 counter; only React-state consumer (flips only)

components/three/ (planned additions)
  lazy-canvas.tsx          # "use client" · tier + WebGL + pathname gate; effect-driven import(); poster fallback
  scene-root.tsx           # "use client" · shared <Canvas>: dpr clamp, gl flags, frameloop gating, context-lost
  hero-aisle-canvas.tsx    # default export (dynamic import target) · home hero scene (Concept A maquette)
  hero-aisle-scene.tsx     # <group> contents: Site pad, Hall, Aisle, Tray, Ledger field
  hardware-slab-canvas.tsx # default export (dynamic import target) · machine detail slab
  hardware-slab-scene.tsx  # rounded slab + baked photo face + champagne edge
  use-texture.ts           # cached TextureLoader (module Map, SRGBColorSpace, anisotropy ≤ 4)
  scene-utils.ts           # DPR clamp, disposeObject(), pointer damp helpers, palette constants

scripts/
  build-motion-textures.mjs   # ffmpeg → public/textures/*.webp + public/textures/motion-textures.json
  check-motion-manifest.mjs   # validates 3D-MANIFEST.json ↔ lib/motion/* ↔ texture files + sha256

public/textures/              # GENERATED, do not hand-edit
  motion-textures.json
  mc-hero-aisle-a-1280x720.webp … mc-slab-hardware-a-1024x768.webp   (exact list in 3D-MANIFEST.json)

docs/design-refresh/
  3D-PLAN.md               # this file
  3D-MANIFEST.json         # scene/page/budget manifest (§7)
  3D-QA.md                 # evidence log per milestone (§8)
```

Existing files touched (only these, only in the listed milestone):

| File | Change | Milestone |
|---|---|---|
| `app/globals.css` | Append a `/* Motion layer 2026-12 */` section: Lenis rules, `[data-scene]` sizing, `.mc-canvas` fade, `html:not(.motion-ok)` final-state guards, reduced-motion kills. Possibly `overflow-x: clip`. | M1, M2 |
| `app/(marketing)/layout.tsx` | Mount `<ScrollRuntime />` after `<SiteFooter />` (Client Component, renders null). | M1 |
| `app/(marketing)/page.tsx` | Hero becomes `[data-scene="home-hero"]` 260vh wrapper + sticky stage; sections wrapped in `ScrollSection`; no copy changes. | M2, M3 |
| `components/visual/process-steps.tsx` | Desktop active-step from ScrollTrigger progress (IO kept `< lg`); `goTo` uses Lenis when active. | M4 |
| `app/(marketing)/machines/[slug]/page.tsx` | Hero `<figure>` gets `LazyCanvas` slab over the existing `HardwarePhoto` poster; dark band photo → `ParallaxMedia`. | M5 |
| `components/visual/page-hero.tsx` | Optional `parallax?: boolean` (default false → no change). | M6 |
| `components/visual/cta-band.tsx` | Photo wrapped in `ParallaxMedia`. | M6 |
| `app/(marketing)/{how-it-works,about,contact,machines}/page.tsx` | `ScrollSection` wrappers, `parallax` on heroes. No logic/copy edits. | M6 |
| `components/app-shell.tsx` | Define `.lc-anim` entrance (CSS only, reduced-motion safe). | M7 |
| `components/charts.tsx` | Optional `animate?: boolean` draw-on-view (SVG stroke-dashoffset), default off. | M7 |
| `app/(customer)/dashboard/page.tsx`, `app/(admin)/admin/page.tsx` | KPI grid gets CSS stagger class only. | M7 |
| `README.md`, `PROJECT_PROGRESS.md` | Status rows + links (docs-agent). | M8 |

### 3.2 Client / server boundary

- **Every existing page and layout stays a Server Component.** Data access, RBAC, server actions untouched.
- New **Client Components are leaves or thin wrappers**. `ScrollSection` and `ParallaxMedia` accept
  `children: ReactNode`, so server-rendered JSX passes through as children — only the wrapper ships JS.
- Client components (complete list): `ScrollRuntime`, `ScrollSection`, `ParallaxMedia`, `ScrubLines`,
  `ChapterProgress`, `LazyCanvas`, `SceneRoot`, `HeroAisle*`, `HardwareSlab*`, `ProcessSteps` (already client),
  `SiteHeader`/`AppShell` (already client, untouched in M1–M6).
- **`ScrollRuntime` placement:** inside `app/(marketing)/layout.tsx`, which already declares
  `export const instant = false` and wraps children in `<Suspense>`, so `usePathname()` is legal under
  `cacheComponents` (same pattern as `SiteHeader`). It is not mounted in `(customer)`, `(admin)`, `(auth)` or legal
  routes → **app and auth surfaces never load Lenis or GSAP**.
- **Motion-enabled marketing routes** (`lib/motion/scenes.ts` `MOTION_ROUTES`): `/`, `/machines`,
  `/machines/[slug]`, `/how-it-works`, `/about`, `/contact`. **Excluded (zero motion JS):** `/faq`,
  `/legal/*`, `/not-found`, all app/auth routes. `ScrollRuntime` checks the pathname before importing GSAP/Lenis.

### 3.3 Canvas: dynamic import and mount points

- **One canvas per page, at most one live WebGL context at a time.**
  - `/` → `hero-aisle-canvas` inside the sticky hero stage (`[data-scene="home-hero"]`, `aria-hidden="true"`,
    `position:absolute; inset:0; pointer-events:none; z-index:0`). Existing `Photo` poster sits at `-z-10`,
    DOM copy at `z-10`.
  - `/machines/[slug]` → `hardware-slab-canvas` inside the existing hero `<figure>`'s `aspect-[4/3]` box.
    Existing `HardwarePhoto` stays beneath as poster and permanent fallback; `figcaption` + "Illustrative hardware ·
    not the exact model" stay in the DOM above it.
- **Import mechanism (`lazy-canvas.tsx`):** the three/fiber chunk is **not** imported at module scope. The
  component renders the poster only; an effect runs:
  1. `const tier = getMotionTier()` (static → stop, zero network),
  2. `if (pathname !== scene.route) return` (releases context when the route is hidden or the user navigates away),
  3. `import("./hero-aisle-canvas").then(m => setScene(() => m.default))` — effect-driven import guarantees the
     chunk is never requested on `lite`/`static` tiers or non-3D routes (stricter than `next/dynamic`, which can
     prefetch). The scene module itself is still a clean dynamic-import target if `next/dynamic` is preferred later.
  4. Canvas fades in (`opacity 0 → 1`, 600 ms) only after first rendered frame; poster remains until then.
- **`scene-root.tsx` Canvas config:** `dpr={[0.75, Math.min(devicePixelRatio, tier === "full" ? 1.25 : 1)]}` capped at 1.5,
  `gl={{ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: false }}`,
  `camera={{ fov: 32, near: 0.1, far: 40 }}`, `frameloop={running ? "always" : "never"}`. `running` = intersecting
  (`IntersectionObserver`, threshold 0.01) **and** `document.visibilityState === "visible"` **and** `pathname === scene.route`.
  `onCreated` registers `webglcontextlost` → unmount canvas and show poster (no retry loop). Adaptive DPR: start
  `min(devicePixelRatio, 1.25)` (1.0 if `hardwareConcurrency ≤ 4` or `deviceMemory ≤ 4`); every 45 frames median interval
  >22 ms drops DPR by 0.25 (not below 0.75) with 1,500 ms cooldown; two slow windows at floor → `setTier('static')`,
  keep poster, no retry. No shadows, no postprocessing, no HDR environment fetches, no runtime network requests beyond
  `/textures/*.webp`.
- **Fallback contract:** poster photo + DOM copy are the real page. With JS off, reduced motion, `lite`/`static`
  tier, no WebGL, or context loss, the page is the current (already shipped) design — nothing is lost.

### 3.4 Motion tiers (`lib/motion/capabilities.ts`, evaluated once in an effect, cached on `window`)

| Tier | Condition (first match wins) | Lenis | ScrollTrigger DOM scrub | Sticky chapters | Parallax | Canvas |
|---|---|---|---|---|---|---|
| `static` | `prefers-reduced-motion: reduce` **or** no WebGL2 (`getContext("webgl2")` fails) **or** `navigator.connection.saveData` **or** `deviceMemory ≤ 2` **or** `hardwareConcurrency ≤ 2` | no | no | CSS fallback (current layout) | no | no |
| `lite` | `(pointer: coarse)` **or** viewport `< 768px` **or** `deviceMemory ≤ 4` | no (native scroll only) | yes (transform/opacity only, `scrub: 0.8`, no pin) | yes (CSS sticky) | no | no |
| `full` | everything else (fine pointer, ≥ 1024 px, WebGL2, mem > 4, not save-data, `prefers-reduced-motion: no-preference`) | yes | yes | yes | yes (±4–6%) | hero + slab |

`window.__mc3dTier` caches the result. `window.matchMedia("(prefers-reduced-motion: reduce)")` changes are watched:
switching to reduce tears down Lenis/ScrollTrigger, sets `running=false`; switching back re-initialises. Tiers are not
re-evaluated on resize except `lite` ↔ `full` on breakpoint crossing (handled by `gsap.matchMedia()`). In `lite` the
hero wrapper is auto height (no pin) and the poster is the hero artwork; `three.js` is never imported.

### 3.5 Sharing scroll progress without re-rendering React

```ts
// lib/motion/scroll-store.ts (sketch — no React import)
export type SceneId = "home-hero" | "home-process" | "home-quote" | "machine-slab" | "page-band";
const progress = new Map<SceneId, number>();          // 0..1, written by ScrollTrigger onUpdate
const buckets = new Map<SceneId, number>();           // quantised, for rare React consumers
export function getProgress(id: SceneId) { return progress.get(id) ?? 0; }   // read in useFrame
export function setProgress(id: SceneId, p: number) {
  progress.set(id, p);
  const q = Math.round(p * 20);                        // 5% buckets
  if (buckets.get(id) !== q) { buckets.set(id, q); listeners.get(id)?.forEach(fn => fn(p)); }
}
export function subscribe(id: SceneId, fn: (p: number) => void) { /* returns unsubscribe */ }
```

- **Per-frame consumers (3D):** `useFrame` calls `getProgress("home-hero")` — a Map lookup, no allocation, no React.
- **DOM consumers (GSAP):** ScrollTrigger `onUpdate` calls `setProgress` and sets a CSS variable on the section
  element (`el.style.setProperty("--sp", p.toFixed(4))`). CSS uses `--sp` where a plain declaration suffices.
- **Rare React consumers (chapter counter, active step label):** `subscribe()` only fires when the **quantised**
  bucket changes (≤ 20 renders per full pass; the step counter uses 4 buckets → ≤ 4 renders). No
  `useSyncExternalStore` on raw progress.
- Nothing in this path calls `setState` per frame; `ScrollTrigger` itself is the only scroll listener.

---

## 4. Scroll orchestration design

### 4.1 Ownership

| Concern | Owner | Rule |
|---|---|---|
| Scroll position + wheel smoothing | **Lenis** (marketing, non-static tiers) | `lerp: 0.10`, `wheelMultiplier: 0.85`, `smoothWheel: true`, `syncTouch: false`, `autoRaf: false`, `respectReducedMotion: true` |
| Frame clock | **GSAP ticker** | `gsap.ticker.add(t => lenis.raf(t * 1000))`, `gsap.ticker.lagSmoothing(0)` |
| ScrollTrigger updates | **Lenis → ScrollTrigger** | `lenis.on("scroll", ScrollTrigger.update)` |
| Section measure / scrub | **ScrollTrigger** | `scrub: 0.8`, `invalidateOnRefresh: true` |
| 3D scene pose | **R3F `useFrame`** | reads `getProgress(id)`; never touches DOM scroll APIs |
| Pointer offsets (tilt/camera drift) | R3F `useFrame` | `THREE.MathUtils.damp(current, target, 6, delta)` — pointer only, not scroll |

```ts
// lib/motion/motion-lenis.ts (shape)
const lenis = new Lenis({ lerp: 0.10, smoothWheel: true, syncTouch: false, autoRaf: false });
lenis.on("scroll", ScrollTrigger.update);
const raf = (time: number) => lenis.raf(time * 1000);
gsap.ticker.add(raf);
// destroy(): gsap.ticker.remove(raf); lenis.destroy(); (html.lenis* classes removed by Lenis)
```

### 4.2 Avoiding double smoothing (the jitter trap)

1. Lenis smooths scroll **once**. ScrollTrigger binds with `scrub: 0.8` (instant binding to the already-smoothed
   scroll position). **Never** use `scrub: 1`, `scrub: 1.5` or a tweened `.to()` on the same property.
2. 3D scroll pose maps progress **directly** (`camera.position.z = lerp(z0, z1, p)`); no second `damp`/`lerp` on
   scroll-driven values. `damp` is reserved for pointer-driven offsets.
3. Touch: `syncTouch: false` → native momentum scroll; ScrollTrigger updates per native scroll event; 3D reads the
   same store. No smoothing stack on mobile.
4. `static` tier: Lenis is never constructed; nothing else runs.

### 4.3 Lenis CSS + conflicts (`app/globals.css`, appended)

```css
html.lenis, html.lenis body { height: auto; }
.lenis.lenis-smooth { scroll-behavior: auto !important; }   /* neutralises line 116 scroll-behavior: smooth */
.lenis.lenis-smooth [data-lenis-prevent] { overscroll-behavior: contain; }
.lenis.lenis-stopped { overflow: hidden; }
.lenis.lenis-scrolling iframe { pointer-events: none; }
```

- Any scrollable element inside marketing pages gets `data-lenis-prevent` (currently none; the mobile menu panel
  is not scrollable; machine-detail table is `overflow-x-auto` — horizontal, unaffected).
- Skip link (`href="#main"`) keeps native behaviour (jump). After it, `ScrollTrigger.refresh()` is not needed.
- The header's `window.addEventListener("scroll")` keeps working because Lenis drives native scroll (`scrollY`
  changes). No header edits.
- Existing reduced-motion block (`animation/transition/scroll-behavior` kills) stays; `.mc-canvas { display:none }`
  added there as belt-and-braces.

### 4.4 Route changes, `Suspense`/streaming, `<Activity>`

- **Navigation in:** `ScrollRuntime` keys on `usePathname()`. On change it calls `lenis.scrollTo(0, { immediate: true })`
  (native `window.scrollTo(0, 0)` on static), then after one rAF `lenis.resize(); ScrollTrigger.refresh()`.
- **Streamed content:** marketing pages stream behind `<Suspense>` (`instant = false`). Sections are created by
  their own component mount, never by a global `document.querySelectorAll`. Each `ScrollSection` /
  `useSectionProgress` does: create trigger → `requestAnimationFrame` → `ScrollTrigger.refresh()`; plus a
  `ResizeObserver` on the section (debounced 150 ms, only when height changes > 1 px); plus a capture-phase
  `load` listener on the section for images → debounced refresh.
- **Fonts:** `document.fonts.ready.then(() => ScrollTrigger.refresh())` once per route; `window` `load` once.
- **Mobile URL bar:** `ScrollTrigger.config({ ignoreMobileResize: true })`.
- **Resize crossing 1024 px / 768 px:** `gsap.matchMedia()` with `(min-width: 1024px)` and
  `(prefers-reduced-motion: no-preference)`; `mm.revert()` on cleanup.
- **Hidden routes (`<Activity mode="hidden">`):** React cleans up effects, so every hook's cleanup is complete:
  `ScrollTrigger.getAll()` filtered to its own triggers → `.kill()`; `gsap.context().revert()`; `mm.revert()`;
  `IntersectionObserver.disconnect()`; `ResizeObserver.disconnect()`; `matchMedia` listener removed; an effect
  cleanup sets the scene `running=false` (stops `useFrame`) and, because `LazyCanvas` also checks
  `pathname === scene.route`, a hidden route's `<Canvas>` is unmounted → WebGL context released.
- **Leaving the marketing group** (e.g. `/` → `/login`): the marketing layout unmounts → `ScrollRuntime` cleanup
  destroys Lenis (removes `html.lenis*`, restores native scroll) and removes the GSAP ticker callback. App/auth
  layouts never see Lenis.

### 4.5 Existing behaviours that must be rewired

- `ProcessSteps.goTo(i)`: if Lenis is active call `scrollToElement(el, { offset: -96, duration: 0.9 })`; else keep
  `el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })`.
- `ProcessSteps` active state: ScrollTrigger with `start: "top 58%"`, `end: "bottom 42%"` per panel writes the
  index into the store; `ChapterProgress` subscribes (4 buckets) and toggles `is-active`. Below `lg` or on
  `static`, the existing IntersectionObserver path runs unchanged.
- **No GSAP pinning in v1.** The sticky-column layout already exists; pinning adds spacers, refresh risk and
  focus/scroll-margin problems for zero extra effect. Pinned scenes are listed as a later option (D4).
- `[data-reveal]` + `MotionBoot` stay exactly as they are (CSS/IO). GSAP never touches `[data-reveal]` elements.

---

## 5. Art direction for the 3D layer

- **Palette only from tokens:** midnight `#091B2E` (scene clear colour + fog), navy `#102A46`, royal `#174B78`,
  champagne `#D9B66F` (emissives + seam + LED only), body-on-dark `#C3CFDD`. Numeric colour roles (measured on
  renders at 1440×900 and 1024×768): Midnight 55–70% of pixels, navy 18–25%, royal highlights ≤8%, satin steel
  ≤6%, champagne **≤1.2% of the 3D frame** and ≤8% of the viewport including DOM; one filled gold CTA per section.
  No hue outside the locked palette.
- **Unlit photo plates.** Real graded hardware / facility photographs baked at build time by ffmpeg
  (`eq=saturation=0.55:contrast=1.08:brightness=0.82`), rendered with `MeshBasicMaterial` — cheap, deterministic,
  matches DOM photos. No dynamic lights in the hero; the hero uses a three-light rig (key directional `#DCE8F7`
  intensity 2.1, rim directional `#174B78` intensity 1.0, hemisphere `#174B78`/`#091B2E` 0.6), `ACESFilmicToneMapping`
  exposure 1.0, sRGB output, `FogExp2(#091B2E, 0.028)`. Zero shadow maps; one 256² generated radial contact decal
  (0 KB) at opacity 0.55. No bloom, no post-processing, no HDR.
- **What the hero 3D is:** **Concept A — "Night Model" maquette.** A single procedural scale model of the
  power-to-hashrate chain in a dark studio: site pad + hall shell + cooling stacks; substation boxes + insulator
  posts; hall roof fins; aisle with 20 racks (InstancedMesh) where two hero rack faces are photo plates; ceiling
  strips; tray/chassis (ExtrudeGeometry, chamfer, 8 trays, fan rings, heatsink fins, front photo plate, one
  champagne seam); ledger field of instanced tiles with scaleY unfold. Camera fov 32° fixed, near .05, far 60;
  position + look-at ride one centripetal Catmull-Rom spline through 8 keyframes K0–K7; roll authored 0→0.8°→0
  (max 1.2°). Four beat bands over **160vh travel** inside a **260vh hero wrapper** (sticky 100svh stage,
  desktop full tier ≥1024 px): Site p 0.00–0.24 · Aisle 0.24–0.50 · Tray 0.50–0.76 · Ledger 0.76–1.00; rest holds
  p 0.00–0.04 and 0.96–1.00. **No particles, no grids, no HUD, no rings, no coins, no bloom.**
- **Poster-first loading (mandatory):** no preloader. LCP element is the graded poster image (`fetchpriority="high"`,
  AVIF/WebP ≤180 KB desktop / ≤120 KB mobile) or the H1 text — never the canvas. Sequence: HTML → poster/H1 →
  after LCP or first scroll/pointer intent, import DOM motion chunk (GSAP + Lenis ≤55 KB gz) → on hero intersection
  import three + scene (≤300 KB gz) + fetch photo plates → `compileAsync` (≤80 ms) → cross-fade canvas over poster
  in 420 ms. If the user reaches p ≥ 1 or leaves before the chunk resolves, do not mount. No full-screen loader,
  no minimum display time, no fake progress.
- **Text-over-3D rules:** text column ≤46% of width (max 620 px) on the side opposite the subject; one viewport-wide
  atmosphere gradient biased to the reading side (no per-block scrim rectangles); dim ramp 0→0.72 across prose beats
  over ≥300 px scroll; lead/body weight ≥500 over moving pixels; only H1, lead, CTA and one caption over the canvas.
  Contrast vs 95th-percentile brightest pixel behind text: H1/lead ≥7:1, captions ≥4.5:1.
- **What the slab 3D is:** Concept B — "Tray: the object." One rounded slab (ExtrudeGeometry 0.08 depth, 0.06 bevel)
  carrying a real hardware photo (`hardware-gpu-triple-fan` / `hardware-liquid-cooler` / `hardware-rack-units`,
  picked by `machine.art` via `machinePhoto()` → deterministic per slug), champagne edge as a 1 px-equivalent line,
  idle float ±0.03 units, pointer tilt ≤5°, scroll settle `rotateX 8° → 0` over first 40% of the hero stage.
  Machine-detail tray: wrapper 160vh / sticky 100svh (60vh travel), fov 28°, yaw −16°→+10°, pitch 6°→11°, radius
  1.05→0.90, tray slide +0.06 p 0.55–0.80, settle 0.80–1.00. Caption "Illustrative hardware · not the exact model"
  stays visible over the figure.
- **No external assets at runtime.** Textures come from `/textures/*.webp`; no HDR presets, no CDN fonts, no GLB.
- **Every 3D scene has an explicit DOM caption** retained from the photo registry (`PHOTOS[key].caption`).

---

## 6. Per-page treatment matrix

Legend — **3D**: WebGL canvas (full tier only). **Scroll**: ScrollTrigger scrub. **Flat**: stays static (existing
CSS reveal only). Every row is identical content across tiers; only motion differs.

| Route | 3D (full tier) | Scroll-driven (DOM, full + lite) | Stays flat — reason |
|---|---|---|---|
| `/` **Home** (flagship) | `hero-aisle-canvas` inside 260vh hero wrapper (desktop ≥1024 px) + sticky 100svh stage; 160vh travel over 8 keyframes K0–K7, 4 beat bands (Site 0.00–0.24 · Aisle 0.24–0.50 · Tray 0.50–0.76 · Ledger 0.76–1.00); poster `hero-data-centre-aisle` beneath, canvas cross-fades over poster in 420 ms after `compileAsync` | Hero: copy exit p 0.18–0.30 (opacity 1→0, y 0→−28 px); Caption A p 0.32–0.50 (in 0.32–0.36, hold, out 0.46–0.50); Caption B p 0.54–0.74 (in 0.54–0.58, hold, out 0.70–0.74); atmosphere overlay 0→0.72 over p 0.72–0.86 (≥300 px dimmed span); final line + CTA + risk microcopy p 0.86–0.93. `ProcessSteps`: active step from ScrollTrigger, gold hairline `scaleX` = progress (desktop), panels scrub opacity 0.35→1. Worked-example card: 12 px rise + 2 px gold top rule `scaleX` 0→1. Bento wide photo & CTA band photo: ±4% / ±6% parallax (full only) | Metrics strip (numbers must be read, no count-up), machine cards (reuse untouched), FAQ `<details>`, AreaChart, footer. Hero **load** line-mask (`hero-in`) stays CSS, unchanged. |
| `/machines` | none | Filter bar border draws via `--sp` as it enters; heading lines scrub-in | Whole results grid + form: interactive list, server-filtered; no motion budget spent here. Sticky filter bar is a UI change, not in this plan. |
| `/machines/[slug]` | `hardware-slab-canvas` in the hero `figure` `aspect-[4/3]` (full tier; wrapper 160vh / sticky 100svh stage, 60vh travel on desktop ≥1024 px; poster = existing `HardwarePhoto`) | Slab scroll-settle (in-canvas, p 0–0.55 orbit yaw −16°→+10°, pitch 6°→11°, radius 1.05→0.90; p 0.55–0.80 tray slide +0.06; p 0.80–1.00 settle); dark facility band photo parallax ±6%; section headings scrub-in | Spec tables, scenario table, rental panel, risk notes, "Other machines" — money/decision surfaces stay still and readable. |
| `/how-it-works` | none | 5 stages: left progress rule + per-stage scrub rise (desktop); numbers `01`–`05` already static | Stage copy, cost cards, limits table, risk card: reading content. No sticky scroll on this page (RESEARCH §5.4). |
| `/about` | none | 21:9 photo band parallax ±6% (full); pillar cards stagger reveal (existing) | Narrative prose flat. |
| `/contact` | none | Hero photo parallax ±4% (full) | Form untouched — motion must never sit near inputs. |
| `/faq` | none | **none** — zero motion JS on this route | Accordion reading; `ScrollRuntime` allowlist excludes it. |
| `/legal/terms`, `/legal/privacy`, `/legal/mining-risk-disclosure` | none | **none** — zero motion JS | Legal documents are explicitly motion-free. |
| Auth `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | none | **none** | Existing CSS blobs + `auth-enter` fade stay; no Lenis/GSAP loaded. |
| `/dashboard` (customer overview) | none | **none** (no Lenis; native scroll) | M7 CSS-only polish: `.lc-anim` route-enter fade (once, 240 ms), KPI cards stagger 40 ms, optional `AreaChart` draw-on-view (`animate`, stroke-dashoffset, 700 ms, one-shot), contract `Progress` bars `scaleX` fill once. All inside `html.motion-ok` + reduced-motion guards. |
| `/admin` (admin overview) | none | **none** | Same as dashboard, denser: KPI row stagger, `AreaChart`/`BarChart`/`DonutChart` optional draw-on-view, queues table untouched. No count-ups (RESEARCH §6.5 rule 7). |
| Other `/dashboard/*`, `/admin/*` | none | none | Shared shell only: `.lc-anim` fade on route content. `AppShell` sidebar/mobile drawer untouched. |

Also out of scope, explicitly: `components/machine-art.tsx` SVG plates (left as-is; `HardwarePhoto` is used instead),
global error pages, `robots`/`sitemap`.

---

## 7. Manifest plan (JSON metadata each stage writes)

### 7.1 `public/textures/motion-textures.json` — written by `scripts/build-motion-textures.mjs`
Run: `node scripts/build-motion-textures.mjs` (re-runnable; `--check` verifies hashes without writing).

```json
{
  "schema": 1,
  "generator": "scripts/build-motion-textures.mjs",
  "inputs": "lib/visual/photos.ts + public/images/design-refresh/*.jpg (Pexels License)",
  "settings": { "width": 1280, "height": 720, "format": "webp", "quality": 78,
                "gradeDark": "eq=saturation=0.55:contrast=1.08:brightness=0.82",
                "slab": { "width": 1024, "height": 768, "filter": "eq=saturation=0.7:contrast=1.04:brightness=0.95" } },
  "outputs": [
    { "id": "mc-hero-aisle-a", "path": "/textures/mc-hero-aisle-a-1280x720.webp",
      "width": 1280, "height": 720, "bytes": 0, "sha256": "<hex>",
      "source": { "photoKey": "hero-data-centre-aisle", "file": "public/images/design-refresh/hero-data-centre-aisle.jpg",
                  "pexelsId": 17489163, "photographer": "panumas nikhomkhai",
                  "licence": "Pexels License", "caption": "Illustrative · data-centre environment" },
      "ffmpeg": ["-vf", "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,eq=...", "-c:v", "libwebp", "-quality", "78"] }
  ]
}
```
Planned outputs (11): hero planes `mc-hero-aisle-a` (hero-data-centre-aisle), `mc-hero-aisle-b`
(facility-rack-blue-grid), `mc-hero-aisle-c` (facility-rack-closeup), `mc-hero-aisle-d` (facility-rack-rows),
`mc-hero-aisle-e` (facility-network-rack); slab faces `mc-slab-hardware-air` (hardware-gpu-triple-fan),
`mc-slab-hardware-hydro` (hardware-liquid-cooler), `mc-slab-hardware-compact` (hardware-gpu-dual),
`mc-slab-hardware-rack` (hardware-rack-units) at 1024×768; `mc-seam-horizon-1280x64.webp` (procedural gradient
exported from ffmpeg `gradients` filter, no photo source); `mc-shadow-contact-512x512.webp` (radial, procedural).
Budget: each ≤ 140 KB; total folder ≤ 1.4 MB.

### 7.2 `docs/design-refresh/3D-MANIFEST.json` — hand-authored, validated by `scripts/check-motion-manifest.mjs`
```json
{
  "schema": 1, "version": "1.0", "updated": "2026-12-21",
  "tiers": { "full": "pointer:fine && vw>=768 && webgl && mem>4", "lite": "coarse || vw<768 || mem<=4", "static": "reduced-motion || !webgl || saveData || mem<=2 || cores<=2" },
  "budgets": { "canvasChunkGzKb": 300, "canvasChunkHardCapGzKb": 340, "motionRuntimeGzKb": 55, "lcpMsMobile": 2500,
               "cls": 0.02, "inpMs": 200, "frameMsFull": 8, "drawCallsMax": 24, "trianglesMax": 40000, "texturesPerSceneMax": 6 },
  "scenes": [
    { "id": "home-hero", "route": "/", "component": "components/three/hero-aisle-canvas.tsx",
      "trigger": { "selector": "[data-scene='home-hero']", "start": "top top", "end": "bottom bottom", "pin": false, "scrub": true },
      "tiers": { "full": "canvas + scrub + sticky stage", "lite": "sticky stage + scrub (no canvas)", "static": "current hero" },
      "textures": ["mc-hero-aisle-a", "mc-hero-aisle-b", "mc-hero-aisle-c", "mc-hero-aisle-d", "mc-hero-aisle-e", "mc-seam-horizon"],
      "camera": { "fov": 32, "near": 0.1, "far": 40, "z": [3.2, -1.2], "rollDeg": 1.2 }, "fog": { "color": "#091B2E", "near": 6, "far": 18 },
      "a11y": { "canvasAriaHidden": true, "caption": "Illustrative · data-centre environment", "reducedMotion": "poster" },
      "checks": ["poster is LCP", "no fetch on lite/static", "context released on route change"] },
    { "id": "machine-slab", "route": "/machines/[slug]", "component": "components/three/hardware-slab-canvas.tsx",
      "trigger": { "selector": "[data-scene='machine-slab']", "start": "top 80%", "end": "bottom 20%", "pin": false, "scrub": true },
      "tiers": { "full": "canvas", "lite": "HardwarePhoto poster", "static": "HardwarePhoto poster" },
      "textures": ["mc-slab-hardware-*", "mc-shadow-contact"], "tiltDegMax": 5,
      "a11y": { "canvasAriaHidden": true, "caption": "Illustrative hardware · not the exact model", "reducedMotion": "poster" } }
  ],
  "pages": [ { "route": "/", "motion": ["home-hero", "home-process", "home-quote", "home-parallax-bento", "home-parallax-cta"] },
             { "route": "/faq", "motion": [] }, { "route": "/legal/*", "motion": [] }, { "route": "/dashboard", "motion": ["css:lc-anim"] } ]
}
```
`check-motion-manifest.mjs` asserts: every `textures[]` id exists in `motion-textures.json` with matching sha256;
every `component` path exists; every scene id exists in `lib/motion/scenes.ts`; no scene is assigned to
`/faq` or `/legal/*`; budgets unchanged unless explicitly bumped with a note.

### 7.3 `docs/design-refresh/3D-QA.md` — evidence log (appended per milestone)
Each milestone row records: date, owner, commands + results, route JS sizes from `next build`, Lighthouse
numbers (mobile + desktop), fps/frame-time sample, heap/tracker counts before/after the navigation loop, and
reduced-motion / WebGL-off / no-JS results.

---

## 8. Migration order (each milestone leaves the app building and usable)

Owners: **builder** writes code/scripts; **browser-agent** runs live checks/screenshots/WebGL-off simulation;
**qa-reviewer** is the gate at M3 and M8; **docs-agent** updates README/PROJECT_PROGRESS at M8; **organizer**
keeps this plan current. Standard done-check for every milestone: `npx tsc --noEmit --incremental false` exit 0,
`npm run lint` 0 errors, `npm run build` exit 0 with 58/58 pages (count must not drop).

| # | Milestone | Inputs | Outputs | Done-check |
|---|---|---|---|---|
| **M0** | Baseline + guardrails | current tree, installed deps | Baseline route table + sizes recorded in `3D-QA.md`; `scripts/build-motion-textures.mjs`; `public/textures/*` + `motion-textures.json`; `3D-MANIFEST.json`; `lib/motion/capabilities.ts`, `lib/motion/scroll-store.ts`, `lib/motion/scenes.ts`, `lib/motion/textures.ts`; `scripts/check-motion-manifest.mjs` | Build green; manifest check passes; hash of every output verified with `--check`; no page imports anything new yet (route JS delta 0). |
| **M1** | Scroll runtime foundation (no visual change) | capabilities, store, gsap/lenis installed | `motion-gsap.ts`, `motion-lenis.ts`, `components/scroll/scroll-runtime.tsx`, `scroll-section.tsx`; mount in `app/(marketing)/layout.tsx`; Lenis CSS in `globals.css` | On `/`: wheel scroll smooth; `html.lenis` present; navigate `/ → /machines → /legal/terms → /login → /`: no errors, scroll resets, `html.lenis` absent on `/legal` and `/login`; reduced-motion emulation → `html.lenis` never added, zero motion chunk requested; keyboard/Home/End/space work; `npm run build` shows motion chunk async only (not in First Load JS); one-off `import("three")` smoke in a throwaway branch of the build to confirm Turbopack bundles three/fiber, then removed. |
| **M2** | Home hero scroll stage (DOM only) | M1, `app/(marketing)/page.tsx` | Hero wrapper `[data-scene="home-hero"]` (260vh ≥1024px, auto below), sticky stage, scrub exit for copy/chips/ticker via `use-section-progress.ts` + `motion-gsap.ts`; poster photo unchanged | LCP element still hero poster/H1 (Lighthouse); CLS ≤ 0.02; reduced-motion + lite → today's hero exactly; `data-reveal` untouched; `overflow-x: clip` trial if sticky fails; copy byte-identical (diff text nodes); keyboard focus order unchanged. |
| **M3** | Hero 3D canvas behind tier gate | M0 textures, M2 stage | `lazy-canvas.tsx`, `scene-root.tsx`, `hero-aisle-canvas.tsx`, `hero-aisle-scene.tsx`, `use-texture.ts`, `scene-utils.ts`; `.mc-canvas` CSS; qa-reviewer gate | Chunk not requested on lite/static/reduced-motion (network tab); full tier: fade-in over poster, ≥ 55 fps desktop, frame ≤ 8 ms, draw calls ≤ 24, triangles ≤ 40k; canvas `aria-hidden`; `ScrollTrigger.getAll()` count returns to 0 after leaving `/`; navigating `/ → /machines → /` ×5 keeps `renderer.info.memory` flat (contexts ≤ 1); `webglcontextlost` simulated → poster stays; canvas chunk ≤ 300 KB gz (decision D3 on drei at this gate). |
| **M4** | ProcessSteps scroll chapter | M1, `process-steps.tsx` | ScrollTrigger-driven active step (desktop), `chapter-progress.tsx` gold hairline + `01/04`, `scrollToElement` for `goTo`; IO path kept for `< lg`/static | Buttons still keyboard-operable, `aria-current="step"` correct, `goTo` lands with 96 px offset under fixed header; no pin/spacer; `< 1024px` identical to today; reduced-motion identical; layout shift 0. |
| **M5** | Machine detail slab + dark band parallax | M3, `machines/[slug]/page.tsx` | `hardware-slab-canvas.tsx`, `hardware-slab-scene.tsx`; `parallax-media.tsx`; figure wrapper; textures `mc-slab-*` | `Rent this machine` / `Rent capacity` links, price, capacity bar, captions unchanged; slab only on full tier; poster visible otherwise; scroll-settle uses store; context released when leaving route; Lighthouse on one slug ≥ baseline. |
| **M6** | Secondary marketing motion | M1, `page-hero.tsx`, `cta-band.tsx`, pages | `scrub-lines.tsx`, `parallax-media.tsx` usage, `ScrollSection` wrappers on `/how-it-works`, `/about`, `/contact`, `/machines`, CTA bands, home pull-quote & worked-example rule | `/faq` and `/legal/*` network tab shows **zero** gsap/lenis/three requests; every page's H1/lead/CTA present in view-source; no scrub on forms; 375 px viewport has no parallax/pin; each page Lighthouse within budget. |
| **M7** | App / dashboard / admin polish | shell, charts, overview pages | `.lc-anim` enter (CSS), KPI stagger, chart `animate` draw-on-view (opt-in), progress fill once | No gsap/lenis/three request on `/dashboard` or `/admin`; reduced-motion → instant final state; RBAC/admin smoke unchanged (login as `customer@` and `admin@`); server actions untouched (git diff shows no `lib/actions/*`); table density and focus rings unchanged. |
| **M8** | QA + docs | all | `3D-QA.md` complete, README "Start here" row + status, `PROJECT_PROGRESS.md` phase entry, `docs/design-refresh/CREDITS.md` created (gap from §1), this plan marked Final | Full QA checklist §9 ticked by qa-reviewer; docs-agent diff limited to docs; `git status` shows no commits; working tree left uncommitted. |

Rollback per milestone: each milestone is behind a single module (e.g. removing `<ScrollRuntime />` from the
marketing layout returns M2–M6 to today's behaviour; `lib/motion/scenes.ts` `MOTION_ROUTES` is the kill switch).

---

## 9. QA checklist (brief requirements rewritten as testable items)

**Build / static gates**
- [ ] `npx tsc --noEmit --incremental false` → exit 0.
- [ ] `npm run lint` → 0 errors, 0 warnings.
- [ ] `npm run build` → exit 0; 58/58 pages; no new warnings (no "blocking-prerender" messages, no Turbopack external warnings for three/fiber/gsap/lenis).
- [ ] `node scripts/check-motion-manifest.mjs` → pass (textures, hashes, scene registry, budgets).
- [ ] `npm ls react react-dom three @react-three/fiber` → single versions, fiber peers satisfied (`react 19.3.1 < 19.4`).
- [ ] `git diff` touches only files listed in §3.1; `lib/actions/*`, `lib/auth.ts`, `lib/repo.ts`, `proxy.ts`, `supabase/*` unchanged.

**Bundle / performance budgets (Lighthouse mobile preset + throttled Moto-class)**
- [ ] Canvas chunk ≤ 300 KB gz (hard cap 340 KB gz); not referenced in any route's initial JS or preload.
- [ ] Motion runtime chunk ≤ 55 KB gz; loaded only on `/`, `/machines`, `/machines/[slug]`, `/how-it-works`, `/about`, `/contact`.
- [ ] `/faq`, `/legal/*`, `/dashboard`, `/admin`, `/login`: network tab shows 0 requests for gsap, lenis, three, fiber.
- [ ] First Load JS per route: increase ≤ 3 KB gz vs M0 baseline (async chunks excluded from the route table).
- [ ] Home (mobile): LCP ≤ 2.5 s (LCP element = hero poster image or H1), CLS ≤ 0.02, INP ≤ 200 ms, TBT ≤ 200 ms.
- [ ] Home (desktop): LCP ≤ 1.8 s; long tasks > 50 ms during scroll: none attributable to our code.
- [ ] Full-tier runtime: ≥ 55 fps sustained on desktop iGPU (1440×900), frame ≤ 8 ms, draw calls ≤ 24, triangles ≤ 40k, textures ≤ 6 per scene at ≤ 1280×720.
- [ ] Total `public/textures/` ≤ 1.4 MB; no single derivative > 140 KB.

**Reduced motion**
- [ ] With `prefers-reduced-motion: reduce`: `html.lenis` never added; no canvas chunk request; no `[data-scene]` 260vh wrapper expansion (wrapper collapses to current hero height); hero, reveals, ticker, step panels show today's final states; legal/risk copy unaffected.
- [ ] Toggling the OS setting live (devtools emulation) tears down and re-initialises without reload or stuck scroll.
- [ ] With JS disabled: full content renders (H1, lead, CTAs, chips, ticker, cards, steps, risk notes).

**Mobile / low-end**
- [ ] 360, 375, 390, 768 px: no horizontal overflow on any marketing route; sticky stage does not cover the header or skip link; ticker stays 48 px.
- [ ] `lite` tier (coarse pointer or < 768 px): no canvas request, no parallax, sticky chapters + scrub only.
- [ ] `saveData` on, `deviceMemory ≤ 2`, or `hardwareConcurrency ≤ 2` → `static`: no motion JS at all.
- [ ] Resizing across 768/1024 px switches tier/`matchMedia` branch without reload or stuck trigger.

**WebGL fallback**
- [ ] WebGL disabled (`getContext` returns null): no thrown error, no unhandled rejection, poster remains, console clean.
- [ ] `webglcontextlost` dispatched on the live canvas: canvas unmounts, poster visible, no retry loop.
- [ ] After a fallback, scrolling/anchor links/ProcessSteps still work.

**SSR / hydration**
- [ ] View-source of `/`, `/machines/[slug]`, `/how-it-works`: H1, lead, CTA labels, chip values, ticker items present in HTML.
- [ ] Zero hydration mismatch warnings in console across all marketing routes (dev + prod build).
- [ ] No capability probe runs during render (search `lib/motion`, `components/three`, `components/scroll` for `window.`/`matchMedia` outside effects/handlers).
- [ ] Prerender-safe: no `Math.random()` or `new Date()` in client render paths.

**Scroll orchestration**
- [ ] Only one rAF driver on marketing pages (GSAP ticker); `autoRaf:false` on Lenis; no second `requestAnimationFrame` loop for scroll.
- [ ] Scrub bound with `scrub: 0.8` only (research constant; grep `scrub: [0-9]` must return exactly `0.8` instances, never `scrub: 1` or numeric smoothing >0).
- [ ] Route change `/ → /machines/[slug] → /how-it-works → /`: scroll lands at top, triggers refresh after streamed content and `document.fonts.ready`; no stale spacer or offset drift (compare section offsetTop before/after).
- [ ] `/ → /login` then back: `html.lenis` removed on login, re-added on return; body scroll not left `overflow:hidden`.
- [ ] Skip link `#main` works with Lenis active; `ProcessSteps.goTo` lands 96 px below the fixed header.
- [ ] `data-lenis-prevent` present on any scrollable marketing element (currently expected: none — assert list is empty or intended).

**Accessibility of motion (WCAG 2.2)**
- [ ] Canvas has `aria-hidden="true"`, no focusable children; all information it illustrates exists as DOM text/photo caption.
- [ ] No autoplaying loop > 5 s introduced (ticker/arc keep hover/focus/off-screen pause; nothing new loops).
- [ ] Scroll-driven content is never the only way to read something: scrub only changes opacity/translateY, final state always fully visible.
- [ ] Keyboard reachability of every link/button unchanged on all routes (tab order smoke on `/` and `/machines/[slug]`).
- [ ] Focus ring visible on pinned/sticky elements; sticky stage does not trap focus or hide the skip link.
- [ ] Pointer tilt/parallax have no keyboard or info dependency; disabled on touch.
- [ ] `prefers-contrast: more` and text at 200% zoom: 3D layers hidden behind DOM scrims do not reduce text contrast; gold ≤ 8% of frame.

**Memory & listeners**
- [ ] Loop `/ → /machines → /machines/[slug] → / → /how-it-works → /` ×5: `ScrollTrigger.getAll().length` returns to per-route baseline; `window` has no duplicate Lenis instance.
- [ ] `IntersectionObserver`/`ResizeObserver`/`matchMedia` listeners disconnected on unmount/hide (audit with devtools `getEventListeners` or a counter in dev only).
- [ ] Live WebGL contexts ≤ 1 (2 transiently during navigation); `renderer.info.memory.geometries/textures` stable after 5 remounts; JS heap within +10% of baseline after GC.
- [ ] Texture cache bounded to the manifest list (≤ 11); geometry/material disposal verified in `scene-utils.disposeObject` cleanup.

**Content, truth, legal**
- [ ] Copy diff on every touched page: zero text changes (only wrapper attributes/props).
- [ ] `ESTIMATED` / `ILLUSTRATIVE` tags, `tag-est`, risk notes, Mining Risk Disclosure links, footer risk line, legal placeholder banner all still present (grep counts before/after).
- [ ] Every 3D scene keeps its photo caption visible in the DOM ("Illustrative · data-centre environment" / "Illustrative hardware · not the exact model").
- [ ] No new numbers, statistics, logos, testimonials or urgency copy anywhere (3D is decorative only; no data readouts in canvas).
- [ ] Routes, RBAC redirects, server actions smoke: anonymous `/dashboard` → `/login`; customer `/admin` → `/dashboard`; admin book isolation demo (`admin@` vs `super@`).

**Docs**
- [ ] `3D-QA.md` has evidence for M0–M8; `README.md` Start-here row + status; `PROJECT_PROGRESS.md` updated; `CREDITS.md` lists Pexels sources for every texture derivative; plan marked Final.

---

## 10. Blockers & risks (ranked, each with mitigation)

| # | Risk / blocker | Likelihood | Impact | Mitigation | Fallback |
|---|---|---|---|---|---|
| 1 | **"HR contents" and "redesign the UI" are ambiguous** — could be read as an HR module or a full visual redesign | High | Scope | §0 interpretation; confirm D1/D2 before M2; design tokens/type/palette are frozen | If operator wants a full visual redesign, stop this plan at M1 and raise a separate design brief (new RESEARCH pass). |
| 2 | **Canvas chunk weight** (three 0.188 core is large; expect 230–300 KB gz for three+fiber) | Medium | Perf | Effect-driven import (never on lite/static/non-3D routes); budgets in manifest; measure at M3 gate | Drop `three` runtime for the hero and implement the same depth planes with CSS 3D transforms (0 KB JS); keep slab only if it fits. |
| 3 | **React 19.4 bump breaks fiber peer (`>=19 <19.4`)** | Low–Med | Build | Keep `react`/`react-dom` exact at `19.3.1`; `npm ls` gate; no `^` ranges | Plain `three` renderer in `useEffect` (no fiber) — scene code unchanged apart from the binding in `scene-root.tsx`. |
| 4 | **drei barrel import** pulls 21 deps (hls.js, mediapipe, three-stdlib) | Medium if misused | Bundle / supply chain | v1 does not import drei at all; own `use-texture.ts`; lint guard: no `@react-three/drei` import in `components/three/**` unless listed in manifest | Remove drei from `package.json` at M3 gate (D3). |
| 5 | **Lenis conflicts** (CSS `scroll-behavior: smooth`, `scrollIntoView` in ProcessSteps, hidden-route lifecycle, leaving the marketing layout) | Medium | UX / stuck scroll | §4.3–4.5 rules; `scrollToElement` wrapper; cleanup destroys Lenis; QA items in §9 | Disable Lenis globally (`MOTION_LENIS = false` in `scenes.ts`) — ScrollTrigger and 3D still work on native scroll. |
| 6 | **`overflow-x: hidden` on html/body breaks sticky hero stage** | Medium | Layout | Test at M2 on Chrome/Firefox/Safari; switch to `overflow-x: clip` | No sticky stage: let hero stay in normal flow and drive the 3D camera from section progress without extending the page. |
| 7 | **ScrollTrigger refresh drift** with streamed `Suspense` content, font swap, mobile URL bar, `<Activity>` hidden routes | Medium | Visual offsets | Per-section triggers, ResizeObserver + image-load + fonts.ready refresh, `ignoreMobileResize`, `gsap.matchMedia`, cleanup-complete effects | Disable scrub on affected route (scene flag) while keeping static layout. |
| 8 | **Low-end mobile / battery / context loss** | Medium | Perf / crash | Tiers (`lite` = no canvas on touch), DPR clamp 1–1.75, `frameloop:"never"` when off-screen/hidden, `webglcontextlost` → poster | If field data shows jank, raise the `static` thresholds (`deviceMemory ≤ 4`) — one-line change in `capabilities.ts`. |
| 9 | **Accessibility / scroll-jacking perception** | Medium | Compliance | No pinning; scrub only opacity/translateY; full reduced-motion branch; keyboard smoke; CE score in QA | Keep only hero load animation (existing CSS) and drop scrub on `/how-it-works`. |
| 10 | **Photo texture licence / captions** and missing `CREDITS.md`, `photo-manifest.json` referenced by `photos.ts` | Low | Legal / docs | Derivative manifest records Pexels ID, photographer, URL, licence, caption; captions stay in DOM; create `CREDITS.md` at M8 | If a photo's credit cannot be confirmed (RESEARCH §10 lists three unconfirmed Pexels pages), use a different confirmed photo for textures. |
| 11 | **Dirty working tree already changed by another session** (package.json/lock at 14:43; stray `nul`, WhatsApp mp4s at repo root) | Certain | Coordination | Do not commit, reset, reinstall or delete others' files; record exact installed versions in §2; `npm ci` only if lock drift is proven | If lockfile and `node_modules` disagree, re-run `npm install` (no version changes) rather than editing by hand. |
| 12 | **`cacheComponents` prerender rules** (window/matchMedia/random/time during render; `usePathname` must sit under Suspense + `instant = false`) | Low | Build | All probes in effects; `ScrollRuntime` inside marketing layout (already `instant = false`); QA grep | Convert the offending read to an effect-local value. |

**Open decisions for the operator (blocking only M2+, not M0/M1)**

- **D1** — Confirm "HR contents" = rich/hero content choreography (not an HR module).
- **D2** — Confirm "redesign the UI" = 3D/scroll recomposition of marketing pages + CSS polish in app (tokens unchanged), not a full visual redesign.
- **D3** — `@react-three/drei`: keep installed but unimported, or remove from `package.json` at the M3 gate? (Recommend: remove if still unused.)
- **D4** — GSAP pinning of the home "How it works" chapter: not in v1 (sticky-column scrub instead). Approve if a pinned 4×80vh chapter is wanted later.

---

## 11. Reproducibility

- Textures: `node scripts/build-motion-textures.mjs` from `public/images/design-refresh/*.jpg` (source of truth),
  outputs + hashes written to `public/textures/motion-textures.json`. `--check` re-hashes in CI/QA.
- Manifest: `node scripts/check-motion-manifest.mjs` cross-checks `3D-MANIFEST.json`, `lib/motion/scenes.ts`,
  `lib/motion/textures.ts` and the texture files.
- No generated binary is hand-edited; no runtime asset is fetched from a third-party host.
- Rebuild order: install (already done) → textures → type/lint/build → motion QA (`3D-QA.md`).
