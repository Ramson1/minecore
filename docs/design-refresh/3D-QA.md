# MineCore — 3D & Scroll Motion QA Evidence Log

**Status:** Draft · **Date:** 2026-12-21 · **Owner:** qa-reviewer · **Companion:** `docs/design-refresh/3D-PLAN.md` (plan), `3D-RESEARCH.md` (research)

**Purpose:** Evidence log per milestone (M0–M8). Each row records date, owner, commands + results, route JS sizes from `next build`, Lighthouse numbers (mobile + desktop), fps / frame-time sample, heap / tracker counts before and after the navigation loop, and reduced-motion / WebGL-off / no-JS results. This document is the QA gate record referenced by 3D-PLAN §9.

**Baseline (pre-motion tree, HEAD 6a04ca6):**
- `npm run build` → exit 0, 58/58 pages (10 marketing + 5 auth + 15 customer dashboard + 21 admin + route handlers + system routes).
- `npx tsc --noEmit --incremental false` → exit 0, 0 errors.
- `npm run lint` → exit 0, 0 errors, 0 warnings.
- CDP QA screenshots already shot (`scripts/qa/shoot.mjs`): home 1440×900 (y0/450/800) and 390×844 (y0/400); machine detail 1440×900 (y0/400/800) and 390×844 (y0); how-it-works 1440×900 (y0/600/1200); faq 1440×900 (y0).
- Only expected console warning: `THREE.Clock` deprecation. Login page SSR/instant-shell error is pre-existing and unrelated.
- No motion JS exists yet: `components/three/`, `components/scroll/`, `lib/motion/` are absent (per 3D-PLAN §1). Route JS delta = 0 against M0.

---

## Milestone evidence log

### M0 — Baseline + manifest tooling (no app code yet)

| Field | Value |
|---|---|
| Date / owner | 2026-12-21 · qa-reviewer + builder |
| Commands | `npx tsc --noEmit --incremental false`; `npm run lint`; `npm run build`; `node scripts/build-slab-textures.mjs --check` |
| Result | tsc exit 0; lint 0/0; build exit 0, 58/58 pages; slab --check passes (9 textures, 62 KB total) |
| Route JS sizes | Baseline recorded; no motion chunk in any route initial JS (motion layer not yet imported) |
| Lighthouse | Not yet measured at M0 (measure at M2/M3/M6/M8) |
| FPS / frame time | N/A (no canvas) |
| Heap / trackers | N/A |
| Reduced motion / WebGL off / no JS | N/A at M0 |
| Notes | `public/images/design-refresh/photo-manifest.json` (22 photos, 10,701,178 bytes total) and `docs/design-refresh/CREDITS.md` written this session. `public/textures/slab/` + `slab-manifest.json` exist from slab builder. `scripts/qa/shoot.mjs` harness present. |

---

### M1 — Scroll runtime foundation (no visual change)

| Field | Value |
|---|---|
| Date / owner | · builder |
| Commands | `npm run lint`; `npx tsc --noEmit`; `npm run build`; navigate `/ → /machines → /legal/terms → /login → /`; devtools emulation `prefers-reduced-motion: reduce` |
| Expected result | On `/`: wheel scroll smooth; `html.lenis` present; navigate to `/legal` and `/login` → `html.lenis` removed; return to `/` → `html.lenis` re-added; scroll lands at top; reduced-motion → `html.lenis` never added, zero motion chunk requested; keyboard Home/End/space/skip link work |
| Route JS sizes | Motion chunk must NOT appear in any route's First Load JS (async only) |
| Lighthouse | N/A (no visual change) |
| FPS / frame time | N/A |
| Heap / trackers | After `/ → /machines → /legal/terms → /login → /` loop ×5: no duplicate Lenis instance; `ScrollTrigger.getAll()` returns to per-route baseline |
| Reduced motion / WebGL off / no JS | `html.lenis` never added under `prefers-reduced-motion: reduce`; no canvas chunk request |

---

### M2 — Home hero scroll stage (DOM only)

| Field | Value |
|---|---|
| Date / owner | · builder |
| Commands | `npm run lint`; `npx tsc --noEmit`; `npm run build`; Lighthouse mobile + desktop on `/`; compare H1/lead/CTA text nodes byte-identical to baseline; `overflow-x: clip` trial |
| Expected result | Hero wrapper `[data-scene="home-hero"]` present (≥1024px full tier); LCP element still hero poster or H1; CLS ≤ 0.02; reduced-motion + lite → today's hero exactly; copy byte-identical (diff text nodes); keyboard focus order unchanged |
| Route JS sizes | First Load JS per route: increase ≤ 3 KB gz vs M0 baseline (async chunks excluded) |
| Lighthouse | Home mobile: LCP ≤ 2.5 s (poster or H1), CLS ≤ 0.02, INP ≤ 200 ms, TBT ≤ 200 ms; desktop: LCP ≤ 1.8 s |
| FPS / frame time | N/A (DOM only) |
| Heap / trackers | N/A |
| Reduced motion / WebGL off / no JS | Wrapper collapses to current hero height; hero, reveals, ticker, step panels show today's final states |

---

### M3 — Hero 3D canvas behind tier gate (qa-reviewer gate)

| Field | Value |
|---|---|
| Date / owner | · builder · qa-reviewer (gate) |
| Commands | `npm run lint`; `npx tsc --noEmit`; `npm run build`; network tab on `/` (full tier): confirm canvas chunk requested only after first paint / intent; `renderer.info.memory` flat across `/ → /machines → /` ×5; simulate `webglcontextlost`; Lighthouse mobile + desktop |
| Expected result | Chunk not requested on lite/static/reduced-motion; full tier: fade-in over poster (420 ms), ≥ 55 fps desktop, frame ≤ 8 ms, draw calls ≤ 24, triangles ≤ 40k, canvas `aria-hidden="true"`; contexts ≤ 1 after 5 remounts; poster stays on context loss; canvas chunk ≤ 300 KB gz (cap 340) |
| Route JS sizes | Canvas chunk (three + fiber + scene) ≤ 300 KB gz; not in any route initial JS or preload; not on `/faq`, `/legal/*`, `/dashboard`, `/admin`, auth |
| Lighthouse | Home mobile: LCP ≤ 2.5 s; CLS ≤ 0.02; INP ≤ 200 ms |
| FPS / frame time | Full tier desktop iGPU 1440×900: ≥ 55 fps sustained, frame ≤ 8 ms, long tasks > 50 ms: none attributable to 3D code |
| Heap / trackers | `renderer.info.memory.geometries`/`textures` stable after 5 remounts; JS heap within +10% of baseline after GC; texture cache ≤ manifest list (≤ 11 textures) |
| Reduced motion / WebGL off / no JS | WebGL disabled: no thrown error, no unhandled rejection, poster remains, console clean; `webglcontextlost` → canvas unmounts, poster visible, no retry loop; reduced motion → no canvas chunk |

---

### M4 — ProcessSteps scroll chapter

| Field | Value |
|---|---|
| Date / owner | · builder |
| Commands | `npm run lint`; `npx tsc --noEmit`; `npm run build`; keyboard tab smoke on `/` and `/machines/[slug]`; `goTo` lands 96 px below fixed header; LITE / reduced-motion path |
| Expected result | Buttons keyboard-operable; `aria-current="step"` correct; `goTo` uses Lenis when active with 96 px offset; below `lg` or static → existing IntersectionObserver path unchanged; no pin/spacer; layout shift 0 |
| Route JS sizes | No change vs M3 |
| Lighthouse | N/A |
| FPS / frame time | N/A |
| Heap / trackers | `ScrollTrigger.getAll()` count returns to 0 after leaving `/` |
| Reduced motion / WebGL off / no JS | Reduced-motion identical to today; no GSAP pinning |

---

### M5 — Machine detail slab + dark band parallax

| Field | Value |
|---|---|
| Date / owner | · builder |
| Commands | `npm run lint`; `npx tsc --noEmit`; `npm run build`; open one machine slug at 1440×900 full tier; check price/capacity bar/captions unchanged; slab only on full tier; context released when leaving route |
| Expected result | `Rent this machine` / `Rent capacity` links, price, capacity bar, captions unchanged; slab on full tier only; poster visible otherwise; scroll-settle uses store; Lighthouse on one slug ≥ baseline |
| Route JS sizes | Canvas chunk ≤ 300 KB gz; not in initial JS |
| Lighthouse | One slug page mobile: LCP ≤ 2.5 s (poster or H1) |
| FPS / frame time | Full tier: ≥ 55 fps, frame ≤ 8 ms |
| Heap / trackers | Context released on route change (WebGL contexts ≤ 1) |
| Reduced motion / WebGL off / no JS | LITE / static: static `HardwarePhoto` at 4:3, caption "Illustrative hardware · not the exact model" visible |

---

### M6 — Secondary marketing motion (`/how-it-works`, `/about`, `/contact`, `/machines`)

| Field | Value |
|---|---|
| Date / owner | · builder |
| Commands | `npm run lint`; `npx tsc --noEmit`; `npm run build`; network tab on `/faq`, `/legal/terms`, `/legal/privacy`, `/legal/mining-risk-disclosure`: zero gsap/lenis/three requests; 375 px viewport — no parallax/pin; each page Lighthouse within budget |
| Expected result | `/faq` and `/legal/*`: zero motion JS; every page's H1/lead/CTA present in view-source; no scrub on forms; no parallax on text; `Parallax` verified on about/contact (`components/visual/page-hero.tsx` mounts `<Parallax speed={5}>`); `ScrollRule` on how-it-works; CTA band parallax |
| Route JS sizes | Motion runtime chunk ≤ 55 KB gz, loaded only on motion-enabled marketing routes; zero requests on `/faq`, `/legal/*`, `/dashboard`, `/admin`, auth |
| Lighthouse | Each motion route mobile within budget; LCP ≤ 2.5 s where poster/H1 is LCP |
| FPS / frame time | N/A (DOM scrub only) |
| Heap / trackers | N/A |
| Reduced motion / WebGL off / no JS | No parallax on text, spec tables or rental panels; forms never move |

---

### M7 — App / dashboard / admin polish (CSS only)

| Field | Value |
|---|---|
| Date / owner | · builder |
| Commands | `npm run lint`; `npx tsc --noEmit`; `npm run build`; login as `customer@` and `admin@`; RBAC smoke; network tab on `/dashboard`, `/admin`: zero gsap/lenis/three requests |
| Expected result | No gsap/lenis/three on `/dashboard` or `/admin`; reduced-motion → instant final state; RBAC redirects unchanged (`anonymous /dashboard → /login`; customer `/admin → /dashboard`; book isolation); server actions untouched (`git diff` shows no `lib/actions/*`); table density and focus rings unchanged |
| Route JS sizes | No motion chunk on dashboard/admin routes |
| Lighthouse | N/A |
| FPS / frame time | N/A |
| Heap / trackers | N/A |
| Reduced motion / WebGL off / no JS | Reduced-motion → instant final state; `.lc-anim` route-enter fade (once, 240 ms) |

---

### M8 — QA + docs (final gate)

| Field | Value |
|---|---|
| Date / owner | · qa-reviewer (gate) · docs-agent (docs) |
| Commands | `npx tsc --noEmit`; `npm run lint`; `npm run build`; `node scripts/check-motion-manifest.mjs` (when manifest exists); full QA checklist below; `git status` (no commits) |
| Expected result | Full QA checklist § below ticked; `3D-QA.md` complete; `README.md` Start-here row + status; `PROJECT_PROGRESS.md` phase entry; plan marked Final; docs-agent diff limited to docs; working tree left uncommitted |
| Route JS sizes | Final: canvas ≤ 300 KB gz (cap 340); motion runtime ≤ 55 KB gz; zero motion JS on excluded routes |
| Lighthouse | Home mobile LCP ≤ 2.5 s, CLS ≤ 0.02, INP ≤ 200 ms, TBT ≤ 200 ms; desktop LCP ≤ 1.8 s |
| FPS / frame time | Full tier sustained ≥ 55 fps |
| Heap / trackers | Stable across navigation loop |
| Reduced motion / WebGL off / no JS | All branches pass |

---

## QA checklist (from 3D-PLAN §9, rewritten as tickable items)

### Build / static gates
- [ ] `npx tsc --noEmit --incremental false` → exit 0.
- [ ] `npm run lint` → 0 errors, 0 warnings.
- [ ] `npm run build` → exit 0; 58/58 pages; no new warnings (no blocking-prerender, no Turbopack external warnings for three/fiber/gsap/lenis).
- [ ] `node scripts/check-motion-manifest.mjs` → pass (when manifest written).
- [ ] `npm ls react react-dom three @react-three/fiber` → single versions; fiber peers satisfied (react 19.3.1 < 19.4).
- [ ] `git diff` touches only files listed in 3D-PLAN §3.1; `lib/actions/*`, `lib/auth.ts`, `lib/repo.ts`, `proxy.ts`, `supabase/*` unchanged.

### Bundle / performance budgets
- [ ] Canvas chunk ≤ 300 KB gz (hard cap 340 KB gz); not referenced in any route's initial JS or preload.
- [ ] Motion runtime chunk ≤ 55 KB gz; loaded only on `/`, `/machines`, `/machines/[slug]`, `/how-it-works`, `/about`, `/contact`.
- [ ] `/faq`, `/legal/*`, `/dashboard`, `/admin`, `/login`: network tab shows 0 requests for gsap, lenis, three, fiber.
- [ ] First Load JS per route: increase ≤ 3 KB gz vs M0 baseline (async chunks excluded from route table).
- [ ] Home mobile: LCP ≤ 2.5 s (LCP element = hero poster image or H1), CLS ≤ 0.02, INP ≤ 200 ms, TBT ≤ 200 ms.
- [ ] Home desktop: LCP ≤ 1.8 s; long tasks > 50 ms during scroll: none attributable to our code.
- [ ] Full-tier runtime: ≥ 55 fps sustained on desktop iGPU (1440×900), frame ≤ 8 ms, draw calls ≤ 24, triangles ≤ 40k, textures ≤ 6 per scene at ≤ 1280×720.
- [ ] Total `public/textures/` ≤ 1.4 MB; no single derivative > 140 KB.

### Reduced motion
- [ ] With `prefers-reduced-motion: reduce`: `html.lenis` never added; no canvas chunk request; no `[data-scene]` 200vh wrapper expansion (wrapper collapses to current hero height); hero, reveals, ticker, step panels show today's final states; legal/risk copy unaffected.
- [ ] Toggling the OS setting live (devtools emulation) tears down and re-initialises without reload or stuck scroll.
- [ ] With JS disabled: full content renders (H1, lead, CTAs, chips, ticker, cards, steps, risk notes).

### Mobile / low-end
- [ ] 360, 375, 390, 768 px: no horizontal overflow on any marketing route; sticky stage does not cover the header or skip link; ticker stays 48 px.
- [ ] `lite` tier (coarse pointer or < 768 px): no canvas request, no parallax, sticky chapters + scrub only.
- [ ] `saveData` on, `deviceMemory ≤ 2`, or `hardwareConcurrency ≤ 2` → `static`: no motion JS at all.
- [ ] Resizing across 768/1024 px switches tier/`matchMedia` branch without reload or stuck trigger.

### WebGL fallback
- [ ] WebGL disabled (`getContext` returns null): no thrown error, no unhandled rejection, poster remains, console clean.
- [ ] `webglcontextlost` dispatched on the live canvas: canvas unmounts, poster visible, no retry loop.
- [ ] After a fallback, scrolling/anchor links/ProcessSteps still work.

### SSR / hydration
- [ ] View-source of `/`, `/machines/[slug]`, `/how-it-works`: H1, lead, CTA labels, chip values, ticker items present in HTML.
- [ ] Zero hydration mismatch warnings in console across all marketing routes (dev + prod build).
- [ ] No capability probe runs during render (grep `lib/motion`, `components/three`, `components/scroll` for `window.`/`matchMedia` outside effects/handlers).
- [ ] Prerender-safe: no `Math.random()` or `new Date()` in client render paths.

### Scroll orchestration
- [ ] Only one rAF driver on marketing pages (GSAP ticker); `autoRaf:false` on Lenis; no second `requestAnimationFrame` loop for scroll.
- [ ] Scrub values bound with `scrub: true` (grep for `scrub: [0-9]` → none).
- [ ] Route change `/ → /machines/[slug] → /how-it-works → /`: scroll lands at top, triggers refresh after streamed content and `document.fonts.ready`; no stale spacer or offset drift.
- [ ] `/ → /login` then back: `html.lenis` removed on login, re-added on return; body scroll not left `overflow:hidden`.
- [ ] Skip link `#main` works with Lenis active; `ProcessSteps.goTo` lands 96 px below the fixed header.
- [ ] `data-lenis-prevent` present on any scrollable marketing element (assert list is empty or intended).

### Accessibility of motion (WCAG 2.2)
- [ ] Canvas has `aria-hidden="true"`, no focusable children; all information it illustrates exists as DOM text/photo caption.
- [ ] No autoplaying loop > 5 s introduced (ticker/arc keep hover/focus/off-screen pause; nothing new loops).
- [ ] Scroll-driven content is never the only way to read something: scrub only changes opacity/translateY, final state always fully visible.
- [ ] Keyboard reachability of every link/button unchanged on all routes (tab order smoke on `/` and `/machines/[slug]`).
- [ ] Focus ring visible on pinned/sticky elements; sticky stage does not trap focus or hide the skip link.
- [ ] Pointer tilt/parallax have no keyboard or info dependency; disabled on touch.
- [ ] `prefers-contrast: more` and text at 200% zoom: 3D layers hidden behind DOM scrims do not reduce text contrast; gold ≤ 8% of frame.

### Memory & listeners
- [ ] Loop `/ → /machines → /machines/[slug] → / → /how-it-works → /` ×5: `ScrollTrigger.getAll().length` returns to per-route baseline; `window` has no duplicate Lenis instance.
- [ ] `IntersectionObserver`/`ResizeObserver`/`matchMedia` listeners disconnected on unmount/hide.
- [ ] Live WebGL contexts ≤ 1 (2 transiently during navigation); `renderer.info.memory.geometries/textures` stable after 5 remounts; JS heap within +10% of baseline after GC.
- [ ] Texture cache bounded to the manifest list (≤ 11); geometry/material disposal verified in `scene-utils.disposeObject` cleanup.

### Content, truth, legal
- [ ] Copy diff on every touched page: zero text changes (only wrapper attributes/props).
- [ ] `ESTIMATED` / `ILLUSTRATIVE` tags, `tag-est`, risk notes, Mining Risk Disclosure links, footer risk line, legal placeholder banner all still present (grep counts before/after).
- [ ] Every 3D scene keeps its photo caption visible in the DOM ("Illustrative · data-centre environment" / "Illustrative hardware · not the exact model").
- [ ] No new numbers, statistics, logos, testimonials or urgency copy anywhere (3D is decorative only; no data readouts in canvas).
- [ ] Routes, RBAC redirects, server actions smoke: anonymous `/dashboard` → `/login`; customer `/admin` → `/dashboard`; admin book isolation demo (`admin@` vs `super@`).

### Docs
- [ ] `3D-QA.md` has evidence for M0–M8; `README.md` Start-here row + status; `PROJECT_PROGRESS.md` updated; `CREDITS.md` lists Pexels sources for every texture derivative; plan marked Final.

---

## Evidence recording convention

Each milestone row above is appended after the milestone ships, with:
- exact commands run and their exit codes / output,
- route JS sizes (`next build` route table),
- Lighthouse numbers (mobile + desktop, segmented),
- fps / frame-time sample (Chrome DevTools Performance, full tier home + one slug),
- heap / tracker counts before and after the 5× navigation loop,
- reduced-motion / WebGL-off / no-JS results.

The qa-reviewer is the gate at M3 and M8; no milestone is considered done until its row is complete and green.
