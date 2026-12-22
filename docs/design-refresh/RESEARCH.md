# MineCore Design Research (2026-12)

**Scope:** Refresh of the MineCore marketing site and app UI (Next.js 16, Tailwind v4) away from the
current "navy/gold glass fintech" look toward a 2025–2026 current, premium, institutional direction.
**Researcher:** researcher subagent · **Date:** 2026-12-20 · **Status:** Final, supersedes `docs/DESIGN_RESEARCH.md`
for the refresh (that document's two-tier glass, amount-typography and admin-table rules remain valid and are carried forward).

**Brand truth (unchanged):** MineCore rents crypto mining power. Copy describes capability, process and
contract terms only. No profit promises, no invented statistics, no fabricated testimonials or logos.
Any number shown in a UI must come from the database or be phrased as a capability fact.

---

## 1. Direction in one paragraph

**"Institutional luxury infrastructure."** The visual reference set has moved: the loud 2021-style
Web3 look (neon edges, glowing orbs, glass on every card, 3D coins) now reads as dated and consumer-grade
in 2026. Current best-in-class dark brands in the same research set — *Dude Studios' 12 teardowns of the
best Web3 sites of 2026*, *Awwwards Moto Finance (SOTD Sep 2026)*, *Awwwards Sui (SOTD Jun 2026)*,
Pinterest's dark-luxury-dashboard and bento boards — are calm, photographic, typographically loud only in
one place, and use colour as a rare material accent rather than a light source. We adopt that:
real data-centre photography graded into Deep Navy duotone, oversized editorial Manrope with a serif
italic accent phrase, calm light reading surfaces for anything a user must actually understand
(disclosures, pricing, risk, tables), dark cinematic chapters alternating with light, and glass kept
only where it floats over content (header, mobile tab bar, hero data chips). Gold is demoted from
"the theme" to a 5–8% accent that marks one primary action per section and nothing else.

---

## 2. Sources checked

Access status legend: **D** = fetched and read directly in-session; **P** = page blocked/JS-only,
content read from search-result snippets, mirrors or the asset CDN; **C** = checked via HTTP status.

### 2.1 Pinterest (primary discovery — visual trend layer)

Search queries run: `Pinterest futuristic website design 2026`, `Pinterest dark luxury fintech landing page`,
`Pinterest web3 crypto website design dark gold`, `Pinterest bento grid landing page dark gold`,
`Pinterest glassmorphism 2026 trend liquid glass web design`, `Pinterest scroll animation website hero kinetic typography`,
`Pinterest glowing gradient border card design dark UI 2026`.

All Pinterest URLs returned only titles (login wall / JS) — **P** unless noted.

| URL | What was on it | Why it matters to MineCore |
|---|---|---|
| `pinterest.com/ideas/futuristic-website-design-with-dark-theme/951735581176/` | Idea feed: dark futuristic heroes, 2026 | Confirms "futuristic" ≠ neon; top pins are photographic-dark with one accent |
| `pinterest.com/usemuzli/website-design/` (900+ «best website design 2026») | Curated board, 2026 | Editorial serif + dark photography frequency; source of the serif-accent idea |
| `pinterest.com/marti3534/web-design/` (160 ideas, 2026) | Board, 2026 | Bento + full-bleed photo hero mix |
| `pinterest.com/taqwah_agency/bento-grid-ui-ux-design-bento-branding-ideas/` (110 ideas, 2026) | Bento grid UI/UX board | Bento cell grammar: one big cell + 2–4 small, mixed light/dark cells |
| `pinterest.com/ideas/dark-mode-fintech-design/955642004741` | Dark fintech feed | Confirms dark-mode finance is now a saturated, undifferentiated look — need a differentiator |
| `pinterest.com/ideas/luxury-dark-dashboard-ui/941202378017` | Luxury dark dashboards | Large tabular numerals, thin gold rules, restrained charts |
| `pinterest.com/pin/393713192447892348` (Dark Glassmorphism Finance Dashboard) | Glass dashboard pin | The exact style we are moving *away* from at card level |
| `pinterest.com/pin/luxury-dark-login-ui-design--765541636704961130` + `pinterest.com/pin/43065740182722490` | Luxury dark login screens | 40/60 split auth shell, dark brand side with a single statement |
| `pinterest.com/pin/27866091442775079` (AI fintech SaaS dark dashboard) | Dark dashboard | Dense KPI row + sparkline pattern for customer dashboard |
| `in.pinterest.com/pin/dark-website-design-bento-grid-hero-section-component-for-framer-using-the-frameblox-ui-kit--355010383150111318/` | Bento hero component | Hero = headline + bento chips over dark photo |
| `pinterest.com/pin/1065101380647659828/` (Bento Grid Design, 2025-10-29) | Bento grid | 12-col bento with one photographic cell |
| `pinterest.com/pin/675751119100320399` (Type animation 2 — King Creative, Awwwards) | Kinetic type | Line-mask word reveal as hero motion |
| `pinterest.com/pin/kinetic-typography-animation-sennep--7951736836246664` | Kinetic typography | Per-word mask + stagger timing reference |
| `pinterest.com/pin/490048003216296505` (10 UI/UX trends 2026) | Trend list pin | Glass 2.0, bento, oversized type, dark/light contrast |
| `pinterest.com/pin/2533343539579678`, `pinterest.com/pin/324681454412530401` (Liquid Glass UI 2026 / Liquid Glass UI), `in.pinterest.com/yesudas4you/liquid-glass-or-glassmorphism/` (28 ideas, Mar 2026) | Liquid glass pins/board | Liquid glass is current but must be restricted to floating chrome (see §3 P4) |
| `pinterest.com/ideas/crypto-website-design/906720220523`, `pinterest.com/ideas/best-crypto-website-design/959490551626` | Crypto feeds | Most crypto pins are still neon/dark-glass → category look is undifferentiated, avoid |
| `pinterest.com/pin/844495367672408600` (web3 dashboard case study) | Web3 dashboard | Wallet-card pattern (balance hero + ledger) |
| `pinterest.com/pin/scnk-promotional-website--206321226664946206` | Promo site pin | Large type + grain + single accent |
| `pinterest.com/qingpingguo4812/...` | Board (snippet only) | Dark UI, gold hairlines |

**Pinterest DESIGN.md teardown** (via `shadcn.io/design/pinterest` — **P**): 70 px display headline against
16 px body (≈4.4× jump), 16/32/999 radii, single red accent used on <5% of surface, 8 px masonry gutters.
Adopted as the "type jumps hard, colour stays quiet" ratio.

### 2.2 Awwwards (quality benchmark, 2026 winners)

| URL | Access | What works | Fit |
|---|---|---|---|
| `awwwards.com/sites/moto-finance` — Site of the Day, 24 Sep 2026, jury 7.3/10 | **D** | Near-black olive `#0B0C07` + light `#E1E5E5`; full-bleed photographic background; scroll parallax + 3D product; GSAP; large type over imagery | Precedent for dark photographic hero with one accent; proves "quiet dark + photo" wins SOTD in 2026 |
| `awwwards.com/sites/sui` — Site of the Day, 23 Jun 2026, 7.38 | **D** | `#298DFF` on `#000`; brief intro; gradient transition into content; hover states; large interactive footer | Footer as a brand moment (watermark wordmark) |
| `awwwards.com/sites/genesis-fx-markets` — Nominee, 2 Nov 2026 | **D** | Luminous globe + dark data interface | Dark-finance interaction language; too literal-globe for us (rejected) |
| `awwwards.com/websites/fintech/` | **D** | Category listing — dominant 2026 fintech look is dark + one saturated accent + big type | Confirms our refresh direction is the current standard, not a guess |

### 2.3 Behance (case studies — **P**, 403 / snippet-only)

| URL / project | What it shows | Takeaway |
|---|---|---|
| `behance.net/gallery/244022429/Finup` (HTTP 403 direct) | Fintech landing, 2026 | Dark hero + product screenshot card; not copied |
| `behance.net/gallery/209931011/...` Spark Bitcoin DeFi | Bitcoin/DeFi brand system | Gold-on-navy accepted in category → we keep palette but reduce gold area |
| `behance.net/gallery/243565587/...` CryptoNick | Crypto consumer app | Neon excess — reject |
| `behance.net/gallery/236298027/...` DeFiNest | DeFi dashboard | Card grid density |
| `behance.net/gallery/243194637/...` SafeCore | Security/infra | Mono eyebrows + spec tables |
| `behance.net/gallery/244678523/...` Designing a Modern Crypto Platform | 2026 process deck | Light/dark alternating chapters |
| `behance.net/gallery/244131915/...` Finflow | Payments UI | Ledger table rhythm |

### 2.4 Dribbble (shots — **P**, JS-only / empty body)

| Shot | Designer | Takeaway |
|---|---|---|
| `dribbble.com/shots/26725144` LN Compute — bitcoin mining brand/website | Sumaart | Closest direct peer: mining brand is being art-directed as "infrastructure", not "crypto" → dark + technical mono + restrained amber |
| `dribbble.com/shots/25685651` Gold Coin Fintech Dashboard | Sam Halpert (Awsmd) | Gold used as thin rule / filled single button only |
| `dribbble.com/shots/25675622` FinEase | — | Card radius 20–24, soft shadow |
| `dribbble.com/shots/25358725` Cruscott | — | Dark marketing → light product transition |
| `dribbble.com/shots/27446876` KASHFLOW | — | Mono tabular amounts |
| `dribbble.com/shots/27183869` Accepty | — | Bento marketing grid |
| `dribbble.com/shots/6152903` Knox | — | Security vault dark imagery |

### 2.5 Platform / trend reports (**D** unless noted)

| URL | Key extractable numbers |
|---|---|
| `dude-studios.com/best-web3-websites-2026` | 12 teardowns; **0 use neon gradients**; trust proof placed under headline (Kraken); product UI as hero; editorial serif used by Hyperliquid; Base's restraint; Moto's photography |
| `liquidglassdesign.com/blog/liquid-glass-website-examples` | Glass only on nav/toolbars + at most one hero element; forms and tables stay solid; WCAG 4.5:1 text / 3:1 non-text; `@supports` + `prefers-contrast: more` fallback; keep live blur surfaces to 1–2 |
| `goodui.dev/components/cards/glow-border` | Rotating conic arc **6 s linear**, blur **14 px**, 1 px border, rest opacity **.25 → .75** on hover over **0.4 s**, pauses off-screen |
| `designlounge.live/p/hero-kinetic-scroll-type` | Variable Anybody up to **184 px**, pin **560 px** of scroll, **420 ms** expo pointer response, **160 ms** micro-interactions, **1.6 s** live-dot pulse, **100 ms** clock, reduced-motion static fallback |
| `ragedesigner.com/2026-design-trends` | Bento gap ≥ **12 px**; Glass 2.0 = blur **16 px**, fill `rgba(255,255,255,.08–.18)`, 1 px `rgba(255,255,255,.15)` border; **5-level** dark elevation; 5 mesh blobs **14–25 s**, `mix-blend: screen`, blur **80–100 px**; hover/press spring; progress **800 ms ease-out**; sticky story **500vh** |
| `figma.com/resource-library/web-design-trends` | 2026 themes: 3D/immersive, bold kinetic typography, dark mode, motion/scrollytelling |
| `shadcn.io/design/pinterest` (**P**) | 70 px display → 16 px body, radii 16/32/999, 8 px gutters, one accent |
| `theseeker.io/ref/19525` (**P**) | Dark-gold bento palette `#141413 / #1E1E1C / #E8C547 / #B8973A` — gold as line/accent on near-black works |
| `contra.com` Omnes (institutional Bitcoin-mining platform) (**P**) | Institutional mining positioned as energy/infra, not crypto |
| `revamp.dev` crypto-mining template, `flowfav.com` InfraML, `display.website` proto, `jhachet.fr` blobb.io, `juncastudio.com` deeptech 2026, `toimi.pro` fintech 2026, `designforb2b.com` proto-rig (**P**) | Templates confirm the category default is still dark-glass-with-glow → **rejected** as reference (same as current site) |
| `fonts.googleapis.com/css2?family=…` (**C**, HTTP 200) | Instrument Serif 400 + italic; JetBrains Mono 500/600; Geist Mono; IBM Plex Mono all serve from Google Fonts |

### 2.6 Stock photography (**C** CDN + **P** pages via r.jina.ai proxy)

Pexels CDN pattern: `https://images.pexels.com/photos/<ID>/pexels-photo-<ID>.jpeg?auto=compress&cs=tinysrgb&w=2400`
— all IDs below returned HTTP 200 `image/jpeg`. Licences: **Pexels License** (free, commercial use, no
attribution required — credit given anyway). Hero-use candidates carry the note: *generic stock, illustrative
of a data-centre environment, not a MineCore facility.*

| Photo ID | Photographer | Subject | Dimensions / colours | Direct URL | Licence source |
|---|---|---|---|---|---|
| 17489163 | panumas nikhomkhai (`@cookiecutter`) | Server racks, blue cable rows | landscape | `https://images.pexels.com/photos/17489163/pexels-photo-17489163.jpeg?auto=compress&cs=tinysrgb&w=2400` | `pexels.com/license/` |
| 17489160 | panumas nikhomkhai | Rack corridor | landscape | `…/photos/17489160/pexels-photo-17489160.jpeg?auto=compress&cs=tinysrgb&w=2400` | `pexels.com/license/` |
| 17489150 | panumas nikhomkhai | Server detail | landscape | `…/photos/17489150/pexels-photo-17489150.jpeg?auto=compress&cs=tinysrgb&w=2400` | `pexels.com/license/` |
| 4508751 | Brett Sayles | Data-centre aisle, industrial ceiling | landscape (**P** page, CDN **C**) | `…/photos/4508751/pexels-photo-4508751.jpeg?auto=compress&cs=tinysrgb&w=2400` | `pexels.com/license/` |
| 37635304 | achim pock (`wal_172619`) | Server rack close-up, warm gold highlights | 4241×2817; palette `#1a5391 #291d12 #62a4d8 #6c491c #9f8561 #e7d2ad` | `…/photos/37635304/pexels-photo-37635304.jpeg?auto=compress&cs=tinysrgb&w=2400` | `pexels.com/license/` |
| 36122687 | Robert Clark | Technician / rack, portrait | 4160×6240, 2:3, Feb 2026 | `…/photos/36122687/pexels-photo-36122687.jpeg?auto=compress&cs=tinysrgb&w=2400` | `pexels.com/license/` |
| 37605913 | panumas nikhomkhai | Rack / cabling | landscape | `…/photos/37605913/pexels-photo-37605913.jpeg?auto=compress&cs=tinysrgb&w=2400` | `pexels.com/license/` |
| 37730211 | panumas nikhomkhai | Server room | landscape | `…/photos/37730211/pexels-photo-37730211.jpeg?auto=compress&cs=tinysrgb&w=2400` | `pexels.com/license/` |
| 1148820 | panumas nikhomkhai | Server aisle perspective | landscape (**P** page, CDN **C**) | `…/photos/1148820/pexels-photo-1148820.jpeg?auto=compress&cs=tinysrgb&w=2400` | `pexels.com/license/` |
| 37425232, 35960986, 19562593 | per Pexels listing | Data-centre / hardware alternates | landscape | `…/photos/<ID>/pexels-photo-<ID>.jpeg?auto=compress&cs=tinysrgb&w=2400` | `pexels.com/license/` |

Unsplash free alternates (**P**): Kevin Ache `2JJ3wBHu4_0`, Tony Marinescu `fImCPTZ026U`, Winston Chen
`iZe21DzHnUg` — all free Unsplash Licence. **Avoid** Unsplash+ / Getty items surfaced in the same search
(Dmitrii Shirnin `ieUxQ4UeKBI`, Getty `GVJ27lB0Fsg`, `fLVarAqM4v0`) — paid licence, not usable by default.

---

## 3. Patterns adopted

Each pattern: **what the source shows** → **why it fits MineCore** → **exact applied decision with numbers**.
All values are design instructions for the refresh; nothing here changes product behaviour or copy claims.

### P1 — Dark photographic hero, not dark gradient hero
- **Source:** Awwwards Moto Finance (SOTD 24 Sep 2026) full-bleed photo background + large type; Dude
  Studios 2026 teardown ("0 neon gradients", product/real imagery as hero); Pinterest dark-futuristic feed.
- **Why MineCore:** the category is physical infrastructure. A real rack corridor graded to navy is
  evidence; a CSS glow is decoration. It also immediately separates us from the neon crypto default.
- **Applied:** Home hero background = Pexels 17489163 (or 37635304 for its warm gold rack highlights),
  `object-fit: cover`, focal point right 62% / centre. Treatment: `filter: saturate(.55) contrast(1.08) brightness(.82)`.
  Overlay: `linear-gradient(90deg, rgba(9,27,46,.96) 0%, rgba(9,27,46,.86) 34%, rgba(16,42,70,.55) 68%, rgba(23,75,120,.42) 100%)`.
  Static SVG grain `opacity: .05`, `mix-blend-mode: overlay`. Grid: 12 columns, copy in cols 1–7, visual
  chips in cols 8–12. Hero min-height `clamp(620px, 88svh, 860px)`; one-time scale `1.06 → 1.00` over 1400 ms
  on load (disabled under reduced motion). Hero H1 `clamp(2.75rem, 1.35rem + 5.6vw, 5.25rem)` (44→84 px),
  line-height 1.0, letter-spacing −0.035em, max 15 words + one Instrument Serif italic phrase.

### P2 — Hairline glass used only as floating chrome ("Glass 2.0")
- **Source:** RageDesigner 2026 trends (blur 16 px, fill .08–.18, 1 px `rgba(255,255,255,.15)` border);
  Liquid Glass examples (glass only on nav/toolbars + one hero element; tables/forms solid; WCAG 4.5:1 text,
  3:1 non-text; `@supports` + `prefers-contrast` fallback; ≤2 live blurs); Pinterest Liquid Glass pins.
- **Why MineCore:** current site puts glass on everything, which blurs the data users came to read. Restricting
  it to elements that actually overlap photography keeps the premium feel and restores legibility.
- **Applied:** Allowed glass surfaces = (1) marketing header after 24 px scroll, (2) mobile bottom tab pill,
  (3) 2–3 hero data chips, (4) auth brand-panel logo lockup. Tokens: `background: rgba(9,27,46,.62)`,
  `backdrop-filter: blur(18px) saturate(140%)` (18 px not 40 px), `border: 1px solid rgba(255,255,255,.14)`,
  `border-radius: 16px` (chips) / `999px` (pills). Solid surfaces everywhere else: light cards `#FFFFFF`
  on `#F5F7FA`, dark cards `#0D2238` on `#091B2E` (no blur). Fallback: `@supports not (backdrop-filter: blur(1px))`
  → opaque `#0B2036`; `@media (prefers-contrast: more)` → opaque + 1 px `#D9B66F` border. Header pill:
  height 56 px, `top: 16px`, `border-radius: 16px` or pill 999, max-width 1200 px, inner padding 0 20 px.
  Never more than 2 live backdrop blur elements in one viewport.

### P3 — Oversized display type with a serif italic accent phrase
- **Source:** Dude Studios 2026 (Hyperliquid/editorial serif); Pinterest "best website design 2026" board;
  Pinterest DESIGN.md ratio (70 px display vs 16 px body); Figma 2026 trends (bold kinetic typography);
  Design Lounge kinetic hero (184 px variable type).
- **Why MineCore:** Manrope alone reads "SaaS template". One serif italic phrase per screen supplies the
  luxury signal, and a 4–5× display-to-body jump gives the editorial confidence the current 38/52/58 px hero lacks.
- **Applied:** Load **Instrument Serif** (400 + italic) via `next/font/google` — accent phrase ONLY, inside
  an H1/H2 or as a pull-quote, italic, weight 400, tracking −0.01em, same optical size as the surrounding
  Manrope (inherits clamp). Never in buttons, tables, nav, form labels, or body copy. Max 6–8 words per
  phrase. Examples of use: hero second line, "Estimates are not promises." pull-quote, About statement,
  CTA slab last line, auth brand line. Headline ladder: hero H1 44→84 px; page H1 `clamp(2.375rem, 1.5rem + 3.4vw, 4rem)` (38→64);
  H2 `clamp(1.875rem, 1.25rem + 2.2vw, 3.25rem)` (30→52); H3 `clamp(1.25rem, 1.1rem + 0.6vw, 1.625rem)` (20→26);
  section eyebrow JetBrains Mono 11–12 px, 600, uppercase, +0.12em. One serif phrase per viewport, never two.

### P4 — JetBrains Mono for the technical voice
- **Source:** Behance SafeCore (mono eyebrows/spec tables); Dribbble LN Compute (mining = technical brand);
  Behance Finflow (tabular ledger); verified Google Fonts availability.
- **Why MineCore:** hashrate, wattage, serials, contract IDs, wallet addresses, txids and timestamps are
  technical facts. Monospace makes them scannable, signals "engineering", and fills the "futuristic" brief
  without neon.
- **Applied:** **JetBrains Mono** 500/600 via `next/font/google`. Used for: eyebrows, serials, machine
  model codes, spec-sheet numeric columns, hash/wallet/tx strings, tickers, table headers, KPI units,
  badge counters, the auth "Staff access / Restricted" tag. `font-variant-numeric: tabular-nums` on all money
  and metrics. Sizes: 11–12 px (+0.12em) eyebrows, 12 px table headers, 13 px spec values, 14 px inputs
  for addresses. Not for body copy, not for nav links, not for buttons.

### P5 — Bento grid for "Inside the platform", institutional densification
- **Source:** Pinterest bento boards (taqwah_agency 110 ideas; frameblox hero; Bento Grid Design 2025-10-29);
  RageDesigner 2026 (gap ≥12 px); seeeker.io dark-gold bento palette.
- **Why MineCore:** the platform has several distinct proof surfaces (contracts, payouts, ledger, fleet).
  Bento gives them calm hierarchy instead of a hero-card wall; it is the current "platform overview" default.
- **Applied:** Desktop 12-col grid, `gap: 20px` (≥12 px minimum honoured), cells 24 px radius, padding 28 px,
  rows `minmax(180px, auto)`. Composition: 1 wide cell (7 cols × 2 rows, photographic background with overlay)
  + 1 tall (5 cols × 2 rows) + 3–4 small (4 cols each). Light bento on `#FFFFFF` cells over `#F5F7FA`; dark
  bento cells `#0D2238` on `#091B2E`. Exactly one cell per bento carries a 1 px gold hairline
  `rgba(181,138,74,.35)`. Mobile: single column, gap 16 px, radius 20 px. One bento per page maximum.

### P6 — One rotating gold conic arc, only on the featured machine card
- **Source:** GoodUI glow-border (conic gradient 6 s linear, blur 14 px, 1 px border, rest opacity .25 →
  .75 over 0.4 s, pauses off-screen); Pinterest glowing-gradient-border pins.
- **Why MineCore:** a single living edge gives the "futuristic premium" cue the operator asked for, at one
  focal point, without painting the whole site with glow.
- **Applied:** Featured (first) machine card only — never on buttons, never on inputs, never on more than
  one element per viewport. Wrapper `position: relative; border-radius: 24px; padding: 1px`. Arc layer:
  `background: conic-gradient(from var(--a), transparent 0deg, rgba(217,182,111,.9) 70deg, rgba(181,138,74,.9) 110deg, transparent 200deg)`.
  Animate `--a` 0→360deg, `7s linear infinite` (slightly calmer than GoodUI's 6 s to read as luxury, not
  alarm). `filter: blur(12px)` on an outer copy + crisp 1 px inner copy. Rest opacity `.25`, hover/focus-within
  `.7`, transition `opacity 360ms cubic-bezier(.2,.7,.2,1)`. `animation-play-state: paused` via
  `IntersectionObserver` when off-screen. `prefers-reduced-motion` (or no `@property` support) → static
  gradient at 120° at opacity .45.

### P7 — Kinetic line-mask hero reveal + restrained scroll reveals
- **Source:** Design Lounge kinetic scroll type (420 ms expo pointer, 160 ms micro, pin 560 px, reduced-motion
  static); Pinterest kinetic typography pins (Type animation 2 — King Creative); Dude Studios (motion is
  punctuation, not the show); prior research tokens (reveal 22 px / 900 ms / 60 ms stagger).
- **Why MineCore:** the hero must feel "designed for 2026" from the first frame; everything below it must
  stay calm and fast for trust and for LCP.
- **Applied:** Hero H1 words (or 2–3 line groups) rise inside `overflow: hidden` masks: `translateY(110%) → 0`,
  700 ms, `cubic-bezier(.16,1,.3,1)`, stagger 70 ms, first line begins 80 ms after fonts ready. Lead paragraph
  fades up 16 px at 360 ms, CTA row at 460 ms, hero chips stagger 80 ms from 560 ms. Hero background scale
  1.06→1 over 1400 ms. Scroll reveals below the fold: opacity 0→1 + translateY 24 px→0, 720 ms,
  `cubic-bezier(.16,1,.3,1)`, stagger 70 ms across siblings, `once: true`, threshold `.18`, rootMargin `0px 0px -10% 0px`.
  No horizontal reveals, no parallax beyond a translateY(6% → −6%) on photographic bands, no scroll-jacking,
  no intro loader (Dude Studios/Moto rely on instant content). `prefers-reduced-motion: reduce` → all
  content at final state, hero scale removed, ticker stops, conic arc static.

### P8 — Sticky 4-step "How it works" instead of a flat feature grid
- **Source:** RageDesigner 2026 (sticky narrative 500vh / 100vh per beat); Figma 2026 (scrollytelling);
  Awwwards Moto/Sui (scroll as a chaptering device).
- **Why MineCore:** rental → contract → hashrate delivery → payouts is genuinely sequential. A pinned
  step column teaches it; a grid of four cards (current) does not.
- **Applied:** Section height 4 × 80vh (≈ 320vh) with a `position: sticky; top: 120px` left column
  (heading + 4 numbered steps `01`–`04` in JetBrains Mono 12 px) and a right stack of 4 panels (radius 24 px,
  each 72vh) that cross-fade (`opacity .35 → 1`, `scale .98 → 1`, 420 ms) as the active step changes.
  Active step marker: 3 px champagne left rule + text `#FFFFFF`; inactive `#C3CFDD` at 60%. Progress hint:
  1 px gold line filling over the section. On `< 1024px`: no pin, steps become a vertical timeline with
  48 px connectors. Steps are numbered only, never timed ("in minutes") unless the product confirms timing.

### P9 — Light reading surfaces for money, risk and disclosure content
- **Source:** Liquid Glass examples (forms/tables solid); Dude Studios (Kraken proof under signup);
  Dribbble Cruscott (dark marketing → light product); prior research (calm light reading surfaces).
- **Why MineCore:** risk disclosures and estimates are where trust is won or lost. Dark/serif/italic
  treatment of numbers erodes rigour; a light, quiet, well-spaced panel reads as a document.
- **Applied:** Home disclosure section, FAQ, legal pages, machine-detail spec sheet, checkout and all
  forms sit on `#FFFFFF` cards over `#F5F7FA` canvas. Text `#172334`; secondary `#5E6B7C` (not `#788596` —
  that fails AA at 3.75:1 on light; `#5E6B7C` ≈ 5.3:1); borders `#E6EAF0`. "Estimated" relationship is
  always visible: estimated daily/monthly figures get an inline mono tag `ESTIMATED` (10 px, +0.1em, `#7D5C28`
  on `#FBF4E6`, radius 6 px) directly adjacent to the number, plus a one-line link
  `Read the risk disclosure →` to `/legal/mining-risk-disclosure`. Illustrative values also carry an
  `ILLUSTRATIVE` tag. Never show an estimate without either tag. Disclosure cards use 16 px radius,
  28 px padding, 15.5 px/1.6 body, max text width 68ch, and a 2 px `#B58A4A` top rule, not a glowing border.
  Risk iconography: warning `#E5A13B` on `#FDF6E7`; error `#D94C4C` on `#FDECEC`.

### P10 — App shell: midnight sidebar + white topbar + floating pill mobile nav
- **Source:** Pinterest luxury-dark-dashboard / AI fintech dashboard pins; prior research (admin table
  density, floating pill bottom nav); RageDesigner (5-level dark elevation, spring press).
- **Why MineCore:** the app must look like a workstation, not a landing page. A fixed dark rail anchors
  navigation and brand; content lives on light for long sessions.
- **Applied:** **Sidebar** 248 px (collapsed 76 px), `#091B2E`, faint royal radial glow at top
  `radial-gradient(600px 280px at 20% 0%, rgba(23,75,120,.55), transparent 70%)`; group labels JetBrains
  Mono 11 px uppercase `#7C8DA3` +0.12em; items 40 px tall, radius 12 px, 14 px sans `#C3CFDD`, icon 18 px;
  active = text `#E8CD96`/champagne, wash `rgba(217,182,111,.14)`, 3 px left bar `#D9B66F`; hover wash
  `rgba(255,255,255,.06)` over 160 ms; wallet mini-card pinned bottom (radius 16 px, `rgba(255,255,255,.05)`,
  balance in tabular numerals, mono address truncated `0x…`). **Topbar** 64 px, `#FFFFFF` at 95% + 12 px
  blur, 1 px `#E6EAF0` bottom border; title 18 px Manrope 700; search field (⌘K button, 36 px, radius 10 px,
  `#F5F7FA`), scope chip (mono 11 px), bell 40 px hit target, wallet chip, avatar 32 px. **Content** `#F5F7FA`,
  max-width 1320 px, padding 24 px (sm) / 32 px (lg), 12-col grid gap 24 px. **Mobile:** 56 px topbar,
  bottom floating pill 62 px tall, inset 12 px each side + `env(safe-area-inset-bottom)`, radius 999,
  midnight `rgba(9,27,46,.86)` blur 18 px, 5 tabs (icon 20 px + 10 px label), active champagne icon +
  `rgba(217,182,111,.14)` pill, content bottom padding 96 px to clear it.

### P11 — Customer dashboard: balance hero + KPI row + one chart pair + ledger
- **Source:** Pinterest pin 27866091442775079 (dense KPI + sparkline); pin 844495367672408600 (web3 wallet
  case study); Dribbble Gold Coin dashboard (Awsmd) and KASHFLOW (tabular amounts); prior research.
- **Why MineCore:** the first glance should answer "how much is here, is it moving, what happened last".
- **Applied:** Row 1: dark balance hero card cols 1–8 (`#091B2E` → `#0D2238` linear, radius 24 px, padding
  32 px; label "Available balance" 13 px `#C3CFDD`; amount 44→48 px Manrope 700 tabular; currency prefix
  60% size; actions: **Deposit** gold `#D9B66F` with `#091B2E` text + **Withdraw** ghost
  `rgba(255,255,255,.08)`; mono wallet address chip with copy, radius 10 px). Cols 9–12: 2×2 light KPI cards
  (active contracts, total hashrate, estimated payout, pending) with 96×28 px sparklines (1.75 px stroke,
  last point dot). Row 2: 2/3 trend chart (area, single royal `#174B78` line, gradient fill to 0 alpha)
  + 1/3 allocation stacked bar (`#B58A4A`, `#174B78`, `#5E6B7C`, max 4 segments, legend mono 12 px).
  Row 3: ledger table 6–8 rows — 44 px row height, header mono 11 px uppercase `#5E6B7C`, 1 px `#E6EAF0`
  row rules (no zebra), amount right-aligned tabular, status pill 24 px, type tabular. No count-up on
  dashboards (numbers are state, not theatre). Cards 20 px radius, shadow `0 1px 2px rgba(16,42,70,.06), 0 8px 24px rgba(16,42,70,.06)`.

### P12 — Admin: same shell, denser, scoped
- **Source:** prior research admin tables + KPI patterns; Pinterest dark-dashboard pins; Dribbble KASHFLOW.
- **Why MineCore:** operators scan, filter, act. Density and scope clarity beat decoration.
- **Applied:** Sidebar stays midnight; a persistent **scope chip** (mono 11 px, "All customers ▾") sits in the
  topbar before search. 5 compact KPI cards in one row (cols 1–12 split 5-up; number 28–32 px; delta chip
  12 px; no sparkline except optional 64×20). Row 2: 2/3 operations chart + 1/3 queues (deposits, withdrawals,
  support; each a 56 px row with mono count and status dot). Row 3: "Needs attention" table with checkbox
  column, bulk-action bar that appears when ≥1 row is selected (fixed 56 px bar, radius 14 px, midnight,
  champagne primary action), 48 px row height, mono IDs, 12 px `#5E6B7C` secondary. Right rail (cols 9–12):
  activity feed, 64 px items, 12 px timestamps. Admin login reuses the auth shell with a mono
  `STAFF ACCESS · RESTRICTED` tag and no signup link.

### P13 — Editorial About / FAQ / Contact page structures
- **Source:** Dude Studios teardown (editorial serif long-form), Pinterest "best website design 2026"
  boards, Awwwards Sui (footer as brand moment).
- **Why MineCore:** trust in a rental business is a company-level question ("who are these people, where
  is the hardware"). Editorial rhythm answers it better than more cards.
- **Applied:** About = dark statement hero (H1 + serif italic line) → 21:9 duotone photo band (height
  `clamp(280px, 36vw, 520px)`) → light narrative column max 720 px → 3–4 numbered principles (mono `01`…,
  1 px rule) → bento or stat band if DB-backed → CTA. FAQ = light 2-col: sticky left (title 32 px + category
  chips + search input 48 px, radius 12 px), right accordion: items radius 16 px, 20 px padding, 1 px
  `#E6EAF0`, 15.5 px question, 240 ms `height`/opacity ease, open state gets a 2 px gold left rule and
  chevron rotates 180°, one open at a time, deep-linkable via `#slug`. Contact = dark left panel (40%)
  holding the serif italic line, support hours text only if confirmed, and response-channel facts; right
  white card (60%, radius 22 px, padding 36 px) with 48 px inputs radius 12 px, gold submit, inline errors
  `#D94C4C` 13 px. Auth (all five screens): 42/58 split, left midnight brand panel — photo 18% opacity
  under navy gradient, mesh blobs (≤2) `mix-blend: screen`, logo lockup top-left, serif italic one-liner,
  3 gold-icon points (icon 20 px in 36 px `rgba(217,182,111,.14)` circle), risk line mono 11 px bottom;
  right white form max 440 px, inputs 48 px radius 12 px, gold CTA 48 px, page fade-up 16 px / 500 ms,
  fields stagger 50 ms; verify = 6 OTP cells 56×64 px radius 14 px JetBrains Mono 24 px, auto-advance,
  paste support. Mobile: brand strip 160–200 px above form. Admin login: same shell, no signup link,
  `STAFF ACCESS · RESTRICTED` mono tag.

### P14 — Ticker from real catalogue only
- **Source:** Design Lounge kinetic reference (live ticker 1.6 s pulse, 100 ms updates); prior research
  (catalog-spec ticker); rail/loop pattern in dark-fintech references.
- **Why MineCore:** a moving spec strip reinforces "live infrastructure" without claiming anything false —
  as long as every string comes from the machines table.
- **Applied:** Monochrome spec rail below hero (and above footer): JetBrains Mono 12–13 px uppercase
  +0.1em, items from real machine rows — `MODEL · HASHRATE · POWER · COOLING` — separated by 8 px gold
  diamonds, `animation: ticker 42s linear infinite`, duplicated list for seamless loop, edge mask
  `linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)`, height 48 px, 1 px gold hairline
  top/bottom at 30% alpha. **If the machines table is empty the ticker is not rendered at all** — no
  placeholder strings, no invented models, no invented hashrates. Pauses on hover and off-screen; static
  wrap under reduced motion.

---

## 4. Patterns rejected (and why)

| Pattern | Where seen | Why rejected for MineCore |
|---|---|---|
| Neon cyberpunk / matrix rain / HUD scanlines | Pinterest "futuristic" pins, Behance CryptoNick, crypto templates (revamp.dev) | Reads gaming-consumer, not infrastructure; clashes with the navy/gold palette; dated by 2026 SOTD set (0 neon gradients in Dude Studios' 12) |
| Glassmorphism on every card | Current MineCore site; Pinterest "Dark Glassmorphism Finance Dashboard" | Blur over data reduces legibility and AA compliance; glass is now a commodity look. Kept only for floating chrome (P2) |
| 40 px blur / heavy layered backdrop filters | Current site; some Liquid Glass pins | Performance cost on low-end Android; Liquid Glass guidance caps live blur surfaces at 1–2 |
| 3D clip-art coins, glowing GPUs, RGB-striped renders | Behance crypto apps, Pinterest crypto feed, revamp-style templates | Looks like affiliate marketing; undermines "institutional". Real hardware photography only |
| Fake "live" stats, fake tickers, fabricated testimonials, "trusted by" logo walls | Numerous crypto/fintech templates and Behance shots | Violates truth rules. Any number must be DB-backed or phrased as capability; ticker hidden if catalogue empty (P14) |
| Count-up animation on dashboards / repeated count-ups | Various fintech dashboards, prior review | Numbers on dashboards are state users re-read; animation makes them unreliable. Count-up once only on marketing landing, 800–900 ms, respecting reduced motion |
| Long intro loaders / percentage preloaders | Awwwards Sui, Fahrenheit, some SOTD sites | Delays LCP and frustrates returning rental customers; our audience is logged-in operators, not an agency browsing for pleasure |
| Full scroll-jacking / hijacked scrollbars | Several immersive Awwwards entries | Accessibility and mobile friction; sticky chapters (P8) give the same narrative without hijack |
| WebGL hero / 3D globes | Awwwards Genesis FX (nominee), 3D trend in Figma report | Blocks LCP, heavy on mobile; the globe says "crypto" not "hardware" |
| Rainbow / aurora gradient text | Common 2023–24 SaaS; template sites | Off-palette, was already flagged in prior research; palette has no purple/teal |
| Donut charts with >4 slices, 3D pie charts | Dark dashboard pins | Unreadable at dashboard sizes; use stacked bar + legend (P11) |
| SVG wave dividers, diagonal section cuts | Old SaaS landing templates | Dated and ornamental; sections meet on straight lines or rounded dark slabs (top radius 40–48 px) |
| Serif in UI, tables, buttons or body copy | Editorial serif trend misapplied | Harms scanability; Instrument Serif stays a display accent only (P3) |
| Gold as surface colour / gold body text on white | Gold-accent boards; naive palette use | 2.9–3.1:1 contrast; gold text on light must be `#7D5C28`, on dark `#D9B66F`; gold fills only on primary CTA with `#091B2E` text |
| 8 px small bento gaps / 16 px rounded-everything | shadcn.io Pinterest design study | Pinterest's playful 16/32/999 scale is too soft for finance; our scale is 12/16/20–24/28–32/40–48 |
| Muted grey `#788596` for body on light | Current tokens | 3.75:1 on white — fails AA; replaced by `#5E6B7C` for small text (note in §6) |

---

## 5. Page-by-page design direction

Global rules for every page: 12-col grid, max content width 1280 px (marketing) / 1320 px (app), page
gutter 20 px (mobile) / 32 px (tablet) / 48 px (desktop ≥1280 px); vertical section rhythm 72 px (mobile) /
104 px (desktop) / 128 px for dark→light chapter changes; dark slabs that follow light sections use
`border-radius: 40px 40px 0 0` (48 px on home hero-adjacent CTA). One gold-filled primary action per
section — secondary actions are ghost/outline. Eyebrows are JetBrains Mono 11–12 px uppercase +0.12em,
preceded by a 20 px gold hairline, never the only H-label. Cards: radius 20 px marketing / 16 px app,
1 px border, no drop shadow on light (use border + `#FFFFFF` on `#F5F7FA`), soft shadow only on floating
panels. Focus ring everywhere: `0 0 0 2px #091B2E, 0 0 0 4px #D9B66F` (light) or `0 0 0 2px #D9B66F` (dark).

### 5.1 Home (`/`)
1. **Hero** — dark, photographic (§3 P1). Cols 1–7: eyebrow (`INFRASTRUCTURE RENTAL · [current year]`-free:
   use a static capability phrase like `HASHRATE RENTAL PLATFORM`), H1 with serif italic second line,
   18 px/1.55 lead `#C3CFDD` max 52ch, CTA row (gold primary "Start renting" / ghost "See machines"),
   one trust line directly under CTA (Dude Studios: proof under headline) — must be a real capability or
   DB fact, e.g. "Contracts, payouts and machine specs visible in one dashboard" — no invented uptime
   percentage. Cols 8–12: 2–3 dark-glass data chips (radius 16 px, 1 px `rgba(255,255,255,.14)`, padding
   16 px 18 px) stacked with 12 px offset, each a label (mono 11 px) + value (Manrope 600 20 px tabular);
   chips only render with DB values or are omitted. Spec ticker (§3 P14) sits at hero bottom, full-bleed,
   48 px. Header floats: 56 px pill, transparent at `scrollY = 0`, glass after 24 px.
2. **Metrics / trust strip** — light `#FFFFFF`, 4 cells split by 1 px `#E6EAF0` vertical rules (no cards),
   value 40→60 px Manrope 700 tabular, label 13 px `#5E6B7C`, optional mono source footnote 11 px
   (`Live catalogue · updated daily`). Each cell must be either a DB-backed count (machines listed, hashrate
   available, contracts active) or a plain capability statement (network, currencies, support channels).
   **Never** show a placeholder "0" or a fake "99.9%". If fewer than 3 real facts exist, render 2 cells at
   60% width instead of padding with invented numbers.
3. **Machines showcase** — light `#F5F7FA`. Section heading (H2 30→52 px) left, "View all machines →"
   arrow link right. Grid: featured machine card spans 2 of 3 columns (col 1–8) with the conic gold arc
   (P6), photo top 16:10 duotone, model mono label, price "From …" tabular 28 px + `/ unit / day`-style
   unit in 13 px `#5E6B7C` only if the data model supports it; 2–6 standard cards (cols 9–12 stacked or
   next row 3-up), radius 20 px, white, 1 px border, hover: lift −2 px + photo scale 1.04 over 360 ms.
   Empty-state: honest "Catalogue is being updated" panel with link to contact — no demo machines.
4. **How it works** — dark `#091B2E` sticky 4-step chapter (P8): rent → contract → hashrate live →
   payouts/visibility; numbered `01`–`04`, each number 13 px JetBrains Mono champagne; step titles 26–32 px.
5. **Estimate vs. risk disclosure** — **light** reading surface (P9). Left col 1–5: pull-quote
   "Estimates are not promises." in Instrument Serif italic 36→56 px, then 15.5 px paragraph. Right col
   6–12: a simple illustrative card showing how an estimate is labelled (dial/range illustration built
   from CSS, not real data) with `ESTIMATED` and `ILLUSTRATIVE` tags, list of risk points (network
   difficulty, energy and hosting terms, market price of the asset mined, contract terms), 2 px gold top
   rule. Footnote links to `/legal/mining-risk-disclosure`. No ROI calculator, no projected-return chart,
   no "earn up to" copy.
6. **Inside the platform** — light bento (P5), 5–6 cells, one cell with a genuine product screenshot
   (masked, demo data only, PII-free); real UI only — never a redrawn fake UI.
7. **CTA band** — midnight slab, radius 40 px top, photography at 14% opacity under navy gradient,
   H2 36→56 px with serif italic closing line, single gold button + ghost "Talk to us". No form here.
8. **Footer** — `#091B2E`, top border 1 px `rgba(255,255,255,.08)`: 5 columns (brand + short description,
   Product, Company, Legal — must include risk disclosure and terms —, Contact/status), link 14 px `#C3CFDD`
   hover `#FFFFFF` 160 ms; oversized wordmark "MINECORE" as watermark 120→220 px, `rgba(255,255,255,.04)`,
   cropped by footer bottom; bottom bar 13 px `#7C8DA3` with copyright and the risk line: "Mining outcomes
   vary; nothing on this site is a guarantee of return."

### 5.2 Machines marketplace (`/machines`)
Light canvas `#F5F7FA`. Page header: H1 38→64 px, 1–2 line description 18 px `#5E6B7C`, count of listed
machines from DB ("N machines listed" — hide if 0). Sticky filter bar under header: 64 px tall, white,
1 px `#E6EAF0`, radius 16 px, `top: 88px`, contains search (36 px), dropdowns (algorithm, availability,
price range; 36 px, radius 10 px), sort select, results count mono 12 px; on mobile collapses to a single
"Filters" pill (44 px) opening a bottom sheet. Grid: 3-up ≥1280 px, 2-up 768–1279 px, 1-up <768 px, gap
24 px; cards 20 px radius (P6-style arc only on hovered/first card, or omit on marketplace to keep grid calm —
preferred: omit here, keep arc for home featured card only). Each card: photo 16:10, model mono tag, name
20 px, 2–3 spec chips (hashrate, power, cooling) in JetBrains Mono 12 px, price row bottom with "From"
+ tabular, status pill (Available `#16A36A` on tint, Low stock `#E5A13B` tint, Rented out `#5E6B7C` tint).
Skeleton loading uses `#E6EAF0` shimmer at 1.2 s, no spinner. Pagination: "Load more" ghost button 48 px
(not numbered pages) unless result count > 48.

### 5.3 Machine detail (`/machines/[slug]`)
12-col. Breadcrumb mono 12 px. Left cols 1–7: gallery plate 4:3 radius 24 px (photo, duotone at rest,
hover reveals 8% saturation lift), thumbnails 72×72 radius 12 px; below, a spec-sheet table in a white card:
2 columns of label (mono 12 px uppercase `#5E6B7C`) / value (JetBrains Mono 14 px tabular `#172334`),
44 px rows, 1 px rules; sections "Hardware", "Hosting & power", "Contract terms". Right cols 8–12: sticky
white purchase panel `top: 96px`, radius 22 px, padding 28 px, shadow soft; price 36–40 px Manrope 700
tabular + unit; estimated payouts shown only with `ESTIMATED` tag and risk link (P9); duration selector
(segmented control 40 px, radius 10 px); quantity stepper; gold primary "Reserve contract" 48 px; ghost
"Ask a question"; micro-line under CTA: "You pay for hashrate rental. Returns vary." (not a guarantee, not
a projection). Below: dark facility band (full-bleed `#091B2E`, radius 40 px top), photo 17489163/37635304
duotone at 30% opacity, 3 factual cells about hosting (only if data exists), then "What you are renting"
explainer 3 steps + link to How it works, then a small "Not sure?" CTA row. Mobile: panel stacks above
specs; price and CTA become a bottom sticky bar 72 px + safe area, glass midnight.

### 5.4 How It Works (`/how-it-works`)
Dark hero `#091B2E` with 8% photo: H1 38→64 px, lead, one gold CTA; then light body with the four phases
as a numbered vertical timeline (`01`–`04`, mono 12 px in 40 px gold-tinted circles, 1 px connector line
`#E6EAF0`, each phase: title 24 px, 15.5 px body, a 1 px bordered checklist `border-radius: 14px` with
16 px check icons `#16A36A`). A light "What you get / what you don't" two-column comparison card (radius
22 px, left neutral, right with `#D94C4C` × marks) — this is a trust device used by finance brands, keep
copy strictly factual. Then a dark band: contract terms summary + link to legal. Final light CTA strip
with gold button. No sticky scroll on this page (it's the long-form version; home has the pinned one).

### 5.5 About (`/about`)
Editorial per P13. Dark statement hero: serif italic line 44→72 px ("Infrastructure, not speculation."
or similar tone line — no fabricated claims), supporting paragraph 18 px `#C3CFDD`. Light band: 21:9
duotone photo (37635304) with a 12 px radius and mono caption `Illustrative · data-centre environment`;
caption is required on every stock photo. Narrative rhythm: lede 22→24 px Manrope 500, body 15.5 px/1.6
max 720 px, pulled stat only if DB/verified. First principles: 4 numbered items (`01`–`04` mono 12 px),
each in a 1 px `#E6EAF0` card radius 20 px, title 20 px. Closing bento (reuse platform surfaces), then
midnight CTA slab. No team-photo wall unless real photos exist; no invented founding year or headcount.

### 5.6 FAQ (`/faq`)
Light. 2-col per P13 with sticky left column (title + category chips + search). Categories: Getting
started, Contracts & payouts, Machines & hosting, Account & security, Risk & disclosure. Accordion
items 16 px radius, 20 px padding, question 15.5 px Manrope 600 `#172334`, answer 15.5 px/1.6 `#465468`
(≥7:1), 240 ms `cubic-bezier(.2,.7,.2,1)`, open state 2 px gold left rule, chevron 18 px. Risk-related
answers end with a link to `/legal/mining-risk-disclosure`. Empty search state: "No answers for …" with
contact link. Bottom: "Still need help?" CTA band light, 1 gold button.

### 5.7 Contact (`/contact`)
Per P13: dark left panel 40% (min-height 560 px, radius 0 on desktop, 40 px top on mobile), serif italic
line, three contact facts each with 36 px icon circle (gold icon, `rgba(217,182,111,.14)` fill) — only real
channels (support email, help centre link, hours if known). Right: white form card 22 px radius, 36 px
padding, fields 48 px radius 12 px with 13 px labels above, select for topic, textarea 140 px, consent
checkbox with link to privacy, gold submit 48 px full width; success state inline with `#16A36A` check,
no fake ticket number. Map: none unless a real office address exists.

### 5.8 Auth — login / register / forgot-password / reset-password / verify-email
Per P13. Desktop 42/58 split, full-viewport, no header/footer. Left: midnight brand panel with photo at
18% opacity + navy gradient, 2 mesh blobs (`rgba(23,75,120,.55)` and `rgba(181,138,74,.22)`, blur 90 px,
`mix-blend: screen`, 18–24 s drift, `will-change: transform`), logo top-left 28 px from edges, serif
italic line 34→40 px ~60% down, three points with gold icons, bottom risk line mono 11 px `#7C8DA3`.
Right: white, form max-width 440 px centred, heading 28 px Manrope 700, sub 15 px `#5E6B7C`; inputs 48 px
radius 12 px, label 13 px, error 13 px `#D94C4C` + 1 px error border; password field with 40 px eye
button; submit gold 48 px full width, disabled state `#C9B48A`; alt link 14 px centred; legal microcopy
11.5 px `#5E6B7C`. Register adds password-strength 4-segment bar (2 px, colors `#D94C4C / #E5A13B / #16A36A`,
no numbers) and terms checkbox. Forgot/reset: single centred card, same input spec, success panel with
mono token hint text (not the token). Verify-email: 6 cells 56×64 px radius 14 px, JetBrains Mono 24 px,
focus ring gold, auto-advance and paste-through, "Resend code" ghost with 30 s disabled countdown, "Change
email" link. Entry animation: whole card fade-up 16 px / 500 ms, children stagger 50 ms. Mobile: brand
strip 160–200 px (logo + serif line, blobs only), then form on white, 20 px gutters, inputs 48 px.

### 5.9 App shell (shared by customer + admin)
Per P10. Desktop ≥1024 px: fixed 248 px midnight sidebar + 64 px topbar + `#F5F7FA` content. Sidebar
groups (customer: Overview [Dashboard, Wallet, Performance], Contracts [Contracts, Machines, Checkout],
Account [Transactions, Notifications, Support, Profile, Settings]; admin: Overview, Operations [Customers,
Deposits, Withdrawals, Contracts, Machines], Trust [Reports, Activity, Audit, Security, Roles], System
[Settings, Notifications, Support, Users] — use the real route tree). Active item champagne text/wash/bar.
Sidebar top: logo lockup 32 px tall + workspace label; collapse toggle 28 px. Topbar: title 18 px,
breadcrumb mono 12 px optional, ⌘K search 240 px wide (desktop) collapsing to icon on tablet, scope chip
(admin), bell with 8 px gold dot when unread, wallet chip (balance 14 px tabular + icon) → links to wallet,
avatar 32 px with 8 px dropdown. Keyboard: ⌘K opens command palette (modal 560 px, radius 20 px, white,
shadow 0 24px 64px rgba(9,27,46,.24), list rows 44 px). Mobile <1024 px: 56 px topbar (logo + title,
search icon, avatar), floating bottom pill 62 px with 5 tabs, content padding 16 px, bottom clearance 96 px.

### 5.10 Customer dashboard overview (`/dashboard`)
Per P11. Greeting row optional ("Good morning" + date) — keep if already present. Layout rows: (1) balance
hero 8 cols + 2×2 KPI 4 cols; (2) chart 8 cols + allocation 4 cols; (3) recent ledger 12 cols (6–8 rows)
with "View all →"; (4) optional active-contracts strip (horizontal cards 280 px, scroll-snap on mobile).
Balance hero: deposit primary gold, withdraw ghost; pending amounts as 13 px `#C3CFDD` suffix. Charts:
48 px height gridlines only, 11 px `#5E6B7C` axis labels, no chart junk, tooltip midnight radius 10 px,
12.5 px white text. Loading: skeleton cards same dimensions, no layout shift. Empty states (no contracts,
no transactions): illustration-free — icon 32 px `#B8C2CF`, one line "No contracts yet", gold link to
machines. Estimate-related figures carry `ESTIMATED` tag (P9) and link to risk disclosure.

### 5.11 Customer wallet (`/dashboard/wallet`)
Top: balance card (same hero style, full width 12 cols on desktop split 2/3, 44→48 px tabular; available
vs pending as two stacked values; wallet address chip mono 13 px + copy button 36 px + QR 120×120 px in
white card radius 16 px with quiet zone ≥ 8 px, on dark card place QR on white tile). Deposits panel: white
card 22 px — network selector, address, amount input 48 px with mono digits, `ESTIMATED` fee/time note
only if data exists, gold "Copy address" or "I've sent it" as appropriate to the actual flow; warning line
for network mismatches. Withdrawals panel: available balance, destination address input mono 14 px, amount
with "Max" chip, fee line, gold submit + confirmation modal (radius 20 px, summary rows, `#E5A13B` caution
icon). Ledger table (Mercury-style): 8 rows default, columns Date (mono 13 px), Type, Amount (right, tabular,
+ green/`−` default), Status pill, Tx/Ref mono truncated with copy; filters as chips. All states real —
no mock balances.

### 5.12 Admin overview (`/admin`) and admin login (`/admin/login` or auth route)
Per P12. Density: content padding 24 px, row gap 20 px, card padding 20 px, KPI number 28–32 px. Row 1:
5 KPI cards (pending deposits count/amount, pending withdrawals, active contracts, open support, machines
listed) each with mono delta or "—" if no comparison data. Row 2: 8 cols operations chart (deposits vs
withdrawals, two series `#174B78` and `#B58A4A`, 2 px lines or grouped bars) + 4 cols queues list (three
rows, 56 px each, counts in mono 20 px, status dot, arrow). Row 3: "Needs attention" table 12 cols:
checkbox 20 px, ID mono 12 px, customer, type, amount tabular right, age, status pill, row action icon;
row height 48 px; bulk bar appears on selection (fixed bottom 24 px, centred, midnight, radius 14 px,
56 px tall, "N selected", gold primary, ghost clear). Row 4: 8 cols recent contracts table + 4 cols
activity feed (64 px items, 12 px `#5E6B7C` timestamps, 32 px icon circles). Scope chip in topbar
`All customers ▾` → sheet 360 px with search. Admin login: auth shell, left panel photo 12% opacity, tag
`STAFF ACCESS · RESTRICTED` JetBrains Mono 11 px `#D9B66F` with 1 px gold border radius 999, no signup/
social, and a note "Authorised staff only" 12 px; after login goes straight to `/admin`.

---

## 6. Typography & motion spec

### 6.1 Font stack (all Google-hosted, verified HTTP 200 on `fonts.googleapis.com/css2`)

| Role | Family | Weights / styles | Where | Load |
|---|---|---|---|---|
| Display + UI | **Manrope** (existing) | 500, 600, 700, 800 | H1–H4, buttons, nav, app chrome, KPI numbers, body-strong | `next/font/google`, `display: swap`, `variable: --font-manrope` |
| Body | **Inter** (existing) | 400, 500 | Paragraphs, form values, table cells, labels | `next/font/google`, `display: swap`, `variable: --font-inter` |
| Editorial accent | **Instrument Serif** | 400 normal + 400 italic | Italic phrase in H1/H2, pull-quotes only | `next/font/google`, italic, `display: swap`, `variable: --font-serif` |
| Technical | **JetBrains Mono** | 500, 600 | Eyebrows, serials, wallet/tx strings, spec tables, ticker, table headers, KPI units | `next/font/google`, `display: swap`, `variable: --font-mono` |

Accepted alternatives if a family fails governance: **Geist Mono** or **IBM Plex Mono** for the technical
role (both verified); **Newsreader** or **Source Serif 4** italic if Instrument Serif is rejected.
Justification for going beyond the brand pair: the locked Manrope + Inter stack has no editorial voice and
no technical voice — the refresh needs exactly one of each, used sparingly (≤1 serif phrase per viewport;
mono only on machine-readable facts). Nothing replaces Manrope/Inter in running UI.

### 6.2 Type scale

| Token | Size | Line-height | Tracking | Weight | Family | Use |
|---|---|---|---|---|---|---|
| `--fs-hero` | `clamp(2.75rem, 1.35rem + 5.6vw, 5.25rem)` (44→84 px) | 1.0 | −0.035em | 700 | Manrope (+ serif italic span at 400, tracking −0.01em) | Home hero H1 only |
| `--fs-h1` | `clamp(2.375rem, 1.5rem + 3.4vw, 4rem)` (38→64 px) | 1.03 | −0.03em | 700 | Manrope | Page H1 |
| `--fs-h2` | `clamp(1.875rem, 1.25rem + 2.2vw, 3.25rem)` (30→52 px) | 1.06 | −0.028em | 700 | Manrope | Section headings |
| `--fs-h3` | `clamp(1.25rem, 1.1rem + 0.6vw, 1.625rem)` (20→26 px) | 1.2 | −0.015em | 600 | Manrope | Card titles, step titles |
| `--fs-h4` | 18 px | 1.3 | −0.01em | 600 | Manrope | Subsections, panel titles |
| `--fs-stat` | `clamp(2.5rem, 1.6rem + 3vw, 3.75rem)` (40→60 px) | 1.0 | −0.03em | 700 tabular | Manrope | Home metrics strip |
| `--fs-kpi` | 32–36 px (admin 28–32 px) | 1.05 | −0.02em | 700 tabular | Manrope | Dashboard KPI values |
| `--fs-balance` | 44–48 px | 1.05 | −0.02em | 700 tabular | Manrope | Balance hero |
| `--fs-price` | 36–40 px | 1.05 | −0.02em | 700 tabular | Manrope | Machine detail price |
| `--fs-lead` | 18 px (mobile 17 px) | 1.55 | −0.005em | 400 | Inter | Lead paragraphs, max 56ch |
| `--fs-body` | 15.5 px (16 px long-form) | 1.6 | 0 | 400 | Inter | Body, max 68ch |
| `--fs-sm` | 14 px | 1.5 | 0 | 400/500 | Inter | UI default, table cells, nav |
| `--fs-xs` | 13 px | 1.45 | 0 | 500 | Inter | Labels, helper text, captions |
| `--fs-eyebrow` | 11–12 px | 1.2 | +0.12em, uppercase | 600 | JetBrains Mono | Eyebrows, section kickers |
| `--fs-mono` | 12 px (headers) / 13–14 px (values) | 1.5 | +0.02em | 500 | JetBrains Mono | Tables, serials, specs, ticker |
| `--fs-pull` | `clamp(2.25rem, 1.4rem + 3.4vw, 3.5rem)` (36→56 px) | 1.08 | −0.01em | 400 italic | Instrument Serif | Pull-quotes |
| `--fs-serif-accent` | inherits heading size | 1.0 | −0.01em | 400 italic | Instrument Serif | H1/H2 accent phrase |

Fluid type uses `clamp()` only — no JS scaling. Body never below 15.5 px on marketing; app table density
may go to 13 px only for secondary metadata. Minimum tap-label size 12 px.

### 6.3 Colour roles & verified contrast (WCAG 2.2)

| Role | Value | On | Ratio | Use |
|---|---|---|---|---|
| Canvas light | `#F5F7FA` | — | — | App + marketing light background |
| Surface light | `#FFFFFF` | — | — | Cards, forms, reading panels |
| Ink | `#172334` | white | ≈15.1:1 | Primary text on light |
| Ink secondary | `#465468` | white / canvas | ≈7.7 / 7.2:1 | Long-form answer text, lead on light |
| Muted (revised) | `#5E6B7C` | white / canvas | ≈5.4 / 5.1:1 | Secondary text on light. **Replaces `#788596` (3.75:1) for small text**; `#788596` may stay on ≥24 px non-essential text or decorative icons only |
| Link on light | `#174B78` (royal) | white | ≈9.1:1 | Inline links, text buttons |
| Gold text on light | `#7D5C28` | white / canvas | ≈6.1 / 5.7:1 | "Estimated" tag text, gold-toned labels |
| Gold graphic | `#B58A4A` | white | 3.13:1 | Hairlines, rules, icons ≥24 px, graphics only — **never small text** |
| Gold graphic on light canvas | `#B58A4A` | `#F5F7FA` | 2.92:1 | Decorative only |
| Gold buttons | bg `#D9B66F`, text `#091B2E` | — | ≈9.0:1 | Primary CTA on dark **and** light (one per section) |
| Gold button hover | `#E8CD96` | text `#091B2E` | ≈11.3:1 | Hover/focus fill |
| Gold button pressed | `#B58A4A` | text `#091B2E` | ≈5.9:1 | Pressed (still ≥4.5) — see note |
| Midnight | `#091B2E` | — | — | Dark chapters, sidebar, footer, CTA slab |
| Deep Navy | `#102A46` | — | — | Dark cards, hero gradient mid-stop |
| Royal Blue | `#174B78` | — | — | Chart series 1, glow tints, link on light |
| Body on dark | `#C3CFDD` | midnight / navy | ≈11.0 / 9.2:1 | Paragraphs, nav items on dark |
| Champagne on dark | `#D9B66F` / `#E8CD96` | midnight / navy | ≥7.5:1 | Active nav text, eyebrow accents, stat unit |
| Mono muted on dark | `#7C8DA3` on `#091B2E` (≈5.1:1); use `#8FA0B6` on `#102A46` (≈5.5:1) | — | — | Small mono captions, timestamps |
| Success | `#16A36A` on `#E9F7F1` | — | ≥4.5:1 for text at 14 px | Status pills, check icons |
| Warning | `#E5A13B` on `#FDF6E7` | — | text use only at ≤13 px 600? keep as icon/border; text in `#8A5A12` | Caution icons, low-stock pills |
| Error | `#D94C4C` on `#FDECEC` | — | use `#B42323` for error *text* on white (≥5.9:1) | Error borders/icons `#D94C4C`; error text `#B42323` |
| Border | `#E6EAF0` | — | — | Card/table rules, dividers |
| Border on dark | `rgba(255,255,255,.10)` / `.14` | — | — | Dark card outlines, glass edge |

Note on gold pressed: if `#B58A4A` fill with `#091B2E` text computes under 4.5:1 at implementation, keep
pressed state as `#C9A55C` (darker than hover, still >7:1). Verify programmatically before merge.
Gold budget: ≤8% of any viewport area; gold limits: one filled gold button per section, one gold hairline
per card cluster, gold text only via champagne/gold-on-light tokens.

### 6.4 Radii, spacing, shadows, borders

- Radii: `--r-sm 10px` (small controls, tags), `--r-md 12px` (buttons, inputs, nav items), `--r-lg 16px`
  (app cards, accordion, chips), `--r-xl 20px` (marketing cards, modals small), `--r-2xl 24px` (bento cells,
  featured card, gallery plate), `--r-3xl 32px` (large panels), `--r-slab 40px` (dark slabs top corners, CTA
  band; 48 px on home), `--r-pill 999px`. Legacy 2 rem/2.5 rem tokens (`4xl`, `5xl`) stay available but
  only for slabs/hero panels.
- Spacing: 4 px base; section gaps per page in §5; card padding 20 px (app) / 28 px (marketing) / 32 px (hero
  cards); form field gap 16 px; label-to-input 6 px.
- Shadows: light cards none (border only) or `--shadow-card: 0 1px 2px rgba(16,42,70,.06), 0 8px 24px rgba(16,42,70,.06)`;
  floating panels `--shadow-pop: 0 12px 32px rgba(9,27,46,.14), 0 2px 6px rgba(9,27,46,.08)`; modal
  `0 24px 64px rgba(9,27,46,.24)`; dark cards rely on 1 px border + 1-step elevation (`#0D2238` on `#091B2E`)
  rather than shadow. No coloured glow shadows except the single conic arc (P6).
- Focus: `:focus-visible` → 2 px `#D9B66F` outer + 2 px `#091B2E` offset ring on light (replaces the current
  royal ring so focus reads as brand and passes 3:1 non-text on both surfaces).
- Hit targets: ≥44 px mobile, ≥40 px desktop (bell 40 px, icon buttons 40 px).

### 6.5 Motion tokens

| Token | Value | Easing | Notes |
|---|---|---|---|
| `--dur-instant` | 100 ms | linear | Press feedback, checkbox tick |
| `--dur-fast` | 160 ms | `cubic-bezier(.2,.7,.2,1)` | Hover colour/border, link underline |
| `--dur-base` | 240 ms | `cubic-bezier(.2,.7,.2,1)` | Accordion, dropdown, tooltip, tab switch |
| `--dur-med` | 320 ms | `cubic-bezier(.2,.7,.2,1)` | Modal/drawer enter, card hover lift, image zoom (360 ms) |
| `--dur-slow` | 420 ms | `cubic-bezier(.16,1,.3,1)` | Sticky step cross-fade, section opacity |
| `--dur-reveal` | 720 ms | `cubic-bezier(.16,1,.3,1)` | Scroll reveal (24 px rise) |
| `--dur-hero` | 700 ms | `cubic-bezier(.16,1,.3,1)` | Hero line-mask, stagger 70 ms |
| `--dur-count` | 850 ms | `cubic-bezier(.16,1,.3,1)` | Count-up, once, landing only |
| `--dur-page` | 500 ms | `cubic-bezier(.16,1,.3,1)` | Auth card fade-up 16 px, children 50 ms stagger |
| `--ease-out` | — | `cubic-bezier(.16,1,.3,1)` | Entrances, reveals |
| `--ease-std` | — | `cubic-bezier(.2,.7,.2,1)` | Most UI state changes |
| `--ease-inout` | — | `cubic-bezier(.65,0,.35,1)` | Layout moves, drawer close |
| `--ease-spring` | — | `cubic-bezier(.32,.72,0,1)` | Press/release scale on primary buttons (`scale(.98)` pressed, 140 ms) |
| Conic arc | 7 s linear infinite | — | P6 only; pause off-screen; opacity .25→.7 over 360 ms |
| Ticker | 42 s linear infinite | — | P14 only; pause on hover/focus/off-screen |
| Mesh blobs | 18–24 s ease-in-out alternate | — | Max 2 blobs, auth brand panel + CTA slab only, blur 90 px, `mix-blend: screen` |
| Live dot | 1.6 s pulse | ease-in-out | Only where a genuinely live state exists (e.g. active contract status); nothing decorative |
| Reveal pin | 4 × 80vh | — | Home How it works only |
| Progress bar | 800 ms ease-out | — | Route transitions (top 2 px gold bar) if added |

Motion rules: (1) every animation must have a `prefers-reduced-motion: reduce` branch (final state, no
transform/loop/blur animation); (2) only `transform`, `opacity`, `filter` animate — never `width/height/top/left`
except the FAQ answer height (use grid-rows or measured height, 240 ms); (3) scroll listeners passive +
`IntersectionObserver` for triggers; pause loops off-screen; (4) no animation delays content visibility
(never hide above-the-fold text behind JS; hero reveal runs from CSS with content present in DOM); (5) max
3 simultaneous attention-grabbing motions in a viewport — in practice: hero reveal on load, one reveal per
section on scroll, card hover; (6) pointer-follow spotlight: max 1 per page (home hero only, 520 px radial
`rgba(217,182,111,.10)` → transparent, lerp 0.5 s / disabled on touch and reduced motion); magnetic buttons
≤5 px; card tilt ≤5° (marketing cards only, reset 320 ms); (7) count-up once per landing visit (sessionStorage
flag), 850 ms, tabular-nums, no count-up on dashboards; (8) no parallax on text, photographic bands only,
±6% translateY, desktop only, disabled on mobile.

---

## 7. Photo direction

**Subject hierarchy**
1. **Rack corridors / aisle perspective** (hero, facility band, CTA slab, auth brand panel) — Pexels 17489163,
   1148820, 4508751.
2. **Hardware close-up with warm metallic highlights** (About 21:9 band, machine-detail facility band) —
   Pexels 37635304 (native palette already navy + bronze: `#1a5391 #62a4d8` blues and `#291d12 #6c491c #9f8561 #e7d2ad`
   warm metals — harmonises with Deep Navy + Luxury Gold after grading).
3. **People at work** (technician/rack in portrait 2:3; About or How it works support, never hero) —
   Pexels 36122687 (Robert Clark).
4. **Abstract gold/navy light — do not use stock light-trails or particle renders.** Generate light as CSS:
   conic gold arc (P6), royal radial glow `radial-gradient(600px 280px at 20% 0%, rgba(23,75,120,.55), transparent 70%)`,
   2 mesh blobs, 5% SVG grain. No bokeh, no server-room "circuit board glowing lines" renders.

**Grade recipe (one filter string everywhere, in CSS, so it can be tuned in one token):**
`filter: saturate(.55) contrast(1.08) brightness(.82)`; optional per-image offset via
`--photo-brightness` custom property. On light backgrounds where photo is a small card, lift to
`saturate(.7) contrast(1.04) brightness(.95)`; hover on cards: `transform: scale(1.04)` over 360 ms with
`overflow: hidden` radius inherited. Duotone alternative for the 21:9 About band and dark facility bands:
`mix-blend-mode: luminosity` on a `#0D2238`→`#091B2E` base plus a `#B58A4A → transparent` soft-light layer at
14% — gives bronze shadows, navy mids, never rainbow. Grain: static inline SVG `feTurbulence` data-URI as
`body::before` or per-section pseudo-element, `opacity: .05`, `mix-blend-mode: overlay`, `pointer-events: none`,
never animated (animated grain hurts performance and reduced-motion).

**Overlays (copy always sits on the left 34–45%):**
- Hero: `linear-gradient(90deg, rgba(9,27,46,.96) 0%, rgba(9,27,46,.86) 34%, rgba(16,42,70,.55) 68%, rgba(23,75,120,.42) 100%)`.
- Card image with title overlay: `linear-gradient(180deg, rgba(9,27,46,0) 38%, rgba(9,27,46,.88) 100%)`.
- CTA slab: `rgba(9,27,46,.84)` flat + radial royal glow; photo at 14–18% effective brightness.
- Auth panel: photo `opacity: .18` plus `linear-gradient(160deg, rgba(9,27,46,.9), rgba(16,42,70,.86))`.

**Aspect ratios & focal cropping:** hero 16:9 source cropped to `cover` at ≥1440×760; card 16:10; machine
gallery 4:3; About band 21:9; auth panel fills column (`object-position: 60% 50%`); 36122687 portrait only
in 4:5 or 2:3 frames. Always serve `?auto=compress&cs=tinysrgb&w=2400` master, `w=1200` for cards, `w=800`
for mobile hero, with `sizes` attributes; hero preload `fetchpriority="high"`, everything else lazy.

**Captions & truth:** every stock photo that could be read as a MineCore facility carries a mono
caption `Illustrative · data-centre environment` (11 px, +0.1em, `#7C8DA3` on dark / `#5E6B7C` on light),
in‑page or in `alt`. `alt` describes the scene generically ("Rows of server racks in a data centre").
Never caption stock as "MineCore's facility", never add a location. Real MineCore facility photos, when
they exist, replace the stock and drop the caption. No faces of staff/customers in marketing without
release. Machine product shots must be real hardware or omitted (no AI-rendered miner models).

**Stock credits table (repeat for the campaign doc):** see §2.6 — IDs 17489163, 17489160, 17489150, 37605913,
37730211, 1148820 (panumas nikhomkhai, `@cookiecutter`); 37635304 (achim pock / `wal_172619`); 4508751
(Brett Sayles); 36122687 (Robert Clark); 37425232, 35960986, 19562593 (per Pexels listing, verify author
before publish). Source: `https://www.pexels.com/photo/<id>/`, licence `https://www.pexels.com/license/`
(Pexels License, free commercial use, attribution not required, resale of unaltered copies prohibited).
Unsplash alternates (free): Kevin Ache `2JJ3wBHu4_0`, Tony Marinescu `fImCPTZ026U`, Winston Chen `iZe21DzHnUg`
— `https://unsplash.com/photos/<id>`, Unsplash License. Do not use Unsplash+ items.

---

## 8. What changes in the design because of this research (applied delta)

1. **Hero:** replace the CSS-liquid dark hero (`bg-liquid-dark`) with a graded data-centre photo +
   navy overlay (§P1), H1 raised from the current 38/52/58 px to 44→84 px with one Instrument Serif italic
   line, lead at 18 px, proof line under CTA, 2–3 glass chips only if backed by real data.
2. **Fonts:** add Instrument Serif (400 italic) and JetBrains Mono (500/600) alongside Manrope/Inter in the
   `next/font` setup; expose `--font-serif`, `--font-mono`, `--font-display`; use serif ≤1 phrase per viewport,
   mono only for technical facts.
3. **Glass:** cut backdrop-filter usage to header, mobile tab pill, hero chips, auth logo lockup; blur 18 px
   (not 40 px); solid cards everywhere else; add `@supports` + `prefers-contrast` fallbacks (§P2).
4. **Gold discipline:** remove ambient gold glows from cards/backgrounds; keep gold for one filled button
   per section (`#D9B66F` fill, `#091B2E` text), hairlines, active nav, conic arc; gold text on light →
   `#7D5C28`; replace gold-on-white small text.
5. **Contrast fixes:** `#788596` secondary text → `#5E6B7C`; error text → `#B42323`; add `#8FA0B6` for
   small mono on `#102A46`; focus ring royal → gold/navy double ring.
6. **Motion diet:** retire `float`, `drift`, `scan`, `glow`, `pulseRing` decorative keyframes; keep `shimmer`
   for skeletons and `ticker` (rebuilt to 42 s linear, catalogue-driven, hidden when empty); add hero
   line-mask, 24 px/720 ms scroll reveals, sticky 4-step How it works, 7 s conic arc on the single featured
   card; all with reduced-motion static branches.
7. **Home rhythm:** dark photographic hero → white metrics strip (DB/capability facts, 4 cells) → light
   machine showcase (featured + standard) → dark sticky how-it-works → **light** estimate-vs-risk section
   with serif pull-quote and `ESTIMATED`/`ILLUSTRATIVE` tags → light bento → midnight CTA slab 40 px radius →
   midnight footer with watermark wordmark. Adds the spec ticker under the hero.
8. **Money & risk surfaces light:** machine-detail spec sheet, FAQ, estimates, wallet forms and checkout
   sit on white/`#F5F7FA`; risk links always present next to any estimate; no ROI calculator or projection
   chart.
9. **App shell:** sidebar 248 px midnight with royal top glow, champagne active state (wash + 3 px bar),
   topbar 64 px white/95, ⌘K search, scope chip for admin, wallet chip, 62 px floating glass bottom pill on
   mobile; content `#F5F7FA` max 1320 px.
10. **Dashboards:** customer = 8-col dark balance hero + 2×2 KPI sparklines (96×28) + 8/4 chart & allocation
    + Mercury-style ledger (44 px rows, hairline rules); admin = 5 KPI row, 8/4 chart & queues, Needs-attention
    table with bulk bar, activity feed; no count-ups in app.
11. **Auth:** 42/58 split with midnight brand panel (photo 18%, ≤2 mesh blobs, logo, serif line, 3 gold-icon
    points, risk line), white form max 440 px, 48 px inputs r12, gold CTA, 16 px/500 ms fade-up; verify email
    = 6 cells 56×64 r14 mono; admin login tagged `STAFF ACCESS · RESTRICTED`, no signup.
12. **Copy guardrails visible in UI:** anything estimated carries `ESTIMATED`, anything demo carries
    `ILLUSTRATIVE`, every stock photo that implies a facility carries `Illustrative · data-centre environment`,
    ticker and metrics hide when data is absent, CTA slab adds the risk line in footer.

---

## 9. Verification checklist for the build

- [ ] `next/font/google` loads Manrope, Inter, Instrument Serif (italic), JetBrains Mono — no FOUT-driven layout shift (size-adjust via `next/font`).
- [ ] Contrast: `#5E6B7C` on `#FFFFFF`/`#F5F7FA` ≥4.5:1; `#7D5C28` ≥4.5:1; `#C3CFDD` on `#091B2E`/`#102A46` ≥4.5:1; `#D9B66F`/`#091B2E` button ≥4.5:1; pressed gold variant verified; focus ring ≥3:1 on both light and dark.
- [ ] Gold area budget measured on home hero + sections screenshot: ≤8% of pixels; one filled gold button per section.
- [ ] Only allowed glass surfaces use `backdrop-filter`; fallback verified with backdrop-filter disabled and `prefers-contrast: more`.
- [ ] `prefers-reduced-motion: reduce`: hero static, reveals visible, conic arc static, ticker static wrap, blobs static, count-up shows final value immediately.
- [ ] No fake data: ticker renders 0 nodes for empty catalogue; metrics strip falls back to capability facts; estimates tagged; no testimonials/logos/stats added.
- [ ] LCP element = hero image or H1; hero image `fetchpriority="high"`, `loading="eager"`; below-fold photos `loading="lazy"` + `sizes`.
- [ ] Mobile 360/390 px: no horizontal overflow; bottom pill clears content (96 px padding); sticky buy bar on machine detail + safe-area inset.
- [ ] Keyboard: ⌘K palette, accordion, segmented controls, OTP cells, modals focus-trapped and restored; visible focus ring everywhere.
- [ ] Every stock photo credited in the campaign doc with photographer + ID + URL + licence; illustrative captions present.

---

## 10. Blockers & access notes

- **Pinterest:** all board/idea/pin URLs return title-only HTML to the fetcher (login wall / JS). Evidence is
  therefore visual-direction level (pin titles, board names, counts) from search snippets, corroborated by
  the directly-fetched platform reports (RageDesigner, Liquid Glass, GoodUI, Design Lounge, Dude Studios).
  No Pinterest page was used for numeric specs.
- **Behance:** project pages return HTTP 403 to the fetcher (e.g. Finup 244022429); notes come from search
  snippets only and are used qualitatively, never for numbers.
- **Dribbble:** shot pages return empty JS shells; metadata from search snippets.
- **Pexels:** photo pages 4508751 and 1148820 returned 403 directly; dimensions/author for those two come
  from secondary listings and the CDN bytes were verified (HTTP 200, `image/jpeg`). Authors for 37425232,
  35960986, 19562593 are not yet confirmed — verify on the Pexels page before publishing credits.
- **Unsplash:** used only as alternates; no hero asset sourced there.
- No blocker affects the direction or the applied decisions above; all numeric tokens are editable CSS
  values. If any real-data surface (metrics strip, ticker, hero chips) lacks data at build time, the design
  instructions are to hide it rather than fill it.



