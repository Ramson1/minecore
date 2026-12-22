# MineCore — 3D & Scroll-Driven Website Design Research (2026-12)

**Status:** Final · **Date:** 2026-12-21 · **Author:** researcher subagent
**Scope:** Current (2025–2026) best-in-class 3D + scroll-driven website design, translated into an applied specification for the MineCore marketing surface.
**Relationship to existing docs:** extends `docs/design-refresh/RESEARCH.md` (§1 direction, §3 P6–P8, §6.2–6.5 tokens, §7 photography, §8 applied delta) and informs `docs/design-refresh/3D-PLAN.md` (§3 architecture, §5 art direction, §6 per-page treatment matrix, §9 QA). Where it disagrees with 3D-PLAN §5, this document is the later research and states the delta explicitly. It supersedes nothing.
**Brand truth (unchanged):** MineCore rents crypto mining power. Copy describes capability, process and contract terms only. No profit promises, invented statistics, testimonials, logos, facility locations or fake UI telemetry. Real product screens and real photography only; demo names only; stock imagery keeps its `Illustrative · data-centre environment` caption.
**Method:** loaded `visual-research`; searched 2025–2026 Awwwards Sites of the Day/Nominees, Three.js/WebGL showcases, independent teardowns and primary docs; fetched live HTML, production JS, CSS and asset headers from eight benchmark sites and measured them (asset counts and bytes, DPR caps, scroll constants, material settings, loop/pause logic); checked every numeric rule against primary documentation or 2026 practitioner measurements. Every URL in `## Sources` returned HTTP 200 on 2026-12-21 unless marked. (The eight Awwwards listing pages returned 200 when fetched in-session and 403 on a later automated re-check — bot rate-limiting, not dead links; the Figma library page fails in curl on this machine's TLS stack but loads in the browser.) Awwwards scores drift; dates and awards are stable, and scores are never used in a design decision.

**What changes in the design because of this research (delta in one screen):**

1. **The home-hero 3D becomes a precision scale model ("maquette"), not a five-plane photo stack and not a sci-fi world.** One procedural scene, four depths, one continuous camera: Site → Aisle → Tray → Ledger. Replaces 3D-PLAN §5's five flat photo planes; still no GLB, no HDR, no post-processing, no shadow maps.
2. **Hero wrapper 200vh → 260vh** on the desktop full tier (sticky 100svh stage, 160vh = 1.60 viewports of scroll travel, 1,440 px at a 900 px viewport), 8 camera keyframes, 4 beat bands; the tray "detail beat" takes 26% of travel and runs at ≈0.3× the aisle's per-metre travel speed (3–3.7× slower per unit).
3. **Poster-first loading becomes mandatory.** LCP element is the graded poster or H1; the WebGL chunk loads after first paint, compiles asynchronously and cross-fades in 420 ms. No full-screen loader, no minimum display time, no fake progress.
4. **Numeric lighting and colour discipline:** three-light rig, zero shadow maps, ACES tone mapping, fog `#091B2E`; champagne ≤1.2% of 3D frame pixels and ≤8% of the viewport including DOM; one filled gold CTA per section.
5. **Text-over-3D rules replace "text over image":** text column ≤46% of width on the side opposite the subject; one viewport-wide atmosphere gradient (no scrim rectangles); dim ramp ≤0.72 across prose beats over ≥300 px of scroll; lead/body weight ≥500 over moving pixels; only H1, lead, CTA and one caption may sit over the canvas.
6. **Scroll engine numbers:** Lenis `lerp 0.10`, `wheelMultiplier 0.85`, `syncTouch:false`, `respectReducedMotion:true`; single GSAP ticker; `lagSmoothing(0)`; ScrollTrigger `scrub:0.8`; one smoothing stage only; demand rendering (0 draws at rest and off-screen).
7. **Adaptive quality:** DPR start ≤1.25, cap 1.5, floor 0.75; step −0.25 after a 45-frame median >22 ms with 1,500 ms cooldown; at floor plus two slow windows → kill WebGL, keep poster. Constants derived from Monet 100's shipped values (1.25 / 0.75 / 45 frames / 24 ms / 1,500 ms).
8. **Machine detail gets Concept B ("Tray"):** a single procedural chassis (6–9 draw calls, 18–30k triangles) in a 160vh desktop stage, replacing the photo-on-slab; poster = existing hardware photo; caption "Illustrative hardware · not the exact model" stays in DOM.
9. **Mobile is a poster, not a mini-scene (v1):** no WebGL, no Three.js download, no Lenis, no pin; hero wrapper auto height; 4:5 poster ≤120 KB; How It Works stacks.
10. **Hard budget and kill switches** (`## Performance budget`): motion JS ≤250 KB gz added, 3D payload ≤650 KB, ≤24 draw calls, ≤120k triangles, ≤30 MiB GPU texture memory, LCP ≤2.5 s p75, INP ≤200 ms, CLS ≤0.1.
11. **Anti-patterns are now explicit:** peers ship 40.7–47.1 MB of assets and 3–6.5 s loaders (Hut 8 40.7 MB; EDOLUS 47.0 MB + 3.0 s minimum and 3.5 s fake fill; Monet 100 ≥6.5 s plus an 11 MB frame sequence). MineCore matches their craft, not their weight.
12. **Zero invented telemetry in 3D:** no hashrate counters, node maps, "live" readouts or pseudo-HUD values. Any number in the DOM comes from the database or is phrased as a capability fact; 3D chapter labels are navigational only.

---

## Sources

Access codes in "What it is": **D** = fetched directly in-session (HTML, CSS, JS or assets); **M** = production constants/assets measured from the fetched files; **S** = search-index or publisher summary (page verified HTTP 200); **H** = HTTP 200 verified only.

| URL | What it is | What I took from it |
|---|---|---|
| https://www.hut8.com/ | **[D, M]** Live site — Hut 8 (Bitcoin mining and digital-infrastructure operator), Studio 28K + Julien Renau. Awwwards SOTD 28 Oct 2025 (listing https://www.awwwards.com/sites/hut-8, 7.71 at 2026-12-21 check). | Direct institutional peer. Production JS: `WebGLRenderer({antialias:false})`; pixel ratio `devicePixelRatio>1 ? 2 : 1`; DRACO decoder (`/draco/`); `powerPreference:"high-performance"`; GSAP ScrollTrigger `scrub:1`, `stagger:.1`; fixed 100vh canvas wrapper (bg `#080808`) held at opacity 0 until loaded (rejected loading pattern); palettes `#080808`, `#181818`, `#BCBFB0`. |
| https://mesh3d.gallery/website/hut-8 | **[D]** Three.js showcase metadata and description. | "Clean white 3D… miniature model world", scroll-driven tour Power → Digital Infrastructure → Compute; Three.js + custom shaders + particles + post-processing; **40.7 MB** weight. Adopted: physical scale-model world + power-to-compute sequence. Rejected: weight, green flow lines, white world, post-processing. |
| https://edolus.com/ | **[D, M]** Live WebGL showreel — fictional AI-infrastructure brand by Vertex3D. Awwwards SOTD 4 Oct 2026 (`https://www.awwwards.com/sites/edolus`, 7.09 at check; Dokle reports 7.2, Dev Award 7.82). | Single continuous camera descent satellite → hub → city → data centre → rack tray → chip → gold field. PlayCanvas config: 194 unique assets, **47.0 MB** (containers 22.37, textures 7.09, audio 13.70, wasm 0.58, fonts 0.97); 1280×720 base; `useDevicePixelRatio:false`; antialias on. Loading JS: `REVEAL_MIN_MS = 3000`, `FAKE_FILL_MS = 3500` → rejected as loader. |
| https://dokle.design/awards/edolus-fictional-ai-brand-webgl-showreel | **[D]** Independent breakdown, 5 Oct 2026. | Scroll timeline **32,000 px**; first **1,200 px** only lifts the title; chip "quantum dive" scrolls **2.5× slower**; map, cards and closing lines ~**2/3** speed; stops settle onto chapters; three audio stems; mono spec voice beside display headlines. |
| https://mesh3d.gallery/website/edolus | **[D]** Showcase metadata. | PlayCanvas + WebGL2 + GSAP, added 8 Oct 2026, 47.1 MB label, "3D journey / scroll-driven". |
| https://business.nrg.com/campaigns/build-your-data-center/ | **[D, M]** Live campaign — NRG energy infrastructure. Awwwards SOTD 30 Jun 2026 (`https://www.awwwards.com/sites/nrg-build-your-data-center`, 7.31 at check). | Lenis `duration:1.2`, `wheelMultiplier:.75`, `smoothTouch:false`, `touchMultiplier:2`; scroll heights: intro **150vh**, nodes **50×(2+n)+100 vh**, exit **300vh**; scripts 155,895 B, CSS 154,782 B. Chapter-height math and calm wheel multiplier reference. |
| https://cerebrium.ai/ | **[D, M]** Live site — Cerebrium AI infrastructure. Awwwards SOTD 10 Sep 2026 (`https://www.awwwards.com/sites/cerebrium`, 7.33 at check). | Optimised GLBs **33,944 B** and **36,660 B** — proof that small assets can carry a premium scene; `scrollEasing .025`; fov 4.5; palette `#172B76` / `#902177` rejected. |
| https://neverjustabuilding.org/ | **[D, M]** Live data story tracing US data centres to power plants, Zeitler Design. Awwwards Nominee 6 Dec 2026 (`https://www.awwwards.com/sites/never-just-a-building`). | ~**130,000** GPU points; DPR `min(devicePixelRatio, 2)`; quality floor `QMIN = max(.5, .75/min(dpr,2))`; point scale 1.5 phone / 1.85 desktop; IntersectionObserver `rootMargin '20% 0px'` and `'0px 200px'` to start/stop rAF; passive scroll + rAF; `prefers-reduced-motion` constant. |
| https://neverjustabuilding.org/js/world.js | **[D, M]** Production scene script. | Camera keyed to scroll chapters; layers toggled per chapter; GPU points in one draw call; source of the pause and DPR patterns. |
| https://100yearsmonet.com/ | **[D, M]** Live 3D gallery — Monet 100 by übernatural + Egor Galiy. Awwwards SOTD 6 Dec 2026 (`https://www.awwwards.com/sites/monet-100`, 7.36 at check). | Production `app.js`: base pixel ratio `min(dpr, 1.25)` (1.0 on ≤4 cores or ≤4 GB), floor `min(dpr, .75)`; adaptive drop **−0.25** when a **45-frame median > 24 ms**, cooldown **1,500 ms**; another scene caps at `min(dpr, 1.5)` (2 on small coarse-pointer screens); anisotropy 8; Meshopt + GLTFLoader; reduced-motion branch. |
| https://egor.digital/work/monet-100 | **[D]** Maker's case page. | Scroll becomes a walk: ScrollTrigger progress → position on a **CatmullRom spline**, camera eases toward it; lighting baked offline (Cycles lightmaps) + Meshopt so it runs on a phone; phone path drops AO, DoF and bloom; UI layer only reads scene state. |
| https://animorio.com/en/journal/monet-100-how-its-made/ | **[D]** Independent teardown, Dec 2026. | Anti-pattern numbers: three.js 620 KB + effects 160 KB + GSAP/ScrollTrigger 115 KB; prologue ~11 MB of frames per orientation; 24 thumbnail sheets at ~0.5 MB; 2.5 MB music; loader **≥6.5 s**; scroll blocked before "Enter"; 948 `!important`; faux italic; hidden cursor. Good craft: card chase 0.085/frame; only 11 nearby cards in DOM. |
| https://blueyard.com/ | **[D, H]** Live site — BlueYard Capital. Awwwards SOTD 22 May 2025 (`https://www.awwwards.com/sites/blueyard-capital`, 7.56 at check). | Nuxt + Lenis + fixed WebGL canvas revealed after load; fluid pointer + "crypto network" orb; orange `#FF7F07` palette rejected. |
| https://shopify.supply/performance-pack | **[D, H]** Live site — Shopify Supply Performance Pack. Awwwards SOTD 12 Dec 2025 (`https://www.awwwards.com/sites/shopify-supply-performance-pack`, 7.22 at check). | Three.js + Hydrogen; scroll-synced camera blending film photography with real-time 3D → validates the photo-plate-in-3D hybrid. |
| https://press.stripe.com/ | **[D, H]** Live site — Stripe Press (resolves to stripe.press). | WebGL bookshelf rendered as physical objects with real depth and light; editorial serif; validates physical-object 3D for institutional brands (metaphor not copied). |
| https://legit.wick.pics/ | **[D, H]** Curated 2026 list of real-time 3D sites. | Confirms Stripe Press's WebGL bookshelf and Basement among the 2026 canon; 3D is treated as the heaviest category needing fallbacks. |
| https://basement.studio/ | **[D, H]** Live studio site. | Full-bleed layered canvas; dark camera-led spatial scroll; motion-craft benchmark. |
| https://threejs.org/manual/#en/responsive | **[D]** three.js manual — Responsive design (page at `/manual/pages/responsive.html`). | A 3× DPR phone renders **9×** the pixels of DPR 1; cap with `setPixelRatio`. Basis for the adaptive DPR ladder. |
| https://threejs.org/manual/#en/optimize-lots-of-objects | **[D]** three.js manual — Optimize lots of objects (page at `/manual/pages/optimize-lots-of-objects.html`). | ~19,000 boxes as separate meshes ran **<20 fps**; merged into one geometry → 60 fps. Basis for strict InstancedMesh use. |
| https://www.utsubo.com/blog/threejs-best-practices-100-tips | **[S, H]** Practitioner guide, 12 Jan 2026. | Textures ≤2048 px except a true hero; mipmaps on; anisotropy on floors; ~100 draw calls per frame on mobile; InstancedMesh: 1,000 trees = 1 draw call; Draco/KTX2 for load size. |
| https://www.utsubo.com/blog/best-threejs-websites-2026 | **[S, H]** Curated review, 30 Jun 2026. | Lusion "Coaster" (SOTM Apr 2026): one hero object with weight and inertia, scroll moves the camera through true Z depth; restraint is the differentiator. |
| https://jream.com/learn/game-development/3d-webgl-and-threejs-games/instancing-and-draw-calls | **[S, H]** Tutorial, 15 Sep 2026. | Budget <100 draw calls mobile, <250 desktop; 40k triangles in 80 calls beats 8k triangles in 600; enforce with `renderer.info.render.calls`; chunk InstancedMesh by ~50 m cells. |
| https://www.browsergaming.com/guides/three-js-draw-calls | **[S, H]** Measured survey of 25 shipped three.js games, 11 Dec 2026. | 56–1,487 draw calls/frame; the 14 games under 200 calls spent **2.3–5.0 ms** main-thread per frame; the three over 1,000 calls spent 4.8–14.1 ms; median 185 calls. Anchor: stay ≤200 calls. |
| https://steo.io/journal/a-performance-budget-for-a-site-with-webgl | **[S, H]** Practitioner budget, 17 Oct 2026. | 10 ms steady-state work per 60 Hz frame; DPR max 1.75 / floor 1.0; ≤20 draw calls for a hero scene; texture memory 32 MB; 0 post passes on low tier, 2 on high; no task >50 ms; WebGL loaded after first paint; texture memory 1024² = 4 MiB (5.3 with mips), 2048² = 16 (21.3), 4096² = 64 (85.3). |
| https://spareilleux.github.io/learn/threejs/08-performance-instancing-batching-lod | **[S, H]** Measured tutorial. | 10,000 separate meshes = 10,001 draw calls, 800k triangles, **10.3 ms CPU/frame**; unshared geometry+materials 32.9 ms; InstancedMesh 2 calls, **0.16 ms**. |
| https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices | **[D]** MDN, WebGL best practices (rev. 31 Oct 2026). | Budget VRAM conservatively; handle `webglcontextlost`; eagerly lose contexts; batch draw calls; smaller back buffer; avoid per-frame blocking calls (`getError`, `getParameter`, `readPixels`); mipmaps cost ~33% extra memory; compressed textures. |
| https://web.dev/articles/vitals | **[S, H]** web.dev — Web Vitals. | LCP **≤2.5 s**, INP **≤200 ms**, CLS **≤0.1**, measured at the 75th percentile, segmented mobile and desktop. |
| https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion | **[D]** MDN, `prefers-reduced-motion` (rev. 10 Dec 2026). | OS-level setting; scaling or panning large objects is a vestibular trigger; design a reduce branch, not a slower animation. |
| https://github.com/darkroomengineering/lenis | **[D]** Lenis README (v1.3.32). | Defaults `duration 1.2`, `lerp 0.1`, exponential easing; `respectReducedMotion:true` by default → lerp forced to 1, programmatic scroll instant, preference picked up live; GSAP sync via ticker + `lagSmoothing(0)`; `syncTouchLerp .075`; capped 60 fps on Safari, 30 fps in low-power mode. |
| https://gsap.com/docs/v3/Plugins/ScrollTrigger/ | **[D]** GSAP ScrollTrigger docs. | `scrub: 1` = one second to catch up; `pinSpacing`; `anticipatePin` default 0 (1 typical); scrub ties animation to scrollbar. |
| https://motionuikit.io/blog/gsap-scrolltrigger-tutorial | **[S, H]** Tutorial, 9 Dec 2026. | `scrub:true` tracks the scrollbar exactly (reads stiff); `scrub:1` trails by ~1 s; durations inside scrubbed timelines are relative shares only. |
| https://www.figma.com/resource-library/web-design-trends | **[S, H]** Trend report, 2026. | 3D/depth, scroll-triggered interaction and bold display type are mainstream 2026 expectations (context only; no numbers used). |

**Unverified — not counted, used qualitatively only.** `https://onionlabs.dev/notes/text-legibility-over-webgl` (Onion Labs, "Making text legible over a WebGL scene without scrims", 2 May 2026) returned HTTP 404 to direct fetch on 2026-12-21; the full text was readable only through the search index. Its four techniques inform P7 and are design reasoning, not budget numbers: (1) separation by side; (2) one viewport-wide atmosphere gradient instead of per-block scrims; (3) continuous shader-side dim ramp up to 72% across prose beats, 0 where the object leads; (4) body copy at weight 450 to survive glow, with bloom held at 0.7 intensity / 0.3 threshold.

**Checked but not used for numbers.** `https://www.igloo.inc/` (JS-only shell, 1.4 KB captured), `https://plenoxstudio.com/blog/best-website-designs-2026/` (site-of-the-year claims not verified against Awwwards; ignored), Pinterest / Dribbble / Behance (still blocked per RESEARCH §10). Awwwards page scores read on 2026-12-21 differ from launch-week reports (EDOLUS 7.09 vs 7.2; Monet 100 7.36 vs 7.26; Hut 8 7.71 vs 7.63) — scores drift, so only awards and dates are cited.

---

## 3D art direction

**What the 2026 evidence actually shows.** The strongest 2026 work splits into two poles. At one pole sit photoreal, cinematic, single-camera descents (EDOLUS: 47.0 MB of PlayCanvas assets, 32,000 px timeline; Monet 100: baked lightmaps, roughly 1 MB of engine and effects code plus an 11 MB frame sequence). At the other sit **clean, physical, model-scale worlds and object studies**: Hut 8 — the direct Bitcoin-mining/data-centre peer and the highest-rated site in this set — is "clean white 3D… a miniature model world" where scroll drives one camera from Power to Digital Infrastructure to Compute (40.7 MB, Three.js, custom shaders, particles, post-processing); Stripe Press renders a bookshelf as physical objects in WebGL; Shopify Supply blends film photography with real-time 3D. Institutional 3D in 2026 reads as *physical, legible, directional and expensive through restraint*, not as glowing HUDs or neon tunnels.

**The production reality.** MineCore has no model pipeline, no HDRIs, no GLB in v1 (3D-PLAN §2, §5) and a hard payload appetite far below the peers. We cannot win a photoreal arms race against 40–47 MB competitors. We can win on **maquette craft**: procedural geometry precise enough to feel machined, real graded photo plates for hardware truth, matte materials, studio lighting, and one confident camera. That is also the honest visual metaphor for a rental platform: a scale model of the chain from power to hashrate — not a fake photoreal facility we do not own. The hero remains dark (Midnight `#091B2E`), so the existing dark-hero → light-reading-surface rhythm (RESEARCH §8 item 7) is preserved.

### Concept A — "Night Model: the descent" (rank 1, recommended for the home hero)

**One-line:** A dusk-lit architectural scale model of the power-to-hashrate chain sits in a dark studio; the camera walks from the site boundary into the hall, onto a rack tray, then rises over a field of small illuminated tiles — the ledger.

| Layer | Geometry (procedural, core three.js only) | Draw calls | ~Triangles | Material / colour |
|---|---|---|---|---|
| Site pad + hall | Ground plane 60×44; hall shell 30×7×14; 2 cooling stacks (cylinders r 1.5, h 6.5, 24 segments) | 4 | 4.5k | Matte mineral navy `#102A46`, roughness .82, metalness .02; graphite base `#0E1C2E` |
| Substation | 6 transformer boxes; 12 insulator posts (InstancedMesh) | 2 | 1.2k | Graphite `.7` + satin steel; 2 champagne micro-LEDs |
| Hall roof | 24 roof fins 0.12×0.30×10 (InstancedMesh) | 1 | 0.6k | Navy body, steel top edge `#7F8EA1` |
| Aisle | 2 rows × 10 racks 0.62×2.05×1.05 (InstancedMesh, 20 instances); 2 hero rack faces as photo plates | 3 | 12k | Navy powder-coat; graded photo plates (unlit `MeshBasicMaterial`) |
| Ceiling strips | 10 strips 0.12×0.03×3.2 (InstancedMesh) | 1 | 0.2k | Emissive `#DCE8F7` (no bloom) |
| Tray / chassis | Chamfered slab 0.48×0.09×0.42 (ExtrudeGeometry, bevel 0.02, 2 segments); 8 hot-swap trays; 2 fan rings (torus r .06, tube .012); 36 heatsink fins, 12 cold-plate strips (InstancedMesh) | 4 | 18k | Anodised steel, graphite bays, bronze cold plate `#8B683E`, one champagne seam, graded photo on the front face |
| Ledger field | 48×24 tiles 0.08×0.012×0.08 (InstancedMesh, 1,152 instances), scaleY 0→1 in Depth 4; 12% royal `#174B78`, 5% emissive champagne | 1 | 14k | Matte navy tiles; emissive champagne ≤1.2% of pixels |
| **Total** | | **16–20 (cap 24)** | **≈50–90k** (rows sum ≈50.5k before QA extras; cap 120k) | 6–8 materials; 4 textures (3 plates + 1 generated decal) |

- **Photo plates (the only bitmap textures):** 1× 2048² (chassis front, ≤250 KB), 1× 1024² (rack face, ≤100 KB), 1× 512² (rack-aisle detail, ≤50 KB); AVIF/WebP, graded in the build with the existing recipe `saturate(.55) contrast(1.08) brightness(.82)` so 3D hardware matches the DOM photography. Contact shadow is a 256² radial gradient generated in code (0 KB).
- **Lighting:** key `DirectionalLight` `#DCE8F7` intensity 2.1 from (−6, 9, 7); rim `DirectionalLight` `#174B78` intensity 1.0 from (7, 4, −8) so navy edges read royal; `HemisphereLight` sky `#174B78` / ground `#091B2E` at 0.6. Renderer: `ACESFilmicToneMapping`, exposure 1.0, sRGB output, `FogExp2(#091B2E, 0.028)`. **Zero shadow maps, zero point lights, zero env map, zero post passes.** A baked radial contact decal (opacity .55) sits under rack and chassis.
- **Camera:** vertical fov **32°** fixed (≈ 35 mm full-frame feel, compressed and architectural), near .05, far 60. Position and look-at each ride one `CatmullRomCurve3(points, false, 'centripetal')` through the eight keys in `## Scroll choreography`. Roll is authored 0→0.8°→0 (max 1.2°). Eye height 1.60 m at the site, 1.45–1.50 m in the aisle, 1.00–1.15 m at the tray. Frame-rate-independent, no handheld shake.
- **Colour role budget:** Midnight `#091B2E` 55–70% of pixels; navy `#102A46` 18–25%; royal `#174B78` rim/highlights ≤8%; satin steel ≤6%; champagne `#D9B66F` ≤1.2% of the 3D frame (emissives + seam + LED) and ≤8% of the total viewport with DOM. No hue outside the locked palette.
- **Why it fits MineCore:** it turns an abstract rental into an inspectable physical chain (power → building → rack → tray → hashrate layer) without a single claim or statistic; it reads architectural and expensive rather than gamer; it costs ≤0.65 MB of assets; and it honours the "photographic truth" rule because the only "photographs" in the scene are the graded real hardware plates, with DOM captions.

### Concept B — "Tray: the object" (rank 2, recommended for `/machines/[slug]`)

- **One-line:** a single rack-mount chassis on a Midnight stage, lit like a museum object; scroll turns it through 26° of yaw and pushes into one hot-swap tray.
- **Geometry:** chassis 0.48×0.09×0.42 (16:3:14 proportions), 8 trays, 2 fan rings, 36 fins, front photo plate; **18–30k triangles, 6–9 draw calls**; core geometry only.
- **Materials:** anodised steel `#22364F` (roughness .42, metalness .65), graphite bays (roughness .6, metalness .3), bronze cold plate `#8B683E` (roughness .5, metalness .6), one champagne seam, graded photo front. No env map; a hand-set three-light rig (hemisphere 0.55 + key 2.3 + rim 1.2) and a baked AO strip.
- **Camera:** fov 28°; p 0–0.55 orbit yaw −16°→+10°, pitch 6°→11°, radius 1.05→0.90; p 0.55–0.80 one tray slides out +0.06 units; p 0.80–1.00 settle. Pointer tilt ≤2.5° yaw / ≤1.5° pitch on fine pointers only, off while scroll velocity is above threshold.
- **Why:** machine detail is where a buyer compares a specific machine; an object study reads "inspect the hardware" the way Stripe Press reads "inspect the book", without a single extra model file. Poster = the existing `HardwarePhoto`, caption "Illustrative hardware · not the exact model" stays visible.

### Concept C — "Points of light: the ledger field" (rank 3; only as A's Depth 4, never a standalone hero)

- **One-line:** an abstract field of 1,152–2,304 instanced tiles (or 25k GPU points) on a shallow curved plane, 12–16 champagne "active" tiles, 3–5 royal hairline links, no labels and no geography.
- **Camera:** fov 28°, crane 28°→52° pitch across the band; no orbit.
- **Why not the hero:** a map or network view reads as data journalism, invites "whose facilities are these?" and would either imply locations MineCore may not operate or look like a generic "global network" cliché; the Never Just a Building dot-world works because it is a journalistic argument backed by 130,000 real data points, which MineCore does not have for a hero. **Verdict:** keep the visual language only as Concept A's terminal beat (the ledger field), with no map, no pins, no numbers.

### Ranking

| Rank | Concept | Where | Verdict | Cost |
|---|---|---|---|---|
| 1 | A — Night Model descent | Home hero (full tier only) | **Adopt.** Replaces the five-plane photo stack; carries the whole 3D story of the site in one canvas + one camera. | 16–20 draw calls, ≈50–90k tris, 3 plates (≤400 KB) |
| 2 | B — Tray object | `/machines/[slug]` hero figure | **Adopt** as the machine-detail scene; do not put it on the home hero. | 6–9 draw calls, 18–30k tris, 1 plate (reuses hardware photo) |
| 3 | C — Ledger field | Depth 4 of A only (home hero; `/about` stays WebGL-free per P15) | **Absorb** into A as its terminal beat. No standalone hero, no map. | 1 draw call, 14k tris |

**Art direction rejected:** photoreal sci-fi tunnel / glowing terrain / "intelligence layer" particle field (EDOLUS is a 47 MB showreel for a fictional brand); clean-white miniature world with coloured flow lines (Hut 8 trade dress, and it fights the dark photographic hero); purple/cyan/pink AI gradients (Cerebrium `#172B76`/`#902177`); orange network orb (BlueYard); bloom, lens flare, chromatic aberration, glitch, scanlines, wireframe overlays, holographic HUD rings; coins, banknotes, rockets, "matrix" rain; glassmorphism blobs; books as a metaphor (Stripe Press's idea, not ours); any numeric readout not driven by real data.

---

## Scroll choreography

### Engine and constants

| Parameter | Value | Anchor |
|---|---|---|
| Smooth scroll (full tier, marketing only) | Lenis `lerp: 0.10`, `wheelMultiplier: 0.85`, `smoothWheel: true`, `syncTouch: false`, `respectReducedMotion: true` | Lenis default lerp 0.1; NRG ships `wheelMultiplier .75`, `smoothTouch:false`; Monet 100 chases scroll at 0.085/frame |
| Ticker | GSAP ticker drives Lenis: `lenis.on('scroll', ScrollTrigger.update)`; `gsap.ticker.add(t => lenis.raf(t*1000))`; `gsap.ticker.lagSmoothing(0)` | Lenis README GSAP sync snippet |
| Smoothing stages | **One.** With Lenis active the camera reads `window.scrollY` (already smoothed) inside the ticker — no second lerp. If `MOTION_LENIS=false`, camera damping is `a = 1 − Math.pow(0.90, dt·60)` per frame (≈0.10/frame at 60 fps, dt clamped to 50 ms) | 3D-PLAN §4.2 double-smoothing trap; Lenis wraps native scroll |
| DOM scrub | ScrollTrigger `scrub: 0.8` (one second is the GSAP example; 0.8 reads settled without lag), `invalidateOnRefresh: true`; durations inside scrubbed timelines are relative shares only | GSAP docs; motionuikit 2026-12-09 |
| Pinning | CSS `position: sticky` for hero stage and How It Works rail (no pin-spacers, no layout shift). GSAP `pin` only if sticky conflicts, then `anticipatePin: 1`, `pinSpacing: true` | GSAP docs; 3D-PLAN §5 |
| Progress definition | `p = clamp((scrollY − wrapperTop) / (wrapperHeight − stageHeight), 0, 1)`; hero wrapper 260vh, stage 100svh → travel 160vh (1,440 px at 900 px viewport) | NRG intro 150vh; EDOLUS chapter bands |
| Camera consumption | `camera` position/look-at sampled from spline at `p`; render only when `|p − lastRenderedP| > 0.0002` or a scene animation (ledger unfold ≤600 ms) is running | Demand rendering; NJAB pauses rAF off-screen |
| DOM scroll listeners | Passive; all state read in the ticker / rAF, never in raw scroll handlers | NJAB pattern; RESEARCH §6.5 rule 3 |
| Reduced motion | Never construct Lenis or import three; native scroll; all scrub elements in final state | Lenis `respectReducedMotion`; MDN `prefers-reduced-motion` |

### Home page — section order, heights and motion

| # | Section | Height / pin | Trigger / progress | 3D (full tier) | DOM and text motion |
|---|---|---|---|---|---|
| 0 | Header (floating glass pill) | Fixed; 64–72 px | Scroll direction | — | Enters 240 ms after load; hides on 80 px down (`translateY −100%`, 240 ms), returns on 40 px up |
| 1 | **Hero — "Night Model"** | Wrapper **260vh**; stage sticky 100svh (`top:0`) | p 0.00–1.00 over 160vh travel | Concept A, see beat map and keyframes | Load: eyebrow 160 ms; H1 lines 700 ms, stagger 70 ms; lead 400 ms at +280 ms; CTA 400 ms at +420 ms; scroll hint 240 ms at +1,000 ms. Scroll: copy exits p 0.18–0.30; Caption A p 0.32–0.50; Caption B p 0.54–0.74; final CTA block p 0.86–0.93 |
| 2 | Spec ticker | 56 px | Off-screen pause | Canvas paused | 12 px mono, 42 s linear, pause on hover/focus/off-screen, hidden when data absent |
| 3 | Metrics strip (light surface) | ~180–220 px | Reveal on enter | — | 4 cells, 24 px rise / 720 ms, stagger 80 ms; **no count-up** |
| 4 | Machine showcase (light) | ~900 px | Reveal on enter | — | Cards 24 px / 720 ms, stagger 80 ms; hover lift ≤4 px / 240 ms; conic arc 7 s only on featured card, paused off-screen |
| 5 | How It Works (dark, sticky rail) | 100vh base + **4 chapters × 80vh** (420vh total) | Chapter i when its top crosses 40% viewport | — | Left rail sticky at 96 px; panels cross-fade 420 ms; active step number champagne; gold hairline `scaleX` tracks chapter progress; reduced motion = plain 4-block stack |
| 6 | Estimate vs risk (light) | ~700 px | Scrub 0.8 | — | Serif italic pull-quote 2 lines, 24 px rise, opacity .4→1; `ESTIMATED` / `ILLUSTRATIVE` tags static; risk links adjacent |
| 7 | Bento "Inside the platform" (light) | ~800 px | Reveal on enter | — | Cells 24 px / 720 ms, stagger 60 ms; wide photo cell parallax ±4%, desktop full only, off for reduced motion |
| 8 | CTA slab (midnight, 40–48 px top radius) | ~500 px | Reveal on enter | — | Photo band parallax ±6% (desktop full only); one filled gold CTA; risk line below; block 24 px / 720 ms |
| 9 | Footer (midnight) | ~400 px | Static | — | Watermark wordmark; no loops; reveal only |

Total home scroll target: **≤ 11 viewports at 1440×900 (≈ 9,900 px)**; hero = 2,340 px of it; no other section may hold a pin or scrub for more than 4.5 viewports.

### Hero beat map (Concept A)

| Beat | p | px of 1,440 @900 | Camera | On-screen DOM | Notes |
|---|---|---|---|---|---|
| Rest / LCP | 0.00–0.04 | 0–58 | K0 hold (0, 1.60, 14.0) → (−) | Eyebrow, H1, lead, CTA, scroll hint | Poster is already on screen; canvas fades in 420 ms after `compileAsync`; stage accepts clicks immediately |
| **Depth 1 — Site** | 0.04–0.24 | 58–346 | K0→K1 | Copy column left 46% (max 620 px); hint out 0.04–0.08; copy exit 0.18–0.30 (opacity 1→0, y 0→−28 px) | Hall silhouette sits x 38–92%, y 24–70%; atmosphere gradient biased left |
| **Depth 2 — Aisle** | 0.24–0.50 | 346–720 | K1→K2→K3 | Caption A in 0.32–0.36, hold to 0.46, out 0.46–0.50 | Vanishing point at (58%, 48%); one caption only, left 6vw bottom 16vh; gold hairline progress 1 px at bottom-left, `scaleX` 0→1 across 0.24–1.00 |
| **Depth 3 — Tray** | 0.50–0.76 | 720–1,094 | K3→K4 (approach) → K5 (macro) | Caption B in 0.54–0.58, hold to 0.70, out 0.70–0.74 | Tray occupies x 48–96%, y 28–78%; left 48% dark; camera slows to ≈0.3× aisle speed (K4→K5: 0.077 vs 0.24–0.28 u/%); two champagne LEDs breathe ±8% opacity, 3.2 s, paused off-screen (only loop in the scene) |
| **Depth 4 — Ledger** | 0.76–1.00 | 1,094–1,440 | K5→K6→K7; ledger `scaleY 0→1` staggered over p 0.76–0.86; hold 0.96–1.00 | Final block (one line + primary CTA + risk microcopy) in 0.86–0.93, 24 px rise / 720 ms | Horizon settles at 56% height; final block left 6vw, y 62–86%; atmosphere overlay ramps 0→0.72 across p 0.72–0.86 (202 px) and holds to 1.00 — dimmed span 0.28 p = 403 px (≥300 px); at p 1.00 sticky releases and the light metrics strip enters |
| Handoff | 1.00+ | — | Canvas pauses when stage leaves viewport (+200 px margin) | — | No exit animation on the stage; natural scroll-away, no pin-spacer |

### Camera keyframes (Concept A, units = metres, +y up, camera looks toward −z)

| Key | p | Position (x, y, z) | Look-at (x, y, z) | FOV | Roll | Composition target at 1440×900 |
|---|---|---|---|---|---|---|
| K0 | 0.00 | 0.00, 1.60, 14.00 | 0.00, 3.20, 0.00 | 32° | 0° | Site wide; hall façade right of centre; horizon 62%; left 38% dark for H1 |
| K1 | 0.22 | 0.00, 1.58, 11.60 | 0.00, 2.60, 0.00 | 32° | 0° | Threshold; copy fully exited by 0.30 |
| K2 | 0.34 | −0.10, 1.50, 8.20 | 0.10, 1.75, 2.00 | 32° | 0.4° | Passing the door plane; racks begin to flank |
| K3 | 0.50 | −0.14, 1.45, 4.40 | 0.30, 1.45, 0.00 | 32° | 0.8° | Aisle; vanishing point (58%, 48%); depth reads through roof fins |
| K4 | 0.62 | 0.36, 1.15, 2.60 | 0.70, 1.08, 0.50 | 32° | 0.4° | Tray enters right side; rack face 58% width |
| K5 | 0.76 | 0.58, 1.00, 1.55 | 0.80, 1.04, 0.55 | 32° | 0° | Macro; chamfer, fins, front plate and seam legible at 390 px wide |
| K6 | 0.88 | 0.20, 2.10, 4.60 | 0.10, 1.00, 0.00 | 32° | 0° | Rising pull-back; ledger unfolds beneath |
| K7 | 1.00 | 0.00, 2.60, 6.20 | 0.00, 0.95, 0.00 | 32° | 0° | Flat horizon at 56%; tiles read as a datum line; left 46% dark for final CTA |

Interpolation: position and look-at each on a single centripetal Catmull-Rom spline with uniform parameter = p; **no per-segment easing** (speed variation comes only from key spacing, so the camera never stops dead mid-aisle). Speed profile (chord length ÷ Δp, so an upper bound on spline speed): K0→K1 2.40 u = 0.109 u per 1% p; K1→K2 0.284 u/%; K2→K3 0.238 u/%; K3→K4 0.158 u/%; K4→K5 1.08 u over 0.14 p = 0.077 u/% (macro detail, 0.27–0.32× the aisle's 0.238–0.284 u/%); K5→K6 pull-back 0.27 u/%; K6→K7 0.14 u/%. The tray macro is the slowest beat; the aisle entry and the pull-back are the fastest (≈0.27–0.28 u/%).

### Text timings (full tier)

| Moment | Element | Timing / curve |
|---|---|---|
| Load | Eyebrow | 0→160 ms fade, 0 ms delay |
| Load | H1 line 1 / 2 / 3 | 700 ms each, delays 70 / 140 / 210 ms, `cubic-bezier(.16,1,.3,1)`, line-mask rise 24 px (existing `--dur-hero`) |
| Load | Lead | 400 ms, delay 280 ms, 16 px rise |
| Load | Primary CTA group | 400 ms, delay 420 ms, 12 px rise |
| Load | Scroll hint | 240 ms, delay 1,000 ms |
| Scroll p 0.18–0.30 | H1 + lead + CTA exit | opacity 1→0, y 0→−28 px, scrub 0.8 — completes before Caption A enters |
| Scroll p 0.32–0.50 | Caption A (mono label 12 px + serif italic line 32 px) | in 0.32–0.36, hold, out 0.46–0.50; opacity + 12 px rise; scrub 0.8 |
| Scroll p 0.54–0.74 | Caption B (mono spec label + one serif italic line 36 px, ≤34 ch) | in 0.54–0.58, hold, out 0.70–0.74; scrub 0.8 |
| Scroll p 0.72–0.86 | Atmosphere overlay | opacity 0→0.72 linear over 0.14 p (202 px at 900), holds 0.86–1.00 → dimmed span 0.28 p = 403 px (≥300 px); re-derive if travel ≠ 160vh |
| Scroll p 0.86–0.93 | Final line + CTA + risk microcopy | 24 px rise, opacity 0→1, 720 ms scrub-linked; ends in resting state |
| Any caption | Leaving transition | Starts only after the camera has passed the frame's midpoint; never fade a caption while it is still entering |

### Other routes (compact)

| Route | 3D | Scroll-driven motion | Notes |
|---|---|---|---|
| `/machines` | None | Heading lines scrub-in (scrub 0.8); filter bar border draws via `--sp` | No WebGL; results grid untouched |
| `/machines/[slug]` | **Concept B** inside hero `<figure>`; wrapper **160vh**, sticky 100svh on desktop full (60vh travel; 540 px at 900) | p 0–0.55 orbit yaw −16°→+10°, pitch 6°→11°, radius 1.05→0.90; p 0.55–0.80 one tray slides +0.06; p 0.80–1.00 settle. Right 42% text column | Poster = `HardwarePhoto`; caption "Illustrative hardware · not the exact model"; dark facility band photo ±6% parallax; spec tables, scenario table, sticky rental panel static |
| `/how-it-works` | None | 5 stages; left progress rule + per-stage 16 px rise, scrub 0.8 (desktop) | No sticky page; risk cards static |
| `/about` | None | 21:9 photo band ±6% (desktop full); pillar cards stagger 60 ms | Narrative prose static |
| `/contact` | None | Hero photo ±4%; nothing animates near the form | Form untouched |
| `/faq`, legal, auth | None | **Zero motion JS** — no Lenis, no GSAP, no three | Accordion uses 240 ms height; legal pages static |
| `/dashboard`, `/admin` | None | CSS-only: route fade 240 ms, KPI stagger 40 ms, one-shot chart draw 700 ms | Native scroll; no count-ups |

### Pinned-element inventory (whole site)

| Element | Mechanism | Pin length | Notes |
|---|---|---|---|
| Header | `position: fixed` | Whole session | Auto-hide on scroll, glass pill; reduced motion: no hide animation (stays visible) |
| Home hero stage | CSS sticky, top 0, 100svh | 160vh of travel inside a 260vh wrapper | Only on FULL tier (≥1024 px, fine pointer); LITE has no pin |
| Home How It Works rail | CSS sticky, top 96 px | 320vh of scroll (4 × 80vh) | Existing `ProcessSteps` pattern; stacked on LITE and reduced motion |
| Machine-detail rental panel | CSS sticky, top 88 px | Existing | Desktop only; unchanged |
| Machine-detail tray stage | CSS sticky, top 0, 100svh | 60vh inside 160vh wrapper | Desktop full only |

---

## Applied rules

**P1 — One camera, one direction of travel, four depths (home hero).** The hero is a single continuous camera move through one scene: no cuts, no 360° orbit, no second 3D section on the page. Fixed bands: Site p 0.00–0.24 · Aisle 0.24–0.50 · Tray 0.50–0.76 · Ledger 0.76–1.00; rest holds p 0.00–0.04 and 0.96–1.00. Position and look-at each ride one centripetal Catmull-Rom spline through K0–K7. *Anchor:* EDOLUS's 32,000 px single descent and Monet 100's scroll-to-spline walk; multi-scene 3D reads as a demo reel, not a product.

**P2 — Beat pacing with a slower detail beat.** Beat shares 24 / 26 / 26 / 24% of the 160vh travel. Inside Depth 3, K3→K4 is the approach (0.158 u/%) and K4→K5 is the macro (1.08 u over 0.14 p = 0.077 u/%): 0.27–0.32× the aisle's per-p travel speed, about 3–3.7× slower per metre. Copy exit (0.18–0.30) completes before Caption A enters (0.32); captions live ≥22vh and ≤40vh of scroll (0.18–0.20 p), fade bands 0.04 p (≈6vh). Only one caption is visible at a time. *Anchor:* EDOLUS slows the chip dive 2.5× and runs cards at 2/3 speed; our tray ratio is similar in kind (≈3×) but the beat is 0.26 p of one 160vh travel (374 px at 900), not a separate multi-viewport chapter.

**P3 — Camera spec.** Vertical fov 32° fixed (no zoom beyond ±0°; if a lens change is ever required, stay within 30–34°). Eye height 1.60 m at site, 1.45–1.50 m in aisle, 1.00–1.15 m at tray. Roll ≤1.2° (authored 0→0.8°→0). Chord length ≈12.6 units from K0 to K5, pull-back ≈5.0 units (K5→K7). Near .05, far 60. No depth of field, no motion blur, no shake. Frame-rate-independent sampling (never per-frame fixed increments). *Anchor:* one-point architectural perspective; Hut 8's camera tour and EDOLUS's descent both keep the lens fixed and let position do the work.

**P4 — Maquette geometry, not fake photorealism.** All geometry procedural core three.js (Box, Plane, Cylinder, Torus, ExtrudeGeometry with 0.02 bevel); repeats always `InstancedMesh` (racks 20, roof fins 24, heatsink fins 36, ledger tiles 1,152, insulators 12); unique meshes ≤14; draw calls **≤24 (fail >40)**; triangles **50–90k, cap 120k**. No GLB, no GLTFLoader, no DRACO, no KTX2, no HDR, no environment map, no shadow maps, no post-processing. Materials: painted navy roughness .80–.85 / metalness .02; graphite .70/.05; anodised steel .38–.45/.60; bronze .50/.60; floor .90/.0; emissive only on ceiling strips, LEDs, ledger tiles. *Anchor:* three.js manual (19,000 meshes <20 fps → merged 60 fps); measured 10,000 meshes = 10,001 calls and 10.3 ms CPU vs InstancedMesh 2 calls / 0.16 ms; Hut 8's scale-model world proves stylised physical beats fake photoreal at this budget.

**P5 — Facility lighting, not glow.** Three lights only: key directional `#DCE8F7` 2.1, rim directional `#174B78` 1.0, hemisphere `#174B78`/`#091B2E` 0.6. `ACESFilmicToneMapping` exposure 1.0, sRGB output, `FogExp2(#091B2E, 0.028)`. Zero shadow maps; one 256² generated radial contact decal (0 KB) at opacity .55 under rack and chassis. No bloom, no flares, no emissive surfaces larger than ceiling strips/LEDs/ledger tiles. Emissive luminance ≤2× the brightest lit surface. *Anchor:* RESEARCH art direction ("lit, not glowing"); peers' post-processing (Hut 8, EDOLUS) rejected on payload and on gamer risk.

**P6 — Palette roles and a numeric gold budget in 3D.** Frame pixel shares, measured on renders at 1440×900 and 1024×768: Midnight `#091B2E` 55–70%, navy `#102A46` 18–25%, royal `#174B78` highlights ≤8%, satin steel ≤6%, champagne `#D9B66F` **≤1.2%**. DOM + 3D gold combined ≤8% of any viewport (existing rule); one filled gold CTA per section (`#D9B66F` bg, `#091B2E` text); gold never used as a light source or large gradient; no second hue family in the scene. *Anchor:* RESEARCH §6.3 gold discipline; 2026 peer palettes that lead with saturated colour (Cerebrium, BlueYard) read as consumer AI, not infrastructure.

**P7 — Text over 3D.** Text column occupies 42–46% of viewport width (max 620 px) on the side opposite the subject; subject occupies the other 52–58%. Legibility comes from a **single viewport-wide atmosphere gradient** biased to the reading side (e.g. `linear-gradient(90deg, rgba(9,27,46,.92) 0%, rgba(9,27,46,.78) 28%, rgba(9,27,46,.35) 46%, rgba(9,27,46,0) 62%)`) plus a continuous dim ramp 0→0.72 whose dimmed state spans ≥300 px of scroll (≥0.21 p at 160vh travel; home hero: ramp p 0.72–0.86 = 202 px, hold to 1.00 → 403 px) before text-heavy beats — never a per-block scrim, rounded plate, or backdrop-filter panel. Over the canvas only: H1 (44→84 px, 700, one Instrument Serif italic phrase), lead 18 px at weight 500 / line-height 1.55 / max 2 lines, primary CTA, and one caption (mono label 12 px 600 +0.12em uppercase `#D9B66F` or `#8FA0B6`; serif italic line 32–36 px `#E9EEF5`, max 34 ch; left 6vw, bottom 16vh). No paragraphs over moving pixels. Measure contrast against the 95th-percentile brightest pixel behind the text: H1/lead ≥7:1, captions ≥4.5:1. *Anchor:* Onion Labs note (unverified, qualitative); WCAG 2.2 tokens in RESEARCH §6.3.

**P8 — Scroll feel with one smoothing stage.** Lenis `lerp 0.10`, `wheelMultiplier 0.85`, `syncTouch:false`, `respectReducedMotion:true`; GSAP ticker drives `lenis.raf`; `gsap.ticker.lagSmoothing(0)`; ScrollTrigger `scrub: 0.8`. Camera reads `window.scrollY` (already smoothed by Lenis); extra camera damping `1 − 0.90^(dt·60)` only when Lenis is disabled. Never both. Page scroll is never locked; keyboard, anchors, find-in-page and scrollbar dragging keep working; `scroll-behavior: auto` on `html` while Lenis is active (3D-PLAN §4.3); `overflow-x: clip` not `hidden`. *Anchor:* Lenis README defaults and sync snippet; NRG `wheelMultiplier .75`; GSAP `scrub:1` explanation.

**P9 — Section heights and pin budget.** Hero wrapper 260vh (travel 160vh; 1,440 px at 900); How It Works 100vh + 4 × 80vh; machine-detail tray 160vh (travel 60vh); total home ≤11 viewports at 1440×900; no single pin or scrub longer than 4.5 viewports outside the hero; total 3D scroll travel on the site ≤2.6 viewports (hero 1.6 + tray 0.6 + margin). *Anchor:* NRG intro 150vh / exit 300vh; RESEARCH reveal pin 4×80vh; EDOLUS's 32,000 px is a showreel, not a conversion page.

**P10 — DOM motion grammar (unchanged tokens, tightened).** Only `transform` and `opacity` animate; H1 load 700 ms / stagger 70 ms; reveals 24 px / 720 ms / stagger 80 ms (60 ms bento); hover 160–240 ms; step cross-fade 420 ms; photo parallax ±6% full tier desktop only (±4% on wide bento cell); conic arc 7 s on featured card only; ticker 42 s; max 3 simultaneous motions; max 2 on LITE; no parallax on text; no loop may run off-screen. *Anchor:* RESEARCH §6.5; measurement shows secondary motion is what makes 3D sites feel busy, not the camera itself.

**P11 — Render lifecycle and demand rendering.** Mount only on the FULL tier (P18); `IntersectionObserver` with `rootMargin: '200px 0px'` starts/stops the loop; `document.visibilitychange` pauses; demand rendering — a frame is requested only when `p` changed by >0.0002 or the ledger/LED animation is active; at rest the scene requests **0 frames/s**. Call `await renderer.compileAsync(scene, camera)` before the 420 ms cross-fade; no `gl.getError()`, `readPixels`, `getParameter` in production loops; zero per-frame allocations; `webglcontextlost` → `preventDefault()`, dispose, show poster for the session. On route change / `<Activity>` hide: cancel rAF, remove observers, `lenis.destroy()`, lose context via `WEBGL_lose_context`, null references. *Anchor:* NJAB's observer-gated rAF; MDN WebGL best practices; 3D-PLAN §3.2 and §4.4 lifecycle.

**P12 — Adaptive quality and kill switches.** Start DPR `min(devicePixelRatio, 1.25)` (1.0 if `hardwareConcurrency ≤ 4` or `deviceMemory ≤ 4`); cap `min(devicePixelRatio, 1.5)`; floor `min(devicePixelRatio, 0.75)`. Every 45 rendered frames take the median frame interval; if >22 ms, drop DPR by 0.25 (not below floor), set cooldown 1,500 ms. After two consecutive slow windows at the floor → kill WebGL, keep poster for the session. Also kill on context loss, shader compile failure, or if the user has already scrolled past the hero before the chunk is ready. *Anchor:* Monet 100 ships this pattern's shape (1.25 start, .75 floor, 45-frame median, 24 ms threshold, −0.25 steps, 1,500 ms cooldown); our thresholds are one step stricter (22 ms) with a 1.5 cap. three.js manual: 3× DPR = 9× pixels; steo.io budget DPR ≤1.75.

**P13 — Poster-first loading and LCP.** No preloader of any kind. The LCP element is the graded poster image (`fetchpriority="high"`, eager, AVIF/WebP with width/height, ≤180 KB desktop / ≤120 KB mobile) or the H1 text, never the canvas. Sequence: HTML → poster/H1 → after LCP or first scroll/pointer intent, import DOM motion chunk (GSAP + Lenis ≤57 KB gz) → on idle or hero-intersection, import three + scene (≤193 KB gz) and fetch the 3 photo plates (≤400 KB) → `compileAsync` (≤80 ms) → cross-fade canvas over poster in 420 ms. If the user reaches p ≥ 1 or leaves the hero before the chunk resolves, do not mount. Interaction readiness (click on CTA) is never gated by 3D. *Anchor:* EDOLUS `REVEAL_MIN_MS 3000` + `FAKE_FILL_MS 3500` and Monet 100's ≥6.5 s loader are the anti-pattern; Hut 8's canvas at opacity 0 until load is replaced by a poster.

**P14 — Truth in 3D.** No numbers, charts, tickers, readouts, node maps, pin locations, "live" dots or hashrate-style counters rendered inside the 3D scene. Chapter captions label the camera's subject (e.g. site / hall / tray / ledger; final wording approved by the copy owner) and are navigational, never service claims. Every photo plate is a real graded photograph of hardware or facility environment; when a plate or poster implies a facility, the existing `Illustrative · data-centre environment` caption sits in the DOM; on machine detail the "Illustrative hardware · not the exact model" caption stays visible. Nothing in the 3D layer invents data to fill a number-shaped hole. *Anchor:* brand rule; RESEARCH §8 item 12; Never Just a Building only earns its dot-world because 130,000 points are real sourced data.

**P15 — Route gating.** WebGL runs on exactly two routes: `/` (Concept A, full tier only) and `/machines/[slug]` (Concept B, full tier only). `/machines`, `/how-it-works`, `/about`, `/contact` get DOM scroll choreography only. `/faq`, all legal routes, all auth routes, `/dashboard/*` and `/admin/*` load zero motion JS (no Lenis, no GSAP, no three). If the homepage is restored from `<Activity>` hidden, the scene must not mount until visible again. *Anchor:* 3D-PLAN §6 matrix; legal and money surfaces stay calm and still (RESEARCH §5.9).

**P16 — Machine detail "Tray" numbers.** 160vh wrapper / 100svh sticky stage (60vh travel) on desktop full; Concept B with 18–30k triangles, 6–9 draw calls, fov 28°, yaw −16°→+10° over p 0–0.55, pitch 6°→11°, radius 1.05→0.90, tray slide +0.06 over p 0.55–0.80, settle 0.80–1.00; pointer tilt ≤2.5° yaw / ≤1.5° pitch, damping 0.08/frame, disabled while scrolling and on coarse pointers. Poster = existing `HardwarePhoto`. On LITE and reduced motion the figure is the static `HardwarePhoto` at its existing 4:3 ratio. *Anchor:* Concept B; Shopify Supply and Stripe Press show photo + physical object combinations read premium at low cost.

**P17 — Accessibility of the 3D layer.** Canvas is decorative: `aria-hidden="true"`, `role="presentation"`, never focusable, never the only home of any text. All headings, copy, CTAs and captions are DOM text. Focus ring `#D9B66F` outer + `#091B2E` offset remains visible above the canvas. Tab order matches DOM order (header → skip link → H1 → CTA → sections). No keyboard trap, no scroll-hijack; `Home`/`End`/`PageDown` work through native scroll. Chapter captions are not live regions; if a caption conveys information not otherwise on the page, it also exists as static text in the next section. *Anchor:* RESEARCH §6.3–6.5; MDN reduced-motion; WCAG 2.2.

**P18 — Hard motion tiers (summary; exact rendering in the final section).** FULL = `(min-width: 1024px)` AND `(hover: hover) and (pointer: fine)` AND not low-memory AND not save-data AND `prefers-reduced-motion: no-preference` AND WebGL2 available. Everything else = LITE poster. In LITE, three.js is never imported, Lenis is never constructed, hero wrapper is auto height (no pin), How It Works is a plain stacked list, and the poster is the hero artwork. A live change to `prefers-reduced-motion: reduce` disposes the renderer and swaps to the poster without reload. *Anchor:* Lenis `respectReducedMotion` live behaviour; MDN; 3D-PLAN §3.4 tiers.

---

## Performance budget

Hard limits. A number over its **fail** value blocks merge; the target is the shipping value. Measurements come from `renderer.info` (read once after mount and behind a `?debug=3d` flag), Chrome DevTools Performance, `web-vitals` field data, and `ffprobe`/byte counts for assets. Reference machine for "desktop full": 2021+ laptop with integrated GPU at 1440×900, DPR 1–1.25; also test a 5-year-old Android at 390×844 (LITE) and an M-series laptop at 1440×900 DPR 2.

### A. Transferred bytes (cold load)

| Item | Target | Fail | Notes |
|---|---|---|---|
| JS added to initial blocking bundle | **0 KB** | >0 KB | GSAP, Lenis and three are all dynamic imports |
| DOM motion chunk (GSAP core + ScrollTrigger + Lenis + glue), gz | ≤57 KB | >65 KB | GSAP+ST ≈50 KB, Lenis ≈5–7 KB |
| 3D chunk (three min + scene + glue), gz | ≤193 KB | >210 KB | If R3F/fiber pushes this over, drop fiber for plain three (3D-PLAN §2 fallback) |
| **Motion layer JS total, gz** | **≤250 KB** | **>270 KB** | ≈ 1/3 of the JS weight Monet 100's teardown reports (620+160+115 KB) |
| Poster (LCP): desktop 1920×1080 / mobile 1080×1350, AVIF or WebP | ≤180 KB / ≤120 KB | >220 KB / >150 KB | `fetchpriority="high"`, eager, explicit dimensions |
| 3D photo plates (3 files: 2048², 1024², 512²) | ≤400 KB | >500 KB | 1×2048 ≤250 KB, 1×1024 ≤100 KB, 1×512 ≤50 KB, AVIF/WebP |
| **3D payload total (plates + poster)** | **≤650 KB** | **>800 KB** | vs peers: EDOLUS 47.0 MB, Hut 8 40.7 MB, Cerebrium GLBs 33,944 B + 36,660 B (proof small is possible) |
| GLB / GLTF / DRACO / KTX2 / HDR / audio files | **0 KB** | >0 KB | Procedural geometry only in v1; no audio stems (EDOLUS ships 13.70 MB audio) |
| Fonts added | 0 KB | >0 KB | Existing `next/font` families only |

### B. GPU and runtime (FULL tier, home hero; Concept B numbers in parentheses)

| Resource | Target | Fail |
|---|---|---|
| Draw calls per frame (`renderer.info.render.calls`) | **16–20 (6–9)**, cap 24 (10) | >40 (>16) |
| Triangles in view | **50–90k (18–30k)**, cap 120k | >180k (>40k) |
| Unique meshes / geometries | ≤14 / ≤24 | >20 / >40 |
| Materials / shader programs | ≤8 / ≤5 | >10 / >6 |
| Lights | 3 (1 hemisphere, 2 directional) | >3 or any point/spot light |
| Shadow maps / post-processing passes | **0 / 0** | any shadow map or pass |
| Textures | 1×2048² + 1×1024² + 1×512² + 1 generated 256² decal (0 KB transferred) | any 4096² (64 MiB RGBA / 85.3 MiB with mips) |
| GPU texture memory (RGBA8 + mips) | **≈28.2 MiB** (21.3 + 5.3 + 1.3 + 0.3), cap 30 MiB | >32 MiB (steo.io budget) |
| DPR | start `min(dpr, 1.25)`, cap `min(dpr, 1.5)`, floor `min(dpr, 0.75)` | uncapped, or >1.75 anywhere |
| Frame work (script + render) | median ≤6 ms, p95 ≤10 ms | median >10 ms at 60 Hz |
| Frame interval while scrolling | p95 ≤20 ms (≥50 fps) | median >16.7 ms for 2 s |
| Long tasks during load and scroll | 0 over 50 ms | any >50 ms |
| `compileAsync` before first visible frame | ≤80 ms, done behind poster | shader-compile hitch on reveal |
| Steady state at rest / off-screen | **0 frames/s**, 0 GPU work | any rAF running off-screen or at rest |
| WebGL errors / context losses | 0 | any unhandled loss |
| Memory after settling | geometries ≤24, textures ≤5, programs ≤6 | growth across scroll cycles |

### C. Core Web Vitals (field, p75, mobile and desktop segmented)

| Metric | Target | Hard threshold | Notes |
|---|---|---|---|
| LCP | ≤1.8 s desktop, ≤2.5 s mobile | 2.5 s | LCP element = poster or H1; never the canvas |
| INP | ≤120 ms | 200 ms | CTA click never waits on 3D chunk; long tasks broken up |
| CLS | ≤0.02 | 0.1 | 100svh stage, fixed wrapper heights, poster dimensions reserved, no content inserted above |
| TTFB | ≤0.8 s | — | Prerendered route (Next 16, `cacheComponents`) |
| Lab TBT | ≤200 ms | — | Lighthouse mobile, throttled |

### D. Load sequence (cold, mid-tier 4G; targets)

| t | Event |
|---|---|
| 0–0.8 s | HTML/TTFB; poster + H1 in initial HTML |
| ≤1.8–2.2 s | LCP (poster/H1); page fully readable and clickable with zero motion JS |
| after LCP or first intent | DOM motion chunk ≤57 KB gz → reveals, ticker, How It Works scrub active (~2.2–2.6 s) |
| `requestIdleCallback` (timeout 1,200 ms) or hero intersection (+200 px) | 3D chunk ≤193 KB gz + 3 plates ≤400 KB |
| ready | `compileAsync` ≤80 ms → canvas cross-fade 420 ms → first frame |
| any time before ready | if `p ≥ 1` or stage bottom < 0, abort mount; poster stays; zero wasted bytes if abort happens before import |
| slow links | acceptable that 3D never mounts; LITE experience is already complete |

### E. Kill switches and adaptive ladder

1. 45-frame median >22 ms → DPR −0.25 (never below floor), cooldown 1,500 ms.
2. Two consecutive slow windows at floor → `setTier('static')`: dispose renderer, show poster, session flag.
3. `webglcontextlost` → `preventDefault()`, dispose, poster, session flag.
4. Low memory (`hardwareConcurrency ≤ 4` or `deviceMemory ≤ 4`), `saveData`, `prefers-reduced-data`, reduced motion → never start (LITE).
5. Cache the tier decision per session (`window.__mc3dTier`) so route changes and `<Activity>` restores do not re-probe or re-mount.

---

## Anti-patterns to avoid

1. **Full-screen loaders, minimum display times and fake progress.** EDOLUS enforces `REVEAL_MIN_MS 3000` and `FAKE_FILL_MS 3500`; Monet 100 holds a loader for at least 6.5 s and blocks scroll until "Enter". *Do:* poster-first, no loader, no gate.
2. **Asset totals in the tens of megabytes.** EDOLUS 194 assets / 47.0 MB; Hut 8 40.7 MB; Monet 100 11 MB frame sequence, 24×0.5 MB thumbnail sheets, 2.5 MB music, 620 KB three.js + 160 KB effects + 115 KB GSAP. *Do:* ≤650 KB 3D payload, ≤250 KB gz motion JS.
3. **Neon/cyberpunk/gamer cues:** purple–cyan gradients, HUD rings, scanlines, glitch, bloom, lens flare, bokeh particles, wireframe grids, hex nodes, glowing dice/chips/coins, "matrix" rain, orbiting auto-spin hero objects. They read as consumer Web3 and break "institutional luxury infrastructure".
4. **Scroll-jacking:** scroll locked behind an intro, long pins in the hero, wheel hijacking beyond smoothing, hidden system cursor (Monet 100), sticky sections that exceed 4.5 viewports. Scroll is never blocked; native scrollbar and keyboard always work.
5. **Fake telemetry and invented geography:** hashrate counters, "live" node maps with fictional locations, pseudo-HUD readouts, charts animated with made-up numbers, network fields with pins. If a number is not in the database or a capability fact, it does not exist in the UI.
6. **Photoreal sci-fi role-play.** EDOLUS works because it is a 47 MB showreel for a fictional company; a procedural low-budget imitation reads as a game. Stylised maquette > fake photorealism.
7. **Copying competitor trade dress:** Hut 8's white miniature world + green flow lines, EDOLUS's descent script and "intelligence layer", Never Just a Building's US dot-map, Stripe Press's bookshelf, or any competitor logo/palette. Borrow the *principle* (single camera, scale model, physical object), never the look.
8. **One mesh per object and hidden authoring leftovers.** 10,000 separate meshes = 10,001 draw calls / 10.3 ms CPU vs InstancedMesh 2 calls / 0.16 ms (spareilleux); ~19,000 separate boxes ran <20 fps until merged into one geometry (three.js manual). Merge, instance, share materials, and delete hidden nodes.
9. **DPR roulette.** Uncapped `devicePixelRatio` on a 3× phone renders 9× the pixels; a fixed DPR 2 with no fallback (Hut 8 chunk) is fine on an M-series laptop and hostile to a 5-year-old Android. Use the adaptive ladder; never a static 2.
10. **Oversized textures and default post-processing.** A 4096² texture is 64 MiB of RGBA (85.3 MiB with mips) before any shader runs; bloom/DoF/AO passes multiply the frame cost and blur type. 2048² max, one only; zero passes.
11. **Spinning up render loops that never sleep.** rAF running off-screen, in hidden tabs, or while the scroll is at rest; `getError`/`readPixels` called per frame. Gate with IntersectionObserver + visibilitychange, render on demand, keep diagnostics behind a debug flag.
12. **Scrim rectangles over 3D.** Per-block dark plates always look like patches; text over the scene uses side separation, one viewport-wide atmosphere gradient, a continuous dim ramp, and heavier lead weight (500).
13. **Always-on sound and hidden interaction models.** No auto-playing audio, no opt-out-only soundscape (EDOLUS ships three stems and tells users to wear headphones; ours ships zero audio). No hover-only information, no scroll-hover hybrids.
14. **Pseudo-speculative code and CSS debt.** 948 `!important` rules, faux italic synthesised by the browser, 1 MB unguarded scene scripts, dead code for scenes nobody sees (Monet 100 teardown). Use true Instrument Serif italic, tokenised CSS, measured budgets, no dead scenes.
15. **Stacking 3D on reading and money surfaces.** No WebGL on FAQ, legal, auth, contact, dashboards or admin; no parallax on text, spec tables or rental panels; forms never move. The 3D layer sells the story; it never sits between a user and a decision.

---

## Mobile & reduced-motion fallback

### Tier decision (exact logic)

Evaluate once inside an effect (Next 16 `cacheComponents`: never during render), cache on `window.__mc3dTier`; update live on media-query change.

```js
const reduced  = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine     = matchMedia('(hover: hover) and (pointer: fine)').matches;
const desktop  = matchMedia('(min-width: 1024px)').matches;
const saveData = navigator.connection?.saveData === true
              || matchMedia('(prefers-reduced-data: reduce)').matches;
const lowMem   = (navigator.hardwareConcurrency ?? 8) <= 4
              || (navigator.deviceMemory ?? 8) <= 4;
const webgl2   = !!document.createElement('canvas').getContext('webgl2');

const FULL = desktop && fine && !lowMem && !saveData && !reduced && webgl2;
```

- **FULL** → Concept A on `/`, Concept B on `/machines/[slug]`; adaptive DPR ladder; demand rendering.
- **LITE** (everything else, including every phone and tablet in v1) → static poster rendering described below. No threshold re-negotiation on scroll.
- If `prefers-reduced-motion` flips to `reduce` while FULL is running: dispose the renderer, remove listeners, set the poster, apply final states to every scrubbed element; no reload. If it flips back, stay LITE for the session.

### LITE rendering — exact

**Home hero (all phones, tablets, coarse pointers <1024 px; also desktop without WebGL2 or on low-memory/save-data machines):**

- No WebGL, no three.js import, no Lenis, no ScrollTrigger scrub on this route's hero; no GSAP required at all on touch devices.
- Wrapper: `height: auto`; no sticky; no 260vh; no scroll-linked copy exit; no chapter captions.
- Media: `<picture>` with AVIF then WebP, art-directed crop **4:5 at ≤640 px** (1080×1350, ≤120 KB; ≤80 KB under save-data) and **16:9 at 641–1023 px** (1600×900, ≤150 KB). `aspect-ratio: 4 / 5` (or `16 / 9`) reserves the box → CLS 0. `fetchpriority="high"`, `loading="eager"`, `decoding="async"`, `sizes="100vw"`.
- Poster subject: the graded real data-centre aisle (`hero-data-centre-aisle`), framed like the Depth 2/3 still with the aisle vanishing point right of centre; this is the same visual world as the FULL descent.
- Overlay: full-bleed vertical atmosphere gradient, no edge: `linear-gradient(180deg, rgba(9,27,46,.15) 0%, rgba(9,27,46,.62) 48%, rgba(9,27,46,.95) 100%)`. Text sits in the lower 46% over the darkest part.
- Copy stack (DOM order): eyebrow (12 px mono), H1 (44→64 px, one Instrument Serif italic phrase, max 3 lines), lead 17–18 px weight 500, primary gold CTA 48 px min-height (full-width ≤420 px or auto), risk microcopy under CTA. All present in HTML without JS.
- Load motion (only when not reduced motion): existing H1 line-mask 700 ms / stagger 70 ms; lead and CTA 400 ms; nothing scroll-linked. Reveal-on-scroll for later sections uses the existing CSS `[data-reveal]` 24 px / 720 ms system, `IntersectionObserver` once.
- Below the hero: spec ticker keeps its 42 s linear loop but pauses off-screen and on focus; metrics strip 2×2 grid, no count-up; machine showcase single column; How It Works is a plain stacked list with all four steps visible (no sticky rail, no cross-fade scrub); estimate-vs-risk, bento and CTA slab appear in order with reveals only; conic arc runs on the featured card only and pauses off-screen; no parallax anywhere; pointer tilt/magnetic effects off; max 2 simultaneous motions.
- `aria-hidden` not needed (no canvas). H1 is the LCP candidate if the poster finishes later.

**Reduced motion (`prefers-reduced-motion: reduce`), any viewport width:**

- Same LITE rendering, with these differences: hero wrapper auto height; poster is **16:9** on desktop (≤180 KB), 4:5 on mobile; H1/lead/CTA fade in 0 ms (all content visible immediately, no line-mask); all `[data-reveal]` and scrub elements render in their final state (`opacity: 1; transform: none`); ticker is a static wrapped list (or hidden if the catalogue is empty); conic arc static at its resting opacity; decorative CSS blobs (auth pages) static; no smooth scrolling (`scroll-behavior: auto`); any count-up (not used in 3D anyway) shows the final value; no sticky step rail; native scroll only; Lenis and three are never imported.
- Focus, contrast, tap targets (≥44 px), captions and credits are identical to LITE.

**LITE on `/machines/[slug]`:** the hero `<figure>` shows the existing `HardwarePhoto` at its 4:3 aspect ratio (static, `loading="eager"`, `fetchpriority="high"` on the machine hero), with the caption "Illustrative hardware · not the exact model"; no 160vh wrapper, no sticky stage, no pointer tilt. Spec tables, scenario table and rental panel are untouched; the rental panel's sticky behaviour follows the existing 3D-PLAN rules (desktop only).

**FULL-tier failure rendering (chunk fails, WebGL2 context fails, kill switch trips, context lost):**

- Add `.stage--static` to the hero stage: canvas `opacity 0` (160 ms), poster `opacity 1` (already beneath), copy column rendered in its **initial** state (H1, lead, CTA visible, scroll hint hidden), captions hidden. Keep the wrapper at its rendered 260vh and the stage sticky with the poster until the wrapper scrolls away — collapsing the wrapper after mount would shift the scroll position and register CLS; stop all scroll-driven 3D and leave the poster and overlay static at their resting values. Set the session flag so it never retries. Machine detail falls back to the static `HardwarePhoto` inside the existing 4:3 figure.
- No error toast, no "WebGL not supported" banner; the page simply is the static version.

**Data and privacy:** the 3D layer makes zero network requests beyond the three first-party photo plates and its own JS chunk; no analytics beacons inside the loop, no third-party CDNs, no audio downloads, no cookies. Captions and credits stay in the DOM in every tier.

---

*End of research. All measurements were taken 2026-12-21 from the URLs in `## Sources`; constants attributed to peer production code are cited to be re-checked at implementation time, and budget values are editable in one place (`lib/motion/budget.ts` once the build starts).*
