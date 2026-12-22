# MineCore — Design Research

> Visual trend research completed **before** design · 20 Dec 2026 · Researcher subagent
> Deliverable for the MineCore web app (`docs/BUILD_PLAN.md` Phase 2 UI, `docs/ARCHITECTURE.md` data model).
> Companion file: `docs/DESIGN_RESEARCH.md` (this file) — read alongside `docs/BUILD_PLAN.md` §1.5 "Brand discipline" and `app/globals.css`.

## Reconciliation with the supplied brand system (read first)

While this research was running, `docs/BUILD_PLAN.md` and `app/globals.css` landed with a **supplied brand discipline**. Supplied brand values win. Nothing in this document proposes changing them; every finding is mapped onto the shipped system.

| Role | Shipped value | Source of truth |
|---|---|---|
| Brand blues | Deep Navy `#102A46`, Midnight `#091B2E`, Royal Blue `#174B78`, Abyss `#050F1C`, Steel `#2E6CA3`, Azure `#3F8FD4` | `BUILD_PLAN.md` §1.5 + `globals.css` `@theme` |
| Gold family | Luxury Gold `#B58A4A`, Champagne Gold `#D9B66F`, Bronze `#8B683E`, Sand `#F3EAD9` | same |
| Light surfaces / text | Canvas `#F5F7FA`, `#FFFFFF`, Ink `#172334`, Muted `#788596`, Line `#E6EAF0` | same |
| Semantics | Success `#16A36A`, Warning `#E5A13B`, Error `#D94C4C`, Info `#2F7EC7` | same |
| Type | Manrope (headings, `--font-display`) + Inter (body, `--font-sans`) via `next/font/google` | `BUILD_PLAN.md` §2 |
| Icons / charts | `lucide-react` · Recharts 3 | `BUILD_PLAN.md` §2 |
| Direction | "Premium blue + gold fintech, liquid glass surface language", light app on `#F5F7FA`/`#FFFFFF`, dark brand sections | `globals.css` header comment |

So the delivered design is a **hybrid**: dark navy/gold/glass for brand surfaces (marketing hero and bands, auth brand panel, footer, wallet balance hero card, featured machine card, admin chrome) and calm light surfaces for operational UI (dashboards, tables, forms). The research below was gathered for "premium navy + gold fintech", and each pattern is translated into that hybrid. Where the original research pointed at a different ramp (a fully dark app canvas, dark display serif), the reasoning is kept in §2/§3 and the recommendation is restated in shipped tokens.

**All contrast ratios in this document were computed on 20 Dec 2026 from the shipped hex values** (WCAG 2.x relative luminance).

---

## Design research

### Sources checked

- **53 numbered sources (R01–R53)** across eight groups — full table in §1:
  - premium fintech brand sites & case studies: Quiqx Pay (Creator One), Sanad / Laser Fintech (8080.ai), Robinhood (newsroom + Porto Rocha + Design Compass + UI Skillbook), Revolut cards;
  - award / inspiration galleries: Awwwards (Moto Finance, Razorpay Sprint 26), Behance (Aether), Pinterest luxury dark dashboard ideation;
  - product teardowns: Mercury ×5 (UI Taste, Fudge, shadcn.io, Swipefile ×2), Design Lounge iOS fintech home, WattlePay case-study PDF;
  - platform guidance: Apple HIG Materials, AWS Builder Sentinel liquid glass, uistyle.org, liquidglassdesign.com;
  - dashboard / data-table practice: Ingot UI, dpopstudio, AdminLTE, Finweb fintech patterns, getdashboardtemplates;
  - data-viz & typography: Plotly sparkline guide, Setproduct chart guide, Tidewave, Viola UI ×2, Caylent/Tufte skill notes, MadeGoodDesigns, Designify, Typfaced;
  - motion: Share Ventures, Fintech Motion Library, dashboard-design-skill `motion.md`, artofstyleframe, Monk Creatives;
  - hardware & industry: Bitmain S21 XP Hyd spec, Simple Mining review, CoinDesk, Axios, Blocktrainer, Apexto, Unsplash index.
- **Stock library sweep:** Pexels search + 9 photo pages indexed; 19 candidate CDN URLs status-checked; **17 thumbnails downloaded and inspected visually**; 9 final URLs re-verified at `w=1600`, `w=2400` and full resolution (HTTP 200 `image/jpeg`). See **Stock imagery candidates**.

### Patterns adopted (headline six; full list of 10 in §2)

1. **Navy + gold with strict role separation.** Gold is brand accent + primary CTA + active state, **never** used to colour money amounts or status; gold stays under ~8 % of any viewport. Semantics stay green / amber / red and **always pair colour with a dot, sign or label**.
2. **Two-tier glass, used like Apple's "functional layer".** Tier A floating chrome (header on scroll, menus, mobile bottom nav, floating action chips): `blur(28px) saturate(180%)` dark fill `rgba(9,27,46,.72)` over dark hero surfaces — `rgba(9,27,46,.88)` when floating over light pages, as the bottom nav does (§4.10) — + 1px `rgba(255,255,255,.10)` rim + inset top highlight. Tier B content surfaces: solid white `#FFFFFF` / `#F5F7FA` with `#E6EAF0` line (existing `.glass-solid`), **never** backdrop blur behind tables or forms; glass cards only over the decorative dark/light mesh bands. Never nest glass in glass.
3. **Working-sans typography with tabular figures (shipped fonts).** Manrope 750–800 for headings with tight tracking, Inter 400–600 for all UI and numbers, `tabular-nums` everywhere a figure can change. Amount hierarchy lives *inside* the number: integer dominant, currency `0.55em`, decimals `0.6em` at ~70 % ink. Real minus `−` (U+2212). Hashes / addresses / serials in the system mono stack. (The 2026 serif-pairing trend found in research — Instrument Serif + Geist — is **not** adopted because brand typography is supplied and the build is a working finance app; see §3.)
4. **Asymmetric 12-column hero (7/5)** on `bg-liquid-dark`: eyebrow → Manrope display H1 with one phrase in `.text-gold-gradient` → 18px sub → one gold CTA (dark text on champagne, 9.00:1) + one dark-glass ghost CTA → trust meta; right 5 columns hold a 4:3 photo plate with **two overlapping glass data chips**. Marketing header is transparent at rest and turns dark glass (`rgba(9,27,46,.72)`, `blur(28px)`) after ~24px of scroll in 280 ms.
5. **Ledger-grade admin tables.** Solid white panel, radius 22, `#E6EAF0` border; toolbar = saved-view segmented pill tabs + search + Filters + density; removable filter chips; 48px totals strip; identity-first column; status pill = dot + text (reuse `statusTone`/`TONE_CLASSES`); right-aligned tabular amounts with smaller currency/decimals; row density 40 / **52 default** / 60; hover `#F8FAFC`; selected row = 2px gold left bar + `rgba(181,138,74,.08)`; bulk bar slides 8–12px in 180–220 ms; right drawer 440px, 280–320 ms `cubic-bezier(.2,.8,.2,1)`; designed loading / empty / no-results / error states.
6. **Floating pill mobile bottom nav.** 62px tall, inset 16px, dark glass, radius 999, 5 destinations (Overview, Marketplace, Contracts, Wallet, More — per `BUILD_PLAN.md` §4.5), active tab = gold-tint wash pill + champagne icon/label, 260 ms `--ease-out`; `bottom: calc(16px + env(safe-area-inset-bottom))`; content clearance var; hidden at ≥1024px; **no** `transform`/`filter`/`backdrop-filter` on ancestors of the fixed bar.

Motion principle adopted throughout: **"the first glance never waits"** (no count-up or entrance wait on dashboard data), one breathing loop only (live-status dot), reduced-motion returns the final state.

### Patterns rejected (headline five; full list in §3)

- Neon green / electric-blue "crypto" accent — reads as exchange/trading terminal, clashes with the navy-gold brand and with semantic green.
- Mirror-chrome / glitter gold gradients — Robinhood's own Gold campaign found mirror-metallic gold hurt legibility and moved to softer mid-tone gold (R03).
- Glass-everything dashboards (blurred cards nested in blurred panels, blurred tables) — Apple HIG: "Don't use Liquid Glass in the content layer" (R20); blur 40px is ~40 % slower than 28px (R21).
- Count-up animation on every dashboard load, and animated number rolling on KPI cards at rest — violates "first glance never waits" (R40).
- Pie/donut charts with >4 slices, glow/particles behind data, docked full-width bottom bars, monospace-everything terminal look, serif display in tables/buttons.

### Concrete design changes to apply (delta against the shipped `globals.css` / `BUILD_PLAN.md`)

1. **Add supporting tokens only (no brand hex changes):** `--color-muted-strong #5E6B7C`, `--color-gold-text #7D5C28`, `--color-on-gold #091B2E`, dark-surface text `#FFFFFF / #C3CFDD / #8FA1B8`, chart series (light: `#174B78`, `#B58A4A`, `#2E6CA3`, `#788596`; dark: `#D9B66F`, `#3F8FD4`, `#8FB6DD`), motion easings/durations, radius aliases, `--container-content: 1240px`, `--sidebar-w: 240px`, `--bottom-nav-h: 62px`, `--bottom-nav-clearance`. Full CSS in §4.1.
2. **Fix three measured contrast traps** (details §4.1):
   - `#788596` muted on light is **3.75:1** on white and **3.50:1** on canvas → fails AA for 12–13px text. Use it only ≥18px or for non-essential decoration; small meta/labels on light use `#5E6B7C` (5.43:1 / 5.06:1).
   - `#B58A4A` gold on canvas is **2.92:1** (fails even the 3:1 UI-graphics floor) and **3.13:1** on white → no gold text or thin icons on light surfaces below 24px; use `#7D5C28` (6.12:1 white / 5.70:1 canvas) or put gold on dark (`#B58A4A` on Midnight 5.55:1, on Abyss 6.14:1).
   - `#D9B66F` champagne on white is **1.93:1** → champagne is a dark-surface / gold-fill colour only. White on gold is 3.13:1 → gold buttons carry `#091B2E` text (9.00:1 on champagne, 5.55:1 on gold).
3. **Constrain the glass classes:** `.glass` / `.glass-quiet` only for cards over `.bg-liquid-light` mesh bands and for floating light chrome; `.glass-solid` for all content cards and any panel that contains a table or form; `.glass-dark` for cards over `.bg-liquid-dark`; `.glass-dark-strong` for dark floating chrome (marketing header on scroll, auth panel, admin sidebar if glass); `.glass-gold` **max one per viewport** (featured machine / featured plan). Never place any `.glass*` with `backdrop-filter` inside another; never put `backdrop-filter` on a table wrapper or on an ancestor of the fixed bottom nav.
4. **Trim the infinite keyframes in `app/globals.css`:** keep `fadeUp`, `fadeIn`, `shimmer` (skeletons only), `pulseRing` (live dot only), `drift` (dark hero backdrop only, `motion-safe`). Gate `float`, `glow`, `scan`, `ticker` behind `motion-safe` or delete them — the research allows **one** ambient loop per screen.
5. **Add the formatting helpers** (`Money` component / `fmtMoney`): `tabular-nums`, currency at 0.55em, decimals 0.6em at 70 % ink, U+2212 minus, consistent decimals per asset, compact notation only on overview KPIs with exact value in tooltip.
6. **Tables:** adopt §4.9 (saved views, totals strip, density, selected-row treatment, drawer, 4 states).
7. **Bottom nav:** adopt §4.10 — 62px dark glass pill, 5 tabs, clearance token, `aria-current="page"`.
8. **Charts (Recharts 3):** adopt §4.7 — no gridlines except one horizontal hairline, line 2px, area fill 10–22 % to transparent, sparkline 80–120 × 20–28 with end dot, period segmented tabs, tooltip solid `#FFFFFF` on light / `#102A46` on dark (never glass), zero-baseline on bars, ≤4 slices for any donut, allocation as stacked bar when >3 categories.
9. **Add a mono stack** (`--font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace`) for txids, wallet addresses, machine serials and table header eyebrows — no extra webfont download.
10. **Hero & machine card** follow §4.5 / §4.6 wireframes; **imagery** follows §5 and **Stock imagery candidates**.

---

## 1. Sources checked

Access legend — **F** = full page fetched and read · **S** = search-index snippet only (page blocked/JS) · **V** = asset/CDN verified by HTTP request.

| # | Source | URL | What was observed | Access |
|---|---|---|---|---|
| R01 | Creator One — Quiqx Pay case study | https://www.creatorone.co/work/quiqx-pay | Brand palette **Quiqx Navy `#12334D`, Forward Gold `#C89B39`, Cloud `#D6D2CC`**, White; philosophy "Recognition through restraint"; tactile card imagery; gold used sparingly as signal | F |
| R02 | 8080.ai — Sanad / Laser Fintech dashboard | https://8080.ai/projects/laser-fintech/design/dashboard | **Midnight Navy `#0B1221` + Sand Gold `#C5A059`**; glassmorphic cards radius 24px; gold filled "Next" button; large glass cards with gold icons | F |
| R03 | Robinhood Newsroom — making of the Gold campaign | https://robinhood.com/newsroom/the-making-of-robinhoods-gold-campaign | Mirror-shiny metallic gold hurt legibility; settled on softer mid-tone gold with subtle purple/pink highlights | F |
| R04 | Porto Rocha — Robinhood rebrand | https://www.portorocha.com/robinhood | Black / white / neutrals with pops of Robin Neon; technical illustration; close-up still-life photography | F |
| R05 | Design Compass — Robinhood rebranding | https://www.designcompass.org/en/2024/10/18/robinhood-rebranding/ | Gold tier uses a serif display (Martina Plantijn); serif reserved for brand moments | F |
| R06 | UI Skillbook — Robinhood DESIGN.md | https://www.uiskillbook.com/design-md/robinhood | Gold badge gradient `#C9A227→#E8C84A`, text `#0E0E0E`, radius 8px, padding 3px 8px, 12px/700; negative chip `rgba(255,80,0,.12)` / `#FF5000`, r8, 3px 8px, 13px/600 mono; dark `#0E0E0E`/`#1B1B1B`; segmented tabs r9999 padding 6px 14px 13px/600 | S |
| R07 | Awwwards — Moto Finance (SOTD 24 Sep 2026) | https://www.awwwards.com/sites/moto-finance | Two-colour palette `#0B0C07` + `#E1E5E5`; "premium financial card for modern wealth" | S |
| R08 | Awwwards — Razorpay Sprint 26 | https://www.awwwards.com/sites/razorpay-sprint-26 | Two colours `#0039FF` + `#151515`; 100+ animated interactions | S |
| R09 | Behance — Aether | https://www.behance.net/gallery/243119481 | Described as "dark luxury aesthetic — deep visuals, glassmorphism, neo-brutalist typography" | S |
| R10 | Pinterest — Luxury dark dashboard UI ideas | https://www.pinterest.com/ideas/luxury-dark-dashboard-ui/941202378017 | "Luxury black and gold finance dashboard…" ideation cluster | S |
| R11 | Pinterest — pin 19844054605989037 | https://in.pinterest.com/pin/19844054605989037/ | "sleek black background with glowing gold accents" | S |
| R12 | Revolut — Cards | https://www.revolut.com/cards/ | Metal tiers Black / Gold / Bronze / Silver; Premium Midnight Blue; Ultra platinum — dark metal as premium cue | F |
| R13 | UI Taste — Mercury dashboard | https://uitaste.dev/library/mercury-dashboard | Arcadia Text/Display; h1 28px / 1.29 / weight 380; content width 1220px; pill buttons r9999, 32px tall; accent `#5266EB` | F |
| R14 | Fudge — Mercury design breakdown | https://www.withfudge.com/share/mercury.com-design | Surfaces `#171721`, elevated `#1C1C23`; ink `#EDEDF3`, muted `#C3C3CC`, secondary `#70707D`, accent `#5266EB`, border `#28253B`; weights 360–480; card radius 0.75rem; pill buttons 40px radius; card padding 1.5rem; **depth by surface elevation, not shadows** | F |
| R15 | shadcn.io — Mercury design | https://shadcn.io/design/mercury | "Indigo-black `#171721`, never pure `#000000`"; 14 type tokens 12–65px; Inter Variable 420 fallback | F |
| R16 | Swipefile — Mercury transactions | https://swipefile.design/ref/mercury-transactions/ | Filter row (Saved views, Filters, Date, Keyword, Amount), totals strip, ~a dozen rows, green money-in / white money-out / red Failed pill, right-aligned tabular numbers with **smaller cents**, inline category dropdown | F |
| R17 | Swipefile — Mercury dashboard | https://swipefile.design/ref/mercury-demo/ | Greeting + action pills, two-column cards, very large balance with smaller cents | F |
| R18 | Design Lounge — iOS fintech home | https://designlounge.live/p/ios-fintech-home | Balance integer 40px/600 −0.03em tabular, currency 22px/500, decimals 24px/500; card r22; quick actions 56px circles (press scale .9, 160ms); rows 64px; top bar glass `blur(20px) saturate(160%)`, 72 % fill, 1px hairline; blur-to-hide 12px/6px, 320ms `cubic-bezier(.2,.7,.2,1)`; pending row avatar 55 % opacity + ink-3 500; U+2212; tokens r-row/r-avatar 14, `--t-micro 160ms`, `--t-layout 320ms`, `--spring cubic-bezier(.32,.72,0,1)`, `--ease cubic-bezier(.2,.7,.2,1)`; Onest typeface | F |
| R19 | Irene Porro — WattlePay case study (PDF) | https://ireneporro.com/assets/wallet/wattlepay-case-study.pdf | Base `#040810`; glass tiers blur 40 / 24 / 60px (nav pill), fills ~4 % alpha; radius scale 10 / 16 / 22 / 24 / 50; balance weight 800, tracking −3px, tabular-nums; labels 700 uppercase tracked; IBAN in monospace; teal `#5EEAD4` as chart accent only | F |
| R20 | Apple HIG — Materials | https://developer.apple.com/design/human-interface-guidelines/materials | Liquid Glass is a **functional layer for controls and navigation floating above content**; "Don't use Liquid Glass in the content layer"; use sparingly; regular vs clear variants; ~35 % dimming behind clear glass over bright content | F |
| R21 | AWS Builder — Sentinel liquid glass | https://builder.aws.com/content/3JaXfmBTrdpdUBM2DOQFfpzJriU/ | `.glass` = `linear-gradient(135deg, strong, base)`, `backdrop-filter: blur(28px) saturate(180%)`, 1px border, outer shadow `0 24px 60px -24px rgba(0,0,0,.75), 0 2px 10px rgba(0,0,0,.3)`, inset `0 1px 0` hi (.26) and `0 -1px 0` (.03); dark tokens bg `#050508`, glass .05, strong .095, brd .13; light bg `#eceef5`, glass .52/.78; cursor glow 520px radial `rgba(255,255,255,.13)→transparent 46%`, opacity .5s, passive listener; blur 28px (40px is ~40 % slower); never nest glass more than one level; count-up 1100ms; reveal 22px/900ms; drawer 750ms `cubic-bezier(.22,1,.36,1)`; seg thumb 600ms; stagger 60ms; reduced-motion block | F |
| R22 | uistyle.org — Glassmorphism vs Liquid Glass | https://uistyle.org/compare/glassmorphism-vs-liquid-glass | Glassmorphism: blur 12–24px, white fill 10–25 %, 1px border all round, 20px panels / 14px controls — "good for fintech dashboards… cards that hold text"; Liquid Glass: fill 8 % white, saturate 160–200 %, specular rim on top, capsules 28px+; CSS core `blur(18px) saturate(160%) + 1px border` | F |
| R23 | liquidglassdesign.com — Liquid Glass vs Glassmorphism | https://liquidglassdesign.com/blog/liquid-glass-vs-glassmorphism | Uniform 1px stroke is the glassmorphism signature; asymmetric specular highlight is Liquid Glass; whole cards/dashboards made of glass is "glassmorphism thinking"; glass reserved for floating controls follows the Apple model | F |
| R24 | Appetite UI — Navigation | https://appetiteui.com/docs/navigation | Floating pill 340×62, padding 2, inner 336×58, active pill 168, icon 24, label 12/16 semibold, 1px outside stroke + dropShadow/lg, 2–5 destinations, active wash pill radius full | F |
| R25 | better-design.com — floating bottom bar | https://www.better-design.com/blog/floating-bottom-bar | Tested 19 Dec 2026: fixed, `bottom: 1rem + env(safe-area-inset-bottom)`, page bottom padding equal; items 88×48px; without padding the bar covered the last card by 48px; `transform`/`filter`/`backdrop-filter` on a parent breaks fixed positioning; hide on wide screens | F |
| R26 | Simon Dziak — iOS tab bar measured | https://simondziak.com/writing/ios-tab-bar-measured | iOS 26 glass pill draws 83pt above the bottom vs 68pt view → box 84pt (68 + 16) | F |
| R27 | Wingo UI — React bottom navigation bar | https://www.wingo-ui.com/blog/react-bottom-navigation-bar | 3–5 destinations, `viewport-fit=cover`, `env(safe-area-inset-bottom)`, `--bottom-bar-offset` variable, targets ≥44px, `md:hidden`, `aria-current="page"` | F |
| R28 | Ingot UI — React data table design | https://www.ingotui.com/blog/react-data-table-design | Identity-first column with secondary line, status chip with text, numbers right-aligned tabular, relative dates, density 36–40px work / 48px light, row actions in a menu, removable filter chips | F |
| R29 | dpopstudio — data table UX | https://dpopstudio.co/blog/data-table-ux-design | Compact 32px/13px, default 44px, comfortable 56px; cell padding 12/7, 16/12, 16/18; saved views; result count | F |
| R30 | AdminLTE — admin dashboard design | https://adminlte.io/blog/admin-dashboard-design/ | Stripe-style table-first layouts; colour only for state; brand colour in chrome, never data; units lighter than values; density as a user setting; designed empty/loading/error states | F |
| R31 | getdashboardtemplates — KPI card design | https://www.getdashboardtemplates.com/learn/kpi-card-design | Label smallest in sentence case, value largest, comparison vs a named baseline, sparkline 7–30 pts with no axis, one accent for the delta, one number per card | F |
| R32 | Tidewave — typography for data tables and dashboards | https://www.tidewave.net/blog/typography-for-data-tables-and-dashboards | `tabular-nums`; KPI label 13px/500 muted; value `clamp(1.75rem → 2.5rem)`, w650, lh 1.05, −0.02em; compact notation on the KPI with exact value in tooltip; colour always paired with sign/arrow | F |
| R33 | Viola UI — finance UI checklist | https://violaui.com/blog/finance-ui-checklist | Brand colour off amounts; real U+2212; currency labelled once; consistent decimals; green button next to money = bad; red reserved for irreversible actions | F |
| R34 | Viola UI — fintech dashboard charts | https://violaui.com/blog/fintech-dashboard-charts-figma | Hierarchy: balance + trend → allocation/gains → holdings table → candlesticks kept separate; 8 chart rules; period tabs | F |
| R35 | Setproduct — chart UI design guide | https://www.setproduct.com/blog/chart-ui-design-guide | Sparkline 80–120px wide with no axes and an end dot; shared y-scale; area = light fill + solid stroke; no gridlines behind fills | F |
| R36 | Plotly — sparkline guide | https://plotly.com/blog/sparkline-guide/ | Aspect 4–20× wider than tall, ~45° average slope, mark high/low, do not smooth away the real shape | F |
| R37 | Caylent — `tufte-data-viz` skill notes (GitHub) | GitHub — caylent `tufte-data-viz` SKILL.md (exact repo path not captured) | Zero gridlines default; horizontal gridlines only, opacity 0.08–0.12; line 1.5–2px; sparkline ~80×20 | S |
| R38 | Finweb — fintech dashboard design patterns | https://finweb.agency/blog/fintech-dashboard-design-patterns | Three-tier hierarchy: 3–5 KPIs → 1–2 trend charts → one working table | F |
| R39 | Monk Creatives — microinteractions playbook for fintech startups | https://www.monkcreatives.com/a-practical-microinteractions-playbook-for-fintech-startups | Button feedback 150–250ms; number animation only when user-triggered/significant; skeleton screens; explicit transaction-ID confirmation | F |
| R40 | dashboard-design-skill — `motion.md` | https://github.com/abdiraimov-otabek/dashboard-design-skill/blob/main/skills/dashboard-design/references/motion.md | "The first glance never waits"; hover 120–150ms; tooltip 100ms fade; number roll 300–500ms; chart morph 300–450ms; drawer 240–320ms `cubic-bezier(.2,.8,.2,1)`; bulk bar 180–220ms slide 8–12px; new-row tint 1.2–1.5s; no spring overshoot on data; breathing Live dot = the only loop | F |
| R41 | artofstyleframe — animated stats cards | https://artofstyleframe.com/blog/animated-stats-cards-ui-dashboard/ | Animate once on first load (<1s), stagger 50ms, rise 300ms/8px, count 600ms `cubic-bezier(.2,.7,.2,1)`, reduced-motion gate | F |
| R42 | Share Ventures (Share Labs) — motion docs | https://design.sharelabs.ai/latest/docs/motion.html | Ease-out `cubic-bezier(0.16,1,0.3,1)`; durations 100/200/300/600/1000ms; stagger 80ms; reveal 24px; buttons no scale/lift; nav links dim to 60 %; count-up 600ms once | F |
| R43 | Fintech Motion Library | https://fintech-motion-library.top/ | Duration tokens 100/160/180/220/240/280/320/400ms; principles: stable, restrained, clear, continuous, efficient | F |
| R44 | MadeGoodDesigns — modern font pairings 2026 | https://madegooddesigns.com/modern-font-pairings-2026 | Instrument Serif + Geist named a "fresh, design-forward duo" | F |
| R45 | Designify — font pairing | https://designify.design/blog/font-pairing | Instrument Serif + Geist: "Elegant, premium / Excellent dashboard table"; serif for headlines only | F |
| R46 | Typfaced — fonts for fintech | https://typfaced.com/learn/fonts-for-fintech | Sans for UI/data, serif only for editorial moments, mono/tabular for tables (snippet also quoted "working sans + thinking serif", Inscribime, URL not captured) | F |
| R47 | Bitmain — Antminer S21 XP Hyd specification | https://support.bitmain.com/hc/en-us/articles/34523540504857-S21-XP-Hyd-Specification | 473 TH/s, 5676 W, 12 J/TH, 380–415 V three-phase, inlet 20–50 °C, flow 8–10 L/min, ≤3.5 bar, 339×173×207 mm, 13.8 kg, DN10 connectors | F |
| R48 | Simple Mining — S21 XP Hydro review | https://simplemining.io/insights/post/antminer-s21-xp-hydro-review | "industrial aluminum chassis and the transparent, ribbed coolant tubes connected to the rear intake and outlet manifolds"; ~50 dB vs 76 dB air; ~19,370 BTU/h | F |
| R49 | CoinDesk — what a crypto mining farm looks like | https://www.coindesk.com/layer2/2022/03/21/what-does-a-crypto-mining-farm-look-like-striking-photos-from-siberia-to-spain/ | Immersion farms: ASICs submerged in liquid in drawers of mineral oil, hot oil rises, cooled via pipes (photos Eliza Gkritsi — editorial, not for reuse) | F |
| R50 | Axios — looking at Bitcoin mining under the surface | https://www.axios.com/2022/11/07/looking-at-bitcoin-mining-under-the-surface | S19j Pro submerged in immersion coolant; "It is not loud" (photo Brady Dale — editorial, not for reuse) | F |
| R51 | Blocktrainer — Bitmain stellt die Antminer S21 XP Serie vor | https://blocktrainer.de/blog/bitmain-stellt-die-antminer-s21-xp-serie-vor | Three cooling variants: S21 XP air, XP Hydro, XP IMM | F |
| R52 | Apexto — Antminer S21 XP Hydro product page | https://apextomining.com/product/bitmain-antminer-s21-xp-hydro-btc-mining | White-background studio product shot (vendor asset; rights not licensed for reuse) | F |
| R53 | Unsplash index — mining / data-centre photos | https://unsplash.com (indexed photo pages; page fetch returns 401 from this network) | Winston Chen `iZe21DzHnUg` "Close-up of server cooling fans in a vibrant data center" (free HD); `AA5sf7WTv10` bitcoin-on-motherboard (cliché — avoid); Unsplash+ `--yyZwIVuwOA` neon mining-farm interior (paid, off-brand) | S |

Search-index snippet seen in passing (no standalone ID): Inscribime — "working sans + thinking serif" (supports R46).

---

## 2. Patterns adopted (full list, 10)

### P1 — Navy + gold as a hierarchy, not a theme
- Precedent: Quiqx Pay "recognition through restraint" (R01), Sanad (R02), Robinhood's move from mirror gold to a softer mid-tone (R03), UI Skillbook tokens (R06).
- Rules: navy/midnight own large areas and dark chrome; gold is reserved for (a) the single primary CTA per view, (b) active/selected state, (c) a thin rim or icon accent on dark surfaces, (d) `.text-gold-gradient` on one headline phrase. Gold never colours money amounts, chart axes labels, body text on light, or whole cards (except one featured card). Target: gold ≤ 8 % of any viewport, ≤ 1 filled gold button per screen section.
- Semantics stay semantic: green/amber/red/blue are never swapped for gold.

### P2 — Two-tier glass (floating chrome vs content surface)
- Precedent: Apple HIG Materials (R20), AWS Sentinel tokens (R21), uistyle (R22), liquidglassdesign (R23), Design Lounge top bar numbers (R18), WattlePay tiers (R19).
- Tier A — floating chrome (header on scroll, dropdowns/popovers, mobile bottom nav, floating data chips over photos): dark glass fill `rgba(9,27,46,.72)`, `backdrop-filter: blur(28px) saturate(180%)`, 1px `rgba(255,255,255,.10)`, inset top rim `inset 0 1px 0 rgba(255,255,255,.14)`, outer shadow `0 24px 60px -24px rgba(5,15,28,.65)`; radius 16–22 for menus, 999 for the nav pill.
- Tier B — content surfaces (cards, forms, tables): solid `#FFFFFF` on `#F5F7FA` with `1px #E6EAF0` (existing `.glass-solid`), radius 16–22; or `.glass`/`.glass-dark` glass cards **only** when sitting on a decorative mesh band (`.bg-liquid-light` / `.bg-liquid-dark`), never inside a data-dense page.
- Hard rules: never nest glass inside glass; never put `backdrop-filter` on a table container or an ancestor of the fixed bottom nav; blur ≤ 28px (40px is ~40 % slower — R21); mobile media query in `globals.css` already trims blur — keep it; keep the `@supports not` fallback.

### P3 — Amount typography: hierarchy inside the number
- Precedent: Swipefile Mercury (R16/R17), Design Lounge (R18), WattlePay (R19), Tidewave (R32), Viola UI (R33).
- Integer dominant; currency symbol `0.55em` at 600; decimals `0.6em` at 600 and 70 % ink; thousands separators; `tabular-nums`; consistent decimal places per asset (USD `2`, BTC `8` or `6` for display); U+2212 for negatives; sign + colour + arrow together; currency named once in the column header or KPI label; compact notation (`$12.4k`) only on overview cards with exact value in tooltip/popover.
- Sizes: balance hero 40px/800/−0.03em (Manrope, dark card) · KPI value 32–36px/750/−0.02em · table amount 14px/550 · price on machine card 26–28px/750.

### P4 — Asymmetric hero with a framed photo plate and overlapping data chips
- Precedent: 8080.ai Sanad glass cards with floating accents (R02), Awwwards Moto/Razorpay restraint (R07/R08), AWS cursor glow + reveal numbers (R21).
- Layout: 12-col grid, 7 cols copy / 5 cols visual (stacked on <1024px, visual below copy). Plate 4:3, radius 22, ring 1px `rgba(255,255,255,.12)`, inner shadow. Two chips overlap the plate edges (one top-right offset `-20px / 24px`, one bottom-left `20px / -24px`), each = dark glass, radius 16, padding 12px 16px, one label 12px `#C3CFDD` + one value 20–22px Manrope 750 tabular white + optional delta chip.
- Eyebrow in gold caps tracking `.14em`; H1 Manrope 800 `clamp(2.5rem → 4.5rem)`; one phrase `.text-gold-gradient`; sub 18px `#C3CFDD` max 52ch; primary CTA gold gradient with `#091B2E` text, height 52px, radius 999; ghost CTA `.glass-dark` pill.
- Header: transparent over hero; at scrollY > 24 switches to dark glass in 280ms with 1px bottom hairline `rgba(255,255,255,.08)`.
- Ambient: one `.bg-liquid-dark` mesh backdrop + optional cursor-follow radial highlight (520px, gold `rgba(217,182,111,.10)` or white `.10`, opacity 500ms, `pointer: fine` only, `passive` listener, disabled under reduced motion and on touch). Not used behind text blocks, not used on dashboards.

### P5 — Machine card: photo first, specs scannable, one price, one action
- Precedent: Apexto/Simple Mining hardware framing (R48/R52), Robinhood badge/chip metrics (R06), getdashboardtemplates one-number rule (R31).
- Structure top→bottom: media strip 16:10 inside card (radius 14) with cooling/category pill top-left → identity (name 18px Manrope 700 + model code mono 12px muted) → 2×2 spec grid (label 12px muted sentence case, value 15px/600 tabular + unit lighter) → price block (label 13px "Price per TH/s", value 26–28px Manrope 750 with smaller currency/decimals) with availability pill right → footer meta (facility / uptime / term) 13px + CTA pill 48px full-width.
- Only one gold-filled CTA in a grid: the featured card (`.glass-gold`, gold rim `.glass-gold-edge`, optional gold-tone badge only if a real flag exists — never invented). Standard cards use outline/royal CTA.
- Hover: `translateY(-2px)` + border darkens to `rgba(16,42,70,.18)`, 220ms; image scale ≤ 1.02 over 400ms; focus-visible 2px champagne/navy ring.

### P6 — KPI card, three-tier dashboard, chart rules
- Precedent: Tidewave (R32), getdashboardtemplates (R31), Finweb 3-tier hierarchy (R38), Viola UI chart hierarchy (R34), Setproduct/Plotly sparklines (R35/R36), Tufte notes (R37).
- KPI card: label 13px/500 `#5E6B7C` sentence case → value 32–36px Manrope 750 tabular ink `#172334` → delta chip (`TONE_CLASSES` success/error) with ▲/▼ or +/− and a **named baseline** ("vs prior 7 days") → sparkline 96×28 bottom or right, no axis, end dot 3.5px radius. One number per card. Max 5 KPI cards per row.
- Dashboard order: ① 3–5 KPIs → ② one primary trend chart (2/3 width) + one allocation visual (1/3) → ③ the working table (contracts / transactions / accruals).
- Charts: line 2px; area fill gradient from 22 % → 0 % of the series colour; no gridlines except a single horizontal baseline hairline `rgba(16,42,70,.10)` (light) / `rgba(255,255,255,.10)` (dark); crosshair hairline + solid tooltip (white on light, `#102A46` on dark, radius 12, shadow-soft, tabular values); period segmented tabs (24h / 7d / 30d / All) in a pill track height 32px; chart morph 320ms; bars always zero-baselined, radius 4px top corners; donut ≤ 4 slices, use a horizontal stacked bar when > 3 categories; projected/estimated series dashed 4 4 and labelled "Estimated" — honesty rule from `BUILD_PLAN.md` §1 non-negotiable 4.

### P7 — Status vocabulary: dot + label + tinted ring
- Precedent: UI Skillbook chips (R06), Mercury "Failed" pill (R16), Ingot UI status chip with text (R28), AdminLTE colour for state only (R30).
- Use `statusTone()` + `TONE_CLASSES` / `TONE_DOT` from `lib/constants.ts` as the single source. Pill: height 24px, radius 999, padding 0 8px, gap 6px, dot 6px, text 12px/600; table-dense variant radius 8. Never colour-only: dot + text always. Tone `gold` is reserved for referral/invite/elite tags; `violet` for system-generated labels. Icons inside chips: warning (triangle) for `verification_required`, none elsewhere.

### P8 — Ledger-grade admin table (full spec §4.9)
- Precedent: Swipefile Mercury transactions (R16), Ingot UI (R28), dpopstudio densities (R29), AdminLTE (R30), dashboards motion rules (R40).
- Saved views segmented tabs, filter chips, totals strip, identity-first column, right tabular amounts, relative dates with absolute on hover, row actions in `⋯` menu, pagination with result count, bulk-action bar, right drawer for detail, all four states designed.

### P9 — Floating pill bottom nav (full spec §4.10)
- Precedent: Appetite UI nav metrics (R24), better-design tested padding fix (R25), Simon Dziak iOS 26 measurements (R26), Wingo UI safe-area pattern (R27).
- 62px dark glass pill, inset 16px, 5 tabs, active gold wash pill, 260ms indicator, clearance token for content, hidden ≥1024px.

### P10 — Restrained motion with a single loop
- Precedent: dashboard-design-skill motion.md (R40), Share Ventures (R42), Fintech Motion Library (R43), artofstyleframe (R41), Monk Creatives (R39), AWS reveal timings (R21).
- Tokens + rules in §4.11: "the first glance never waits"; market/landing counters may count up once (600–800ms) when scrolled into view; dashboard numbers render final immediately; hover 120–160ms; drawer 280–320ms; chart morph 320ms; stagger 60ms; no spring overshoot on data; only loop = live dot (`pulseRing`), optionally `drift` on the dark hero backdrop; `prefers-reduced-motion` returns final state (already global in `globals.css`).

---

## 3. Patterns rejected

| Rejected pattern | Seen in | Why rejected for MineCore |
|---|---|---|
| Neon green / electric-blue "crypto" accent | Generic exchange/trading UI; Razorpay-style electric blue (R08) reads consumer-payments, not mining infrastructure | Fights the supplied navy-gold brand; green is already the semantic "positive" colour — using it as decoration destroys meaning |
| Mirror-chrome / glitter gold gradients and gold particles behind content | Pinterest luxury-black-gold cluster (R10/R11) | Robinhood's own campaign found mirror gold hurt legibility and moved to a softer mid-tone (R03); glitter behind numbers breaks contrast and looks like a token ad |
| Glass-everything dashboards (nested blur, blurred tables) | Behance Aether-style "glassmorphism" showcase (R09), generic Dribbble dashboards | Apple HIG explicitly excludes the content layer (R20); nested blur multiplies GPU cost (R21: 40px ≈ 40 % slower than 28px); blur behind dense rows reduces legibility |
| Count-up / rolling numbers on every dashboard load | Many "animated stats" demos (R41) | "The first glance never waits" (R40); a finance user must be able to read the balance at t=0; animation is reserved for user-triggered or one-time landing moments |
| Donut charts with 5–8 slices, pies for allocation | Generic crypto dashboards | Unreadable at mobile widths; use stacked bar for >3 categories (R34/R35) |
| Glow / particles / animated scan lines behind data | `.animate-glow`, `.animate-scan` in starter CSS, Pinterest pins | Compete with text contrast, cost frames, and read "gaming rig" rather than regulated infrastructure |
| Full-width docked bottom tab bar | Older iOS/Android patterns | Floats over content, ignores safe area, feels legacy; research favours floating pill (R24–R27) |
| Monospace-everything "terminal" look | Trader terminals | Hostile to non-technical customers renting hashpower; mono restricted to hashes, addresses, serials and micro-labels (R46) |
| Dark display serif (Instrument Serif) in this build | 2026 pairing trend (R44/R45) | Supplied typography is Manrope + Inter (`BUILD_PLAN.md` §2); serif would add a third voice and break the "working finance app" register. Kept as a documented option only if the brand ever adds an editorial landing campaign |
| Fully dark app canvas (original research direction) | Dark fintech references (R01, R02, R14–R18) | `BUILD_PLAN.md` §1.5 defines light surfaces `#F5F7FA`/`#FFFFFF` and puts dark mode out of scope; the dark language is applied to brand surfaces and hero/financial cards only |
| Dense DeFi trader-terminal (candlesticks, order books, tickers) | Exchange UIs | MineCore sells fixed-term hashpower contracts, not spot trading; candlestick patterns would imply trading features that do not exist |
| Glass/3D glossy GPU renders with RGB fans | Stock "mining rig" renders | Misrepresents ASIC hardware (see §5); looks like a gaming PC, not a hosted mining fleet |

---

## 4. Applied to MineCore

Concrete tokens, components and page specs, written against the **shipped** brand system (`app/globals.css` `@theme` block + `docs/BUILD_PLAN.md` §1.5 / §2 / §4.5). Nothing here renames or replaces a shipped brand hex. Where code is given it is additive.

### 4.1 Tokens

#### 4.1.1 Supporting tokens (additive)

Add the colour tokens inside the existing `@theme { … }` block in `app/globals.css` so Tailwind generates utilities (`text-muted-strong`, `bg-on-gold`, `text-dark-2`, …). Non-colour tokens go in `:root`.

```css
/* ---- add to the existing @theme block ---- */
@theme {
  /* light-surface text + accent helpers */
  --color-muted-strong: #5e6b7c;   /* 5.43:1 on #fff · 5.06:1 on canvas — 12–13px meta/labels */
  --color-success-text: #0f7a50;   /* 5.36:1 on #fff (already used in TONE_CLASSES) */
  --color-warning-text: #94620d;   /* 5.23:1 */
  --color-error-text:   #b13232;   /* 6.23:1 */
  --color-info-text:    #1d5f9e;   /* 6.60:1 */
  --color-gold-text:    #7d5c28;   /* 6.12:1 on #fff · 5.70:1 on canvas */
  --color-violet-text:  #5443b0;   /* 7.48:1 */
  --color-on-gold:      #091b2e;   /* 9.00:1 on champagne · 5.55:1 on gold — button text */

  /* dark-surface text */
  --color-dark-1: #ffffff;         /* 17.39:1 on midnight */
  --color-dark-2: #c3cfdd;         /* 11.00:1 on midnight · 9.22:1 on navy — hero body */
  --color-dark-3: #8fa1b8;         /* 6.59:1 on midnight · 5.52:1 on navy — labels on dark */

  /* chart series — light surfaces */
  --color-chart-1: #174b78;        /* royal   9.07:1 on #fff */
  --color-chart-2: #b58a4a;        /* gold    3.13:1 on #fff — non-text graphics only */
  --color-chart-3: #2e6ca3;        /* steel   5.54:1 on #fff */
  --color-chart-4: #788596;        /* neutral */
  /* chart series — dark surfaces */
  --color-chart-dark-1: #d9b66f;   /* champagne 9.00:1 on midnight */
  --color-chart-dark-2: #3f8fd4;   /* azure   5.04:1 on midnight */
  --color-chart-dark-3: #8fb6dd;   /* tertiary, decorative */
  --color-chart-dark-4: #8fa1b8;   /* neutral  */

  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
}

/* ---- add to :root (or @theme; not colours) ---- */
:root {
  /* motion */
  --ease-out: cubic-bezier(.16, 1, .3, 1);
  --ease-std: cubic-bezier(.2, .7, .2, 1);
  --ease-spring: cubic-bezier(.32, .72, 0, 1);
  --ease-drawer: cubic-bezier(.2, .8, .2, 1);
  --dur-1: 100ms; --dur-2: 160ms; --dur-3: 220ms; --dur-4: 280ms;
  --dur-5: 320ms; --dur-6: 420ms; --dur-7: 600ms;
  --stagger: 60ms;

  /* radius aliases (match Tailwind: lg=8, xl=12, 2xl=16, 3xl=24, full=999) */
  --radius-badge: 8px; --radius-control: 12px; --radius-row: 14px;
  --radius-card: 16px; --radius-card-lg: 22px; --radius-panel: 24px; --radius-pill: 999px;

  /* layout */
  --container-content: 1240px;
  --sidebar-w: 240px;
  --header-h: 72px;            /* 64px below 768px */
  --bottom-nav-h: 62px;
  --bottom-nav-inset: 16px;
  --bottom-nav-clearance: calc(62px + 16px + env(safe-area-inset-bottom, 0px) + 24px);

  /* z-index */
  --z-header: 40; --z-bulkbar: 50; --z-drawer: 60; --z-modal: 80; --z-toast: 90;
}
```

#### 4.1.2 Measured contrast (20 Dec 2026, shipped hex values)

| Pair | Ratio | Verdict / rule |
|---|---|---|
| Ink `#172334` on `#FFFFFF` / canvas `#F5F7FA` | 15.83 / 14.75 | AAA body |
| Navy `#102A46` on `#FFFFFF` / canvas | 14.57 / 13.57 | AAA — dark headings, links on light |
| Royal `#174B78` on `#FFFFFF` / canvas | 9.07 / 8.46 | AAA — primary buttons on light, links, chart-1 |
| Steel `#2E6CA3` on `#FFFFFF` / canvas | 5.54 / 5.16 | AA — chart-3, secondary accents |
| Muted `#788596` on `#FFFFFF` / canvas / `#FBFCFE` | 3.75 / 3.50 / 3.66 | **Fails AA for small text** → ≥18px or decorative only |
| Muted-strong `#5E6B7C` on `#FFFFFF` / canvas | 5.43 / 5.06 | AA — 12–13px meta, labels, table secondary lines |
| Gold `#B58A4A` on `#FFFFFF` / canvas | 3.13 / **2.92** | **Fails 3:1 UI-graphics floor on canvas** → no gold text/icons on light below 24px; graphics on white only (≥3:1) |
| Gold-text `#7D5C28` on `#FFFFFF` / canvas | 6.12 / 5.70 | AA — gold-family text on light |
| Gold `#B58A4A` on navy / midnight / abyss | 4.65 / 5.55 / 6.14 | AA body on dark |
| Champagne `#D9B66F` on navy / midnight / `#0B2138` | 7.54 / 9.00 / 8.43 | AAA on dark |
| Champagne `#D9B66F` on `#FFFFFF` | **1.93** | **Fail** → dark surfaces only |
| On-gold `#091B2E` on champagne / gold | 9.00 / 5.55 | AA — all text on gold fills |
| White on gold `#B58A4A` | 3.13 | large text only → do not use; use `#091B2E` |
| Dark-2 `#C3CFDD` on midnight / navy | 11.00 / 9.22 | AAA hero body copy |
| Dark-3 `#8FA1B8` on midnight / navy | 6.59 / 5.52 | AA labels on dark |
| Azure `#3F8FD4` on midnight / navy | 5.04 / 4.23 | AA on midnight; UI/large on navy |
| Royal `#174B78` on midnight | **1.92** | **Fail** → chart-1 is for light surfaces only; on dark use champagne/azure |
| Tone text pairs already in `TONE_CLASSES` (text on its own tint) | success 4.81 · warning 4.72 · error 5.47 · info 5.83 · gold 5.35 | Pass AA — keep using the `-text` values, not the raw semantic hexes |
| Raw semantic hexes as text on white | success 3.24 · warning 2.21 · error 4.13 · info 4.26 | **Not for small text / not for thin icons** — text uses `*-text`; dots only |

> **Accessibility fix flagged in the shipped CSS:** `:focus-visible { outline: 2px solid var(--color-champagne) }` in `app/globals.css` is **1.93:1 on white** — invisible on light pages. Change to `outline: 2px solid var(--color-royal)` (9.07:1) globally, and use `.on-dark :focus-visible { outline-color: var(--color-champagne); }` (9.00:1) on `.bg-liquid-dark` / dark cards.

#### 4.1.3 Colour roles by surface

| Element | Light surfaces (`#F5F7FA` / `#FFFFFF`) | Dark brand surfaces (`.bg-liquid-dark`, `.bg-mesh-gold`, `.glass-dark*`) |
|---|---|---|
| Page background | `#F5F7FA`; marketing sections may use `.bg-liquid-light` mesh | `.bg-liquid-dark` (hero, CTA band) or `.bg-mesh-gold` (gold CTA band) |
| Card / panel | `#FFFFFF` + `1px #E6EAF0` (`.glass-solid`) | `.glass-dark`; featured = `.glass-gold` + `.glass-gold-edge` |
| Headings | `#102A46` (marketing) / `#172334` (app) | `#FFFFFF`; one phrase `.text-gold-gradient` per page max |
| Body copy | `#172334` | `#C3CFDD` (`--color-dark-2`) |
| Meta / labels | `#5E6B7C` (<18px) · `#788596` (≥18px only) | `#8FA1B8` (`--color-dark-3`) |
| Primary CTA | Gold gradient `linear-gradient(100deg,#D9B66F,#B58A4A)` with `#091B2E` text, **or** solid `#102A46` with white text | Gold gradient `#D9B66F→#B58A4A` with `#091B2E` text |
| Secondary CTA | White button, `1px #E6EAF0`, ink text | `.glass-dark` pill, white text, `1px rgba(255,255,255,.14)` |
| Active / selected | Navy text + 2px `#B58A4A` underline or gold wash `rgba(181,138,74,.12)` + `#7D5C28` label | Champagne `#D9B66F` text/icon + wash `rgba(217,182,111,.16)` |
| Amounts (credits / debits) | ink `#172334`; credits `#0F7A50`; failed `#B13232` — **never gold** | `#FFFFFF`; credits `#6EE7B7` (11.41:1); failed `#FCA5A5` |
| Charts | 1 royal `#174B78` · 2 gold `#B58A4A` · 3 steel `#2E6CA3` · 4 neutral `#788596` | 1 champagne `#D9B66F` · 2 azure `#3F8FD4` · 3 `#8FB6DD` · 4 `#8FA1B8` |
| Focus ring | `2px #174B78`, offset 2 | `2px #D9B66F`, offset 2 |

**Gold budget:** gold ≤ ~8 % of any viewport; one filled gold CTA per screen section; `.glass-gold` ≤ 1 per viewport; `.text-gold-gradient` ≤ 1 phrase per page; `.shadow-gold` only under that one gold CTA or the featured card.

### 4.2 Typography (shipped families: Manrope + Inter)

Families already wired via `next/font/google`: `--font-display` = Manrope (headings), `--font-sans` = Inter (body/UI), plus `--font-mono` from §4.1.1. The 2026 serif-pairing trend (Instrument Serif + Geist, R44/R45) is **not** applied — supplied typography wins (§3). Manrope carries the display voice through weight 800 and tight tracking; `.text-gold-gradient` supplies the luxury accent instead of an italic serif.

| Token | Family | Size / line-height | Weight | Tracking | Use |
|---|---|---|---|---|---|
| `hero` | Manrope | `clamp(2.5rem, 1.7rem + 3.6vw, 4.5rem)` (40→72px) / 1.04 | 800 | −0.03em | Home H1 only; ≤ 3 lines, ≤ 10 words |
| `h2` | Manrope | `clamp(1.875rem, 1.45rem + 1.6vw, 2.75rem)` (30→44px) / 1.08 | 750 | −0.025em | Landing section titles |
| `h3` | Manrope | 24px / 1.2 | 700 | −0.02em | Panel + group titles, auth panel heading |
| `h4` | Manrope | 18px / 1.25 | 700 | −0.015em | Machine card name, card titles |
| `stat-xl` | Manrope | 40px / 1.05 | 800 | −0.03em | Wallet balance integer, hero figure on dark cards |
| `kpi` | Manrope | `clamp(2rem, 1.7rem + .6vw, 2.25rem)` (32→36px) / 1.05 | 750 | −0.02em | KPI values, machine price |
| `lead` | Inter | 18–20px / 1.55 | 400 | 0 | Hero sub (max 52ch), section intros (max 64ch) |
| `body` | Inter | 15–16px / 1.6 | 400 | 0 | Paragraphs, marketing copy |
| `ui` | Inter | 14px / 1.45 | 450–550 | 0 | Table cells, inputs, nav links |
| `label` | Inter | 13px / 1.3 | 500 | 0 | KPI labels, form labels — sentence case |
| `meta` | Inter | 12px / 1.4 | 450–500 | 0 | Captions, timestamps, helper text |
| `eyebrow` | Inter | 11–12px / 1.2 | 700 | +0.12em | Uppercase eyebrows, category pills on dark |
| `btn` | Inter | 15px / 1 (16px for large CTA) | 550 | 0 | Buttons; height 36 sm / 44 md / 52 lg |
| `mono` | mono stack | 12.5–13px / 1.4 | 500 | +0.01em | txid, wallet addresses, machine serials, referral codes |
| `th` | mono stack | 11px / 1.2 | 600 | +0.08em | Uppercase table column headers |

**Figure formatting (implement as `<Money>` / `formatMoney` + `<Stat>` components):**

- `font-variant-numeric: tabular-nums` on every numeric cell, KPI value, price, balance, input.
- **Balance / stat-xl:** integer in Manrope 800 at 100 %; currency at `0.55em` weight 600; decimals at `0.6em` weight 600 at 70 % ink (or 70 % white on dark). Example: `$ 12,480` + `.55` smaller. Currency glyph and integer share baseline.
- **KPI value:** same structure at 32–36px; delta below in a chip (`TONE_CLASSES.success/error`) with ▲/▼ or `+`/`−` **and** a named baseline ("vs prior 7 days").
- **Table amount:** Inter 600 14px, right aligned; decimals at `0.8em` / 70 % ink; currency printed once in the column header (`AMOUNT (USD)`), not per cell.
- **Signs:** real minus `−` (U+2212), never hyphen; credits `+`; colour + sign + label together.
- **Precision:** consistent decimals per asset — fiat `2`, BTC `8` (or `6` display with exact in tooltip), others `2–4` per coin config in `lib/constants.ts`.
- **Compact notation** (`$12.4k`, `1.24 PH/s`) only on overview KPI cards and chart ticks; exact value in tooltip/`title` and on detail pages.
- **Estimated figures** always carry the word "Estimated" (or "Projected") in the label and an `ⓘ` tooltip linking to `/legal/mining-risk-disclosure` (`BUILD_PLAN.md` §1.4).
- Limits: no text below 11px; 12px minimum for meta on mobile; sentence case for all labels and buttons (uppercase only eyebrows + mono table headers).

### 4.3 Spacing, radius, layout

- **Spacing base 4px.** Steps used: 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80, 96, 128.
- **Container:** `1240px` max; horizontal padding 20px (<640), 24px (≥640), 32px (≥1024). Marketing section rhythm: 96px top/bottom desktop → 72px tablet → 56–64px mobile; inner heading→content gap 48 / 32 / 24. Header 72px desktop / 64px mobile; hero padding-top 128px desktop (96px mobile) and padding-bottom 96 / 64.
- **Card grids:** gap 24px desktop, 16px mobile; machine grid 3-up ≥1200, 2-up 768–1199, 1-up <768; blog/feature grids same rhythm.
- **Dashboard shell (customer):** sidebar 240px fixed ≥1024px (dark navy `#091B2E`, see §4.4), topbar 64px sticky, content padding 24–32px, card padding 24px (compact 20), grid 12 col gap 24, KPI row gap 16–20. Mobile topbar 56px + §4.10 bottom nav.
- **Admin shell:** dark collapsible sidebar grouped per `BUILD_PLAN.md` §4.5, topbar 64px with scope indicator (`"Viewing customers of…"` chip in `TONE_CLASSES.gold`, super-admin badge in `TONE_CLASSES.info`), content fluid max 1600px, padding 24px; tables full-width in panel.
- **Radius:** badge 8 (`rounded-lg`) · input / button / small control 12 (`rounded-xl`) · list row 14 · media strip / sub-card 16 (`rounded-2xl`) · card 16 (app) / 22 (marketing, machine card, table panel, drawer) · glass panel 24 (`rounded-3xl`) · pill 999 (`rounded-full`) · phone mock 44 · avatar full. Existing `--radius-4xl` 32 / `--radius-5xl` 40 reserved for hero plate frames and large dark panels.
- **Shadows:** `--shadow-soft` for light cards; `--shadow-lift` for drawer / popover / menu; `--shadow-glass` for dark glass; no shadow on table rows; hover lift via border + `translateY(-2px)`, not heavier shadow.
- **Breakpoints:** 640 / 768 / 1024 (bottom nav hides, sidebar appears) / 1280 / 1536.

### 4.4 Glass usage matrix

| Existing class | Allowed on | Never on |
|---|---|---|
| `.glass` (blur 22 / sat 165, white .86→.58) | cards over `.bg-liquid-light` mesh bands; light popovers/menus; mobile sheet header | app pages with tables/forms, inside another glass, dense lists |
| `.glass-quiet` | secondary stat bands over `.bg-liquid-light` | data tables, forms |
| `.glass-solid` (solid white + `#E6EAF0`) | **default card for all app content**: KPI cards, machine cards, table panels, forms, drawer, modals | over dark mesh (use `.glass-dark`) |
| `.glass-dark` (blur 24 / sat 150) | cards over `.bg-liquid-dark` / `.bg-mesh-gold`, hero data chips, auth brand panel, wallet hero card on dark | light app pages |
| `.glass-dark-strong` (blur 28) | marketing header once scrolled, admin sidebar, basis for bottom-nav fill | nested in any other glass |
| `.glass-gold` | **one** featured card per viewport (featured machine, featured plan, wallet balance hero on dark) | card grids, repeated items, table panels |
| `.glass-specular` (`::before` sheen) | dark glass only, opacity ≤ .75 | light glass |
| `.glass-gold-edge` (gradient rim) | featured card rim only | normal cards, inputs, tables |

Tweaks to existing rules: raise `.glass-dark-strong` saturation to `saturate(180%)` for floating chrome; bottom nav uses its own `rgba(9,27,46,.88) blur(28px) saturate(180%)` (§4.10 — opacity raised because it floats over light pages, measured); keep the existing mobile blur-trim media query and the `@supports not` fallback intact. Never put any class with `backdrop-filter` on a table wrapper, on `main`, `body`, or on an ancestor of the fixed bottom nav.

**Hero cursor spotlight (hero only, optional):**

```css
.hero-spotlight::after {
  content: ""; position: absolute; inset: 0; pointer-events: none; border-radius: inherit;
  background: radial-gradient(520px circle at var(--mx, 50%) var(--my, 35%), rgba(217, 182, 111, .10), transparent 46%);
  opacity: 0; transition: opacity 500ms var(--ease-out);
}
.hero-spotlight:hover::after { opacity: 1; }
@media (hover: none), (prefers-reduced-motion: reduce) { .hero-spotlight::after { display: none; } }
```

Pointer handler: `window.addEventListener('pointermove', fn, { passive: true })` gated on `matchMedia('(pointer: fine)')`, values written with `requestAnimationFrame` to `--mx` / `--my` on the hero element only (per R21). No spotlight on dashboards, tables, or behind text columns.

### 4.5 Hero (landing `/`)

```
header 72px — transparent at rest → rgba(9,27,46,.72) + blur(28px) saturate(180%) + 1px bottom hairline after 24px scroll (280ms)
LOGO            Machines   How it works   About   FAQ   Contact            Log in    [ Get started ]

.bg-liquid-dark  (existing mesh: steel top-left, gold 88%/18%, royal 72%/92%, linear 168deg #0b2138→#091b2e→#050f1c)

col 1–7  copy                                          col 8–12  plate (4:3, r22, full-bleed photo, navy grade)
──────────────────────────────────────────            ┌──────────────────────────────────────┐
HASHPOWER RENTAL  ← eyebrow 12/700 +.14em, #D9B66F     │                                      │
                                                       │   photo plate (data-centre / ASIC)   │
Power your crypto                                      │   bottom gradient to #091B2E         │
mining journey.   ← Manrope 800 40→72px,               │                     ┌──────────────┐ │
                    one phrase .text-gold-gradient     │                     │ TH/s DELIVERED│ │← top-right chip
                                                       │                     │ ‹DB value› ▲ │ │  offset −20/24
Inter 18/1.6 #C3CFDD, max 52ch                         │                     └──────────────┘ │
                                                       │  ┌──────────────┐                    │
[ Rent hashpower → ]   [ See machines ]                │  │ ‹FIELD›      │                    │← bottom-left chip
  gold gradient pill      .glass-dark pill             │  │ ‹DB value›   │                    │  offset 20/−24
  52px · #091B2E text     52px · white text            │  └──────────────┘                    │
                                                       └──────────────────────────────────────┘
trust row · 13px #8FA1B8 · dot separators · facts only (see note)
```

- **H1 copy:** use `BRAND.tagline` verbatim — "Power Your Crypto Mining Journey." (`lib/constants.ts`). Sentence case as designed; the italic/gold treatment applies to one phrase only ("Crypto Mining" or "Mining Journey") via `.text-gold-gradient`.
- **Trust row truth rule:** every item must be a verifiable product fact or be omitted — e.g. "Referral-only onboarding", "Crypto + bank deposits", "Hosted, maintained fleet", "Risk disclosure on every contract". **No invented counts, payouts, uptime percentages or testimonials.** The two data chips must bind to real catalogue/contract fields (e.g. a featured machine's hashrate and cooling class from `mining_machines`); if no suitable real row exists, replace chips with qualitative true labels ("Est. output labelled on every contract") or omit them.
- **Primary CTA:** `Rent hashpower` → `/machines` (marketing) or `/dashboard/marketplace` when signed in. Secondary: `How it works` or `See machines`.
- **Behaviour:** header toggles class on `scrollY > 24` (rAF-throttled scroll listener, passive); `IntersectionObserver` one-shot reveal for hero copy (`fadeUp` 420ms, stagger 60ms — reduced-motion renders final state immediately); optional `.hero-spotlight`.
- **Mobile (<1024):** single column — eyebrow, H1 `clamp` down to 40px, sub, CTAs stacked full-width (52px, gap 12), plate below at aspect 4:3 max-width 100%, chips padded 10×12 with value 18px; trust row wraps to 2 lines. Hero padding 96px top / 64px bottom.
- **Below hero:** 1px `rgba(16,42,70,.08)` hairline or direct transition to `#F5F7FA` section with 96px rhythm; never stack two dark bands without a light section or a distinct mesh (`.bg-mesh-gold` for the closing CTA).

### 4.6 Machine card (marketplace grid + related cards)

Wireframe figures are layout examples (taken from the Bitmain S21 XP Hyd reference, R47); shipped cards bind every field to the real `mining_machines` row and render `—` when a field is null.

```
┌───────────────  .glass-solid  r22  p20  border #E6EAF0  ───────────────────────┐
│ ┌───────────────────────────────────────────────────────┐   ┌────────────────┐  │
│ │ media 16:10  r14  1px inset ring                      │   │ ● HYDRO  (pill)│  │
│ │ photo plate OR SVG illustrative plate (§5.6)          │   └────────────────┘  │
│ └───────────────────────────────────────────────────────┘                       │
│  Antminer-class hydro unit                  ← h4 Manrope 700 18px  #172334      │
│  MC-HYD-0042 · SHA-256                      ← mono 12px  #5E6B7C                │
│  ┌──────────────────────┬────────────────────────────────────────────────────┐  │
│  │ Hashrate             │ Power per unit                                     │  │
│  │ 473 TH/s             │ 5,676 W                                            │  │
│  ├──────────────────────┼────────────────────────────────────────────────────┤  │
│  │ Efficiency           │ Cooling                                            │  │
│  │ 12 J/TH              │ Hydro                                              │  │
│  └──────────────────────┴────────────────────────────────────────────────────┘  │
│  Price per TH/s                                          ● Available             │
│  $0.065 /TH/s                                            (pill: statusTone)      │
│  ─────────────────────────────────────────────────────────────────────────────  │
│  Term 30–180 days · hosted facility            [   View machine  →   ]          │
└─────────────────────────────────────────────────────────────────────────────────┘
```

- **Media strip:** aspect 16:10, radius 14, `1px solid rgba(16,42,70,.08)` inset ring; category pill top-left over media (dark glass `rgba(9,27,46,.62)` + white 11px/700 uppercase `.1em`) or neutral pill (`#F5F7FA`, ring `#E6EAF0`, ink) below on light cards. Cooling/algorithm chip uses `MACHINE_CATEGORIES` values verbatim (SHA-256, Scrypt, kHeavyHash, Etchash, Hydro, Immersion).
- **Identity:** name `h4`; second line = machine code (mono 12px `#5E6B7C`) + algorithm. Never truncate the code — wrap.
- **Spec grid:** 2×2 (Hashrate, Power, Efficiency, Cooling; or Power price / Min. rental / Term / Facility). Label 12px `#5E6B7C` sentence case; value Inter 600 15px `#172334` `tabular-nums`; unit 13px `#5E6B7C` (units lighter than values — R30). Widget values come from the real `mining_machines` row; if a field is null render `—` with tooltip "Not published", never a guessed number.
- **Price block:** label 13px `#5E6B7C`; value Manrope 750 26–28px with currency `0.55em` and decimals `0.6em` at 70 % ink; availability pill right-aligned from `statusTone(machine.status)` (`active` → success "Available", `maintenance` → warning "Maintenance", `inactive` → neutral "Unavailable").
- **Footer:** meta 13px `#5E6B7C` (term range, facility) + CTA pill 48px full-width: standard cards **outline/royal** (`border #E6EAF0`, ink text, hover navy fill white text 160ms); the single **featured** card is `.glass-gold` on dark with champagne text, `.glass-gold-edge`, gold-gradient CTA with `#091B2E` text, optional gold-tone badge only when a real flag exists (never "Most popular" unless data-backed).
- **Hover / focus:** `translateY(-2px)` + border `rgba(16,42,70,.18)` 220ms; media scale ≤ 1.02 over 400ms; focus-visible ring 2px royal offset 2. Whole card is one link; the CTA is a visual span inside the same `<a>` (no nested interactive elements).
- **Density:** 3-up ≥1200px, 2-up 768–1199, 1-up mobile; mobile order stays identity → specs → price → CTA; skeleton = media block 16:10 + 3 lines + 2×2 grid blocks using `.skeleton`.

### 4.7 KPI card, dashboard hierarchy, chart system

**KPI card (light)** — wireframe numbers are layout examples only; every card binds to real data:

```
┌ .glass-solid  r16  p20  border #E6EAF0 ────────────────────────────┐
│ Estimated output · 7 days                                    ⓘ    │  ← label 13/500 #5E6B7C, sentence case
│ $ 128.40                                                           │  ← kpi 32–36 Manrope 750 tabular, ink
│ ▲ +2.4%   vs prior 7 days                                          │  ← chip TONE_CLASSES.success, 12px/600 + named baseline
│ ▁▂▃▅▆▇  sparkline 96×28, 2px stroke, end dot                      │  ← no axis, no gridlines
└────────────────────────────────────────────────────────────────────┘
```

- One number per card; at most 5 cards per row on customer/admin overview. Label smallest, value largest, comparison against a **named** baseline (R31/R32). Delta chip = `TONE_CLASSES` success/error + arrow/sign. Sparkline colour: chart-1 royal by default; the single hero metric (wallet balance, total output) may use chart-2 gold at 2px (non-text graphic, 3.13:1 on white) with end dot ringed in white.
- **Wallet hero card (dark, on `/dashboard` and `/wallet`):** `.glass-gold` or `.glass-dark` with `stat-xl` balance (Manrope 800 40px, currency .55em, decimals .6em 70 % white), USD equivalent 15px `#C3CFDD`, 24h delta chip in mint `#6EE7B7` on `rgba(110,231,183,.12)`, two CTAs: `Deposit` (gold gradient, `#091B2E` text) + `Withdraw` (`.glass-dark` pill; destructive reviews stay inside the flow — red only at the irreversible confirm step). Dark-surface sparkline uses `--color-chart-dark-1` champagne.
- **Three-tier dashboard order (customer `/dashboard`):**
  1. KPIs (≤5): Wallet balance (USD equiv) · Active contracts · Delivered hashrate (TH/s, period) · Estimated accrual (period, labelled Estimated) · Open tickets/alerts (neutral, only if real).
  2. Primary trend chart 2/3 width — Estimated accruals over time (daily area chart, 30d default; period tabs 7d / 30d / 90d / All) + allocation by coin or machine 1/3 width — horizontal stacked bar with legend rows (swatch 8px r2, name 13px, value tabular right, % muted).
  3. Working table: recent ledger entries or contracts, 8–10 rows max, link "View all".
- **Admin `/admin` overview:** KPIs (pending deposits, pending withdrawals, active contracts, machines in maintenance, volume period) → approvals queue (two stacked panels: deposits awaiting review, withdrawals awaiting approval — table pattern §4.9) → fleet status strip (machine cards condensed with `statusTone` pills).
- **Chart rules (Recharts 3):**
  - `CartesianGrid vertical={false} stroke="rgba(16,42,70,.10)"` and only horizontal lines; on dark `rgba(255,255,255,.10)`.
  - Axes: `tickLine={false} axisLine={false}`, ticks 12px `#5E6B7C`, Y width 44–48, ≤ 4 ticks, compact formatter (`$12k`, `4.2k TH/s`); X tick every n-th point.
  - Line: `type="monotone" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}`; colour `--color-chart-1`.
  - Area: `fill` = `<linearGradient>` from series colour at 22 % → 0 %; no gridlines behind the fill (fill sits under the grid or grid removed).
  - Bars: zero baseline always, `radius={[4,4,0,0]}`, max bar width 28px, gaps 30–40 %; stacked bars use 2px `#FFFFFF` gaps.
  - Estimated / projected series: `strokeDasharray="4 4"` + legend label "Estimated" + footnote linking risk disclosure; never blend estimated with realised without a visual split.
  - Tooltip: custom component, solid `#FFFFFF` (light) / `#102A46` (dark), radius 12, `--shadow-lift`, 1px border, label 12px `#5E6B7C`, value 14px/600 tabular; fade 100ms.
  - Crosshair: hairline `rgba(16,42,70,.16)` / `rgba(255,255,255,.18)`; cursor on hover only.
  - Period tabs: segmented pill track 32px height (`#F5F7FA` on light, `rgba(255,255,255,.06)` on dark), active thumb white / `#102A46`, 13px/600, thumb 220ms `--ease-out`.
  - Animation: `animationDuration={320}` `animationEasing="ease-out"`; morph on period change only; no animation on first dashboard paint (render final — R40).
  - Sparkline: hand-rolled SVG 96×28 (hero metric) / 72×20 (table inline), 2px stroke, aspect 4–20:1 (R36), end dot r 2.5 + 1.5px white ring, no smoothing beyond the data, mark nothing else.
  - States: loading `.skeleton` block of final height; empty = dashed baseline + "No accruals yet for this period" + link to Marketplace; error = inline panel with retry, never a red banner.
  - Donut: only if ≤ 4 categories; otherwise stacked bar. If used: thickness 14px, 2px white gaps, centre value tabular, legend list to the right/below.

### 4.8 Status badges & chips

- Source of truth: `statusLabel()`, `statusTone()`, `TONE_CLASSES`, `TONE_DOT` in `lib/constants.ts`. Do not hard-code colours in components.
- Pill: height 24px, radius 999, padding 0 8px, inline-flex gap 6px, dot 6px `TONE_DOT[tone]`, text 12px/600 `TONE_CLASSES[tone]` text colour with `ring-1` tint. Table-dense variant: height 22px, radius 8. Never colour-only — dot + text always. `TONE_CLASSES` text-on-tint ratios measured 4.72–5.83:1 (pass AA).
- `verification_required` adds a 12px warning triangle (`AlertTriangle`, `warning-text`) because the raw warning hue is 2.21:1 on white; text colour carries the meaning.
- Tone discipline: `gold` only for referral / invite / elite tags (e.g. `MC-GOLD-4821` referral code); `violet` only for system-generated labels; never for `active` / `verified` / `completed` (gold must not become a second "success" colour). Tone mapping comes straight from `statusMeta` — sample: active → success · pending → warning · processing → info · completed → info · confirmed → success · failed → error · rejected → error · suspended → error · expired/cancelled → neutral · inactive → neutral · maintenance → warning · open → info · resolved → success · closed → neutral · high → warning · urgent → error · blocked → error · restricted → warning · unverified → neutral.
- Count badges (tab counts, "3 flagged"): neutral `bg-[#172334]/[0.055] text-[#4b596b]`, radius 8, height 20, 12px/600 tabular.
- Filter chips, category pills and status pills are different objects: filter chip = removable control (radius 999, `#F5F7FA`, × icon); category pill = static label (uppercase 11px/700); status pill = semantic (dot + text).

### 4.9 Admin & customer ledger table

```
┌ .glass-solid · r22 · 1px #E6EAF0 · shadow-soft · overflow:hidden ──────────────────────────────────────────────┐
│  ┌─────────────── segmented pill track #F5F7FA r999 p4 h40 ───────────────┐   [🔍 Search txid, customer, amount] │
│  │ [ All ] [ Pending ] [ Flagged ] [ Completed ]   ← active thumb #fff   │   [ Filters ▾ ]   [ ≡ density ]       │
│  └────────────────────────────────────────────────────────────────────────┘                                    │
│  Status: Pending ✕     Coin: USDT ✕     Date: Last 30 days ✕                               Clear all            │
│  ┌ totals strip 48px · #FBFCFE · hairlines #E6EAF0 ─────────────────────────────────────────────────────────┐ │
│  │ 142 transactions      $284,120.55 volume      $12,480.00 pending      3 flagged                         │ │
│  └────────────────────────────────────────────────────────────────────────────────────────────────────────────┘ │
│ ☐  CUSTOMER ▾        STATUS        AMOUNT (USD)             COIN         DATE                 ⋯            │ ← 36px sticky th
│ ☐  ◉ Amara Okafor    ● Pending       − 1,250.00             USDT · TRC20  2 min ago           ⋯            │ ← 52px row
│    amara@… · #TX-88214                                                                                      │
│ ☐  ◉ Chidi Eze       ● Confirmed     +   480.00             BTC          18 Dec               ⋯            │
└───────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
   1–25 of 142                                                                                   ‹  1  2  3  …  ›
```

- **Panel:** `.glass-solid`, radius 22, `1px #E6EAF0`, `--shadow-soft`, clip overflow; table wrapper scrolls horizontally inside the panel. **No backdrop-filter anywhere around the table.**
- **Toolbar:** row 1 — saved-view segmented tabs (track `#F5F7FA`, radius 999, padding 4px, height 40; active thumb `#FFFFFF` + small shadow + `#172334` 13px/600; inactive `#5E6B7C`; thumb 220ms `--ease-out`), right side search input 36px (radius 12, `1px #E6EAF0`, focus border `#174B78` + `0 0 0 3px rgba(23,75,120,.18)`), `Filters` button 36px outline, density toggle icon-button 36px. Saved views are real, fixed presets per page — deposits: *All / Awaiting review / Confirmed / Flagged*; withdrawals: *Needs approval / Processing / Completed / Rejected*; transactions: *All / Pending / Completed / Failed*; contracts: *Active / Pending / Completed / Expired*. No user-created views required for MVP.
- **Filter chips:** height 28px, radius 999, `#F5F7FA`, `1px #E6EAF0`, 12.5px/500 ink, trailing `×` 14px (44px touch target via padding); "Clear all" text button `#174B78`.
- **Totals strip:** 48px, `#FBFCFE`, hairlines top/bottom; 3–4 items (count / volume / pending / flagged) with label 12px `#5E6B7C` above value 16px Inter 650 tabular `#172334`; separated by 24px; values reflect the current filter, labelled with the currency; collapses to 2 items on mobile.
- **Header row:** 36px, sticky (`position: sticky; top: 0` inside the scroll container, or below the topbar), bg `#F5F7FA`, mono 11px/600 uppercase +0.08em `#5E6B7C`, right-aligned on numeric columns, sort chevron 12px on the active column, checkbox column 40px, `⋯` column 44px.
- **Rows:** default **52px** (56px when the identity cell has two lines), compact 40px, comfortable 60px (density switch cycles). Separator `1px #EEF1F5`; hover `#F8FAFC` 120ms; selected = `rgba(181,138,74,.08)` background + `inset 2px 0 0 #B58A4A`; keyboard row focus visible (inset outline `#174B78`).
- **Identity cell:** avatar 28px circle (initials on `#E6EAF0`, ink 12px/600) or machine thumbnail 28px radius 8; primary 14px/600 `#172334`; secondary 12px `#5E6B7C` (email / `#TX-…` / referral code — IDs in mono).
- **Amount cell:** right aligned, Inter 600 14px, `tabular-nums`; decimals `0.8em` 70 % ink; currency in the header only (`AMOUNT (USD)`); `−` U+2212 for debits; credits `+` and `success-text`; failed rows keep the amount ink and carry the error pill. Never gold.
- **Dates:** relative 13px `#5E6B7C` ("2 min ago", "18 Dec") with `title` + hover card showing absolute `dd MMM yyyy, HH:mm` (app timezone).
- **Row actions:** `⋯` ghost button 28px (44px hit area on touch) → menu: View details · Copy txid · (permission-gated) Approve / Reject · Flag. Destructive items in `error-text` and always behind a confirm dialog that names the amount and the counterparty.
- **Bulk bar:** appears at ≥1 selected — fixed, bottom centred; on <1024px `bottom: calc(var(--bottom-nav-clearance) + 8px)`, desktop 24px; height 48px, radius 12, bg `#102A46`, white 14px/600 count, actions as champagne text buttons, close `×`; enters 200ms `translateY(10px)→0` + fade (`--ease-out`); `Esc` clears selection.
- **Detail drawer:** right side, 440px (100% <640 as bottom sheet radius 22 top corners), bg `#FFFFFF`, radius 22 0 0 22, `--shadow-lift`, overlay `rgba(9,27,46,.45)`; open 300ms `--ease-drawer`, close 220ms `--ease-std`. Header: identity 20px Manrope 700 + status pill + close 32px. Body: summary key/value rows (label 12px `#5E6B7C`, value 14px/600 tabular, hairline separators), timeline of ledger/audit events (dot + 13px text, mono timestamp), txid/address block in mono with `Copy` button + "Copied" confirmation (R39), footer action bar (permission-gated; red only for irreversible actions).
- **Pagination:** page sizes 25 / 50 / 100; "1–25 of 142" 13px `#5E6B7C`; buttons 32–36px radius 10, active `#102A46` white; disabled 40 % opacity.
- **States (all four designed):** loading = 8 `.skeleton` rows at 52px + skeleton toolbar; empty (no records ever) = 40px icon, title 16px/700, body 14px `#5E6B7C` ≤ 44ch, one primary action; no-results (filters) = "No transactions match these filters" + `Clear filters`; error = inline panel `error-text` title + retry button, table chrome preserved.
- **Mobile (<768):** table becomes a stacked card list — each row a `.glass-solid` card radius 16 padding 14: line 1 identity left + amount right; line 2 status pill + relative date + `⋯`; tap opens the drawer as a bottom sheet. Toolbar collapses to: saved-view tabs (horizontal scroll, `.no-scrollbar`) + search icon-button + filter icon-button with active-count badge.

### 4.10 Mobile bottom navigation (customer routes)

```
                    ┌─────────────────────────────────────────────────────────┐
                    │   ⌂         ⛏          ▤          ◈          ⋯          │  ← 62px dark glass pill, r999, p4
                    │ Overview  Marketplace  Contracts   Wallet     More        │     active tab = gold wash pill r999
                    └─────────────────────────────────────────────────────────┘
                       inset 16px           bottom: calc(16px + env(safe-area-inset-bottom))
```

- **Scope:** customer routes only, `<1024px` (`lg:hidden`). Not on marketing/auth (marketing uses the header sheet menu) and not in admin (admin uses the drawer per `BUILD_PLAN.md` §4.5). Hide during checkout confirmation if the flow has its own sticky CTA bar.
- **Bar:** `position: fixed; left: 16px; right: 16px; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); max-width: 420px; margin-inline: auto; height: 62px; padding: 4px; border-radius: 999px; z-index: 50;`
  `background: rgba(9,27,46,.88); backdrop-filter: blur(28px) saturate(180%); border: 1px solid rgba(255,255,255,.10); box-shadow: 0 18px 40px -16px rgba(5,15,28,.55), inset 0 1px 0 rgba(255,255,255,.14);`
  `.88` (not `.72`) because the bar floats over **light** pages: at .78 the composite over `#F5F7FA` is `#3D4B5B`, at .88 it is `#253546`, which keeps the active/inactive labels above 4.5:1 (measured below). Fallback `@supports not (backdrop-filter: blur(1px))` → `background: #091B2E`.
- **Tabs:** 5 equal flex columns (`flex:1; min-width:0`), height 54px, radius 999, column layout icon 22px (`lucide-react`, `strokeWidth={1.75}`) + label 11px/600 (10.5px under 360px), gap 2px. Inactive: `rgba(255,255,255,.72)` — **7.30:1** on the worst-case composite `#253546` (over canvas), 8.3:1 over white; active: wash pill `rgba(181,138,74,.22)` + icon and label `#F0D690` — **6.48:1** on the wash composite `#454847` (champagne `#D9B66F` on the same wash is 4.79:1, still AA but `#F0D690` gives headroom; a plain `rgba(9,27,46,.78)` bar would drop champagne to 3.66:1 — do not lower the fill opacity). Transition `background-color, color` 260ms `--ease-out`. Press: opacity .8 (no scale). Touch targets 54px tall, ≥ 56px wide.
- **Measured (worst case: bar over `#F5F7FA`):** fill `.88` → `#253546`; inactive `.72` white → 7.30:1; active wash `.22` → `#454847`, `#F0D690` 6.48:1, `#E7C987` 5.77:1, `#D9B66F` 4.79:1. Over dark pages/cards the ratios rise (champagne on wash 6.61:1 over `#091B2E`).
- **Labels:** `Overview · Marketplace · Contracts · Wallet · More` (per `BUILD_PLAN.md` §4.5). At 320–359px viewports the inner width is ~288px → 57px per tab; "Marketplace" at 11px/600 is ~62px. If measured overflow occurs at 320px, either drop label to 10px in that range, reduce inset to 12px, or shorten to **Machines** — do not hide labels (icon-only nav tests poorly for 5 tabs).
- **Clearance:** customer layout `main` gets `padding-bottom: var(--bottom-nav-clearance)` below 1024px (`62 + 16 + safe-area + 24`). Verified failure mode from R25: without equal padding the bar covered the last card by 48px. Floating elements must stack above it: toasts `offset`/`mobileOffset` bottom ≈ `calc(var(--bottom-nav-clearance) + 8px)`, bulk bar per §4.9.
- **Stacking safety (R25):** no ancestor of the bar may have `transform`, `translate`, `scale`, `rotate`, `filter`, `backdrop-filter`, `perspective`, `will-change: transform` or `contain: paint`. Existing `.stagger > * { animation: fadeUp … both }` ends on `transform: translateY(0)` and therefore **establishes a containing block for `fixed` descendants** — never wrap the bar (or any fixed element) in a `.stagger` ancestor; animate inner content wrappers instead, or end the keyframe with `transform: none`.
- **A11y:** `<nav aria-label="Primary">`, each item `<Link aria-current={active ? "page" : undefined}>`; `env(safe-area-inset-bottom)` tested at 0 and 34px; 1px top border inside the pill doubles as the "lit" edge; visible focus ring champagne.
- **Desktop sidebar:** `240px`, fixed, `#091B2E` background with 1px right hairline `rgba(255,255,255,.08)`; items 40px height, radius 12, icon 20px + label 14px/500 `#C3CFDD`; active item = `rgba(217,182,111,.14)` wash + champagne icon/text + 2px left gold bar; section labels mono 11px uppercase `#8FA1B8`; bottom account block with avatar, role label, sign out. Customer sidebar groups: Overview, Marketplace, Contracts, Performance, Wallet (Deposit, Withdraw, Transactions), Notifications, Settings, Support. Admin sidebar: collapsible, groups per `BUILD_PLAN.md` §4.5 (Overview, Customers, Catalog, Operations, Money, Oversight, Administration), collapse state persisted, icons only at 72px width with tooltips.

### 4.11 Motion

```css
/* interaction → duration → easing (all use the tokens from §4.1.1) */
hover (rows, links, outline buttons)   120–160ms  --ease-std     /* colour, bg, border only */
card hover lift                       220ms      --ease-out     /* translateY(-2px) + border */
press feedback                        100ms      --ease-std     /* opacity/brightness, no scale on primary buttons */
header glass switch                   280ms      --ease-std
segmented thumb / bottom-nav active   220–260ms  --ease-out
scroll reveal (once)                  420ms      --ease-out     /* translateY(16px)+fade, stagger 60ms */
landing counters (once, on reveal)    600–800ms  --ease-std     /* cubic-bezier(.2,.7,.2,1); never on dashboards */
chart morph / period change           320ms      --ease-std
tooltip fade                          100ms      linear
drawer open / close                   300 / 220ms  --ease-drawer / --ease-std
modal / popover                       180–220ms  --ease-out     /* scale .98→1 + fade */
bulk bar                              200ms      --ease-out     /* translateY(10px)→0 + fade */
toast                                 200ms      --ease-out     /* slide 12px + fade */
new-row highlight                     1.2–1.5s   ease-out       /* gold tint .14 → transparent */
```

**Keyframe audit of `app/globals.css`:**

| Existing animation | Recommendation |
|---|---|
| `fadeUp` (`.stagger > *`, 0.7s) | Keep, shorten to **0.42s**, delays 0.05 → 0.35s in 60ms steps; final keyframe `transform: none` (so it never traps fixed children — §4.10). |
| `fadeIn` | Keep. |
| `shimmer` (`.skeleton*`, 1.6s) | Keep — skeletons only. |
| `pulseRing` (`.animate-pulse-ring`) | Keep — **only** for the live-status dot (e.g. operations "Live" indicator), ring 2.4–3.2s. |
| `drift` (`.animate-drift`) | Keep behind `motion-safe:` — dark hero/CTA band backdrop only (22s alternate). |
| `float`, `float-slow` | Gate with `motion-safe:` or remove — floating decorative cards are off-direction. |
| `glow` | Remove / `motion-safe:` decorative only — never behind text or data. |
| `scan` | Remove — reads as "gaming rig" scanner. |
| `ticker` | Remove — MineCore shows no fake price ticker; any real market strip is static or user-paged. |
| `.btn-sheen` | Keep on the primary gold CTA only; 520ms, hover only, `motion-safe`. |
| `.stagger` delays | Keep 60ms steps (0.05/0.12/0.19/0.26/0.33/0.40 ≈ 70ms) — within the 50–80ms research band. |

**Rules:** "The first glance never waits" — dashboards render final numbers at t=0; number animation only on landing counters (once, on first reveal via `IntersectionObserver`) and on explicit user actions (R39/R40). No spring overshoot on data (spring only for bottom-nav/menus if ever needed). `prefers-reduced-motion: reduce` → final state for CSS (already global) **and** JS (guard counters, observers, spotlight, auto-ticker with `matchMedia`). One ambient loop per screen maximum.

### 4.12 Icons

- `lucide-react` only. `strokeWidth={1.75}` default; sizes 16 (inline meta) · 18 (buttons, inputs) · 20–22 (nav, sidebar, quick actions) · 24 (feature icons) · 32–40 (empty states).
- Colour: ink `#172334` / `#5E6B7C` on light; `#FFFFFF` / `#C3CFDD` on dark; champagne on `.glass-gold` feature cards. Gold icons only inside dark feature contexts; on light use `#7D5C28` or navy.
- Icon buttons: 36px visual, 44px touch; table row `⋯` 28px visual in 44px hit area.
- Coin identity: render `COINS[symbol].glyph` as text in a 24–28px neutral circle (`#F5F7FA`, ring `#E6EAF0`, ink glyph) — do **not** use coin brand colours as UI accents or chart series; a 6px brand-colour dot is allowed next to the symbol in coin pickers only.
- Never: emoji as icons, multicolour filled icon packs, custom SVG crypto logos in chrome, icon-only status (always dot + text).

### 4.13 Before → After (what changes because of this research)

| Area | Before (starter + first token pass) | After (apply this) |
|---|---|---|
| Focus ring | `:focus-visible` champagne `#D9B66F` on all surfaces → 1.93:1 on white | Royal `#174B78` on light (9.07:1), champagne on dark (9.00:1) |
| Small meta text | `--color-muted #788596` everywhere → 3.50–3.75:1 on light | `--color-muted-strong #5E6B7C` for <18px text; `#788596` only ≥18px/decorative |
| Gold on light | `.text-gold-gradient`, gold icons/links possible anywhere | Gold text on light uses `#7D5C28`; `#B58A4A` on light only as graphics ≥3:1; `.text-gold-gradient` on dark only, one phrase/page |
| Gold buttons | — | `#091B2E` text on champagne→gold gradient (9.00 / 5.55:1); never white on gold (3.13:1) |
| Glass | 5 blur classes, no placement rule | §4.4 matrix; `.glass-solid` default for data; `.glass-gold` ≤ 1/viewport; no blur on table wrappers or bottom-nav ancestors |
| Motion | 10 infinite keyframes incl. float, scan, glow, ticker | One loop (live dot) + optional hero drift; `fadeUp` 420ms; tokens + timings §4.11 |
| Numbers | plain text | `<Money>`/`<Stat>`: tabular-nums, currency .55em, decimals .6em 70 %, U+2212, named baseline, "Estimated" labels |
| Tables | none | §4.9 full spec (saved views, chips, totals, 40/52/60, drawer, 4 states, mobile cards) |
| Mobile nav | none | §4.10 dark glass pill 62px, 5 tabs, clearance token, stacking safety |
| Hero | create-next-app placeholder | §4.5 7/5 asymmetric, 4:3 plate + 2 real-data chips, header glass on scroll |
| Charts | none | §4.7 Recharts config (no gridlines except hairline, 2px line, 22 % area, 320ms morph, solid tooltip) |
| Machine cards | none | §4.6 structure + §5 imagery rules |

### 4.14 Design QA checklist (run before ship)

- [ ] Every text/background pair ≥ 4.5:1 (≥ 3:1 for ≥ 24px or ≥ 19px bold, and for UI graphics) measured against the **actual** backdrop, including text over photos/gradients (sample the lightest/darkest pixel behind it).
- [ ] No `#B58A4A` text < 24px on light; no `#D9B66F` text on light; no `#788596` text < 18px; focus ring visible on both themes (royal on light, champagne on dark).
- [ ] Gold coverage eyeballed ≤ 8 % per viewport; one filled gold CTA per section; `.glass-gold` ≤ 1 per viewport.
- [ ] No nested `backdrop-filter`; none on table wrappers, `main`, `body`, bottom-nav ancestors; no `transform`/`filter`/`perspective`/`contain`/transform-ending animation on bottom-nav ancestors.
- [ ] Amounts: `tabular-nums`, U+2212, consistent decimals, currency once (header or KPI label), compact only on overview, no gold on amounts, estimated figures labelled + linked to risk disclosure.
- [ ] Status pills: dot + text, mapped through `statusTone`/`TONE_CLASSES`; warning items use `#94620D` text (+ triangle when `verification_required`).
- [ ] Charts: zero-baselined bars, hairline gridline only, period tabs, solid tooltip, estimated series dashed and labelled, empty/loading/error states present, no animation on first dashboard paint.
- [ ] Tables at 360px and 768px: no page-level horizontal scroll; row actions reachable (44px); totals strip collapses; mobile card list works; all four states reviewed.
- [ ] Bottom nav: last card, last pagination control and last CTA fully visible above the bar; tested at `env(safe-area-inset-bottom)` = 0 and 34px on 360×800 and 375×667; `aria-current="page"`; labels not truncated at 320px.
- [ ] `prefers-reduced-motion`: no loops, no counters, no reveal offsets, content visible at t=0; JS guards present.
- [ ] Truth: no fabricated stats, testimonials, urgency or logos; every projected number says Estimated/Projected with variance note; hero trust items are real product facts.
- [ ] Imagery: stock credits recorded; no third-party logos (GIGABYTE / ZOTAC / GeForce) visible in shipped crops; machine listing plates are clearly illustrative SVG/CSS or real licensed photos; original masters kept in `assets/`.

---

## 5. Machine imagery direction

Because image generation is unavailable (invalid provider credential), this is the shot brief for stock/licensed photography **and** the art direction for CSS/SVG illustrative plates. `docs/BUILD_PLAN.md` §1.6 allows "clearly illustrative plates" — SVG plates are the recommended primary for the catalogue; photography is for brand surfaces and atmosphere.

1. **Product truth — ASIC miners, not gaming GPUs.** MineCore's catalogue is organised by algorithm and cooling (`MACHINE_CATEGORIES` in `lib/constants.ts`): SHA-256, Scrypt, kHeavyHash, Etchash, Hydro, Immersion. Machine listing media must depict hosted ASIC hardware. GPU photographs (stock S04–S06) are **atmosphere only** — never the photo on a machine listing card, and never captioned as a specific catalog machine unless it truly is that machine.
2. **Class reference details to draw on.** Air-cooled ASIC: boxy aluminium chassis, perforated front grille, two fan intakes, small status LEDs. Hydro: "industrial aluminum chassis and the transparent, ribbed coolant tubes connected to the rear intake and outlet manifolds" (Simple Mining, R48); Bitmain's S21 XP Hyd is 339 × 173 × 207 mm, 13.8 kg, DN10 coolant fittings, 380–415 V three-phase, inlet water 20–50 °C, 8–10 L/min, ≤ 3.5 bar (R47) — use as drawing reference for proportions and tube routing, **not** as MineCore offer data unless the row in `mining_machines` says so. Immersion: ASIC board submerged in a drawer of mineral oil with pipework and rising warm oil (CoinDesk R49, Axios R50 — editorial reference only, never reuse those photos). Blocktrainer (R51) confirms three cooling variants per generation: air, Hydro, IMM.
3. **Framing.** 3/4 front view, slightly below eye level, 50–85 mm-equivalent compression; machine fills 70–80 % of a 4:3 or 16:10 frame; leave 20 % calm negative space (navy on dark plates, `#F5F7FA` on light) for a chip or label; no top-down flatlays, no floating hardware, no exploded views, no hands touching live hardware.
4. **Lighting & palette.** One cool steel/azure key-rim light (`#2E6CA3` / `#3F8FD4` feel) from behind or the side, one warm gold practical accent (`#D9B66F`) as bokeh or rim fill, deep navy (`#091B2E`) shadows. No RGB rainbow fans, no saturated cyan clipping, no neon green, no lens flares across the subject. If a stock photo is graded, the end state should look like it was shot in a `#091B2E` room with gold practicals.
5. **Grade pipeline (PhotoCraft or ffmpeg), for dark editorial plates.** Desaturate non-blue hues; push shadows toward `#091B2E` / `#050F1C`; cap highlights ≤ 92 % luma; add gold warmth only in bokeh/rim areas (`ColorBalance` highlights toward `#D9B66F` at 10–18 %); grain 2–3 %; vignette 25–35 %; finish with a bottom gradient overlay to `#091B2E` so chips/labels sit on ≥ 7:1 contrast. Light catalogue plates: neutral white balance, background `#F5F7FA`, no heavy grade.
6. **CSS/SVG illustrative plates (primary for missing ASIC photography).** Isometric 3/4 line-art of the machine class, 1600 × 1000 viewBox (16:10): 1.5 px strokes `#102A46` on `#F5F7FA` with one `#B58A4A` accent element per class (fan blades = air · ribbed coolant tubes = Hydro · tank drawer with coolant line = Immersion · hash ribbon for algorithm families), 24 px grid, soft 8–12 % `#102A46` fills for depth, category pill rendered in HTML over the plate. Dark variant: strokes `rgba(217,182,111,.55)` on `#091B2E` with `rgba(63,143,212,.35)` secondary lines. Static — no looping animation; a one-shot `fadeIn`/draw-in on reveal is allowed (`motion-safe` only). Same viewBox, stroke weight, corner language and one accent per cooling class across the whole set so the catalogue reads as one system.
7. **Do not use.** Neon "cyber mining farm" renders, glowing golden bitcoins or coin-stack 3D art, hexagon "blockchain" mesh backgrounds, hooded figures in front of screens, garbled AI text on hardware, rainbow RGB gaming rigs, dramatic server-corridor renders with lens flares, watermarked previews, or any photo where a third-party brand mark (GIGABYTE, ZOTAC, GeForce RTX, etc.) is legible in the shipped crop.
8. **Shot list (for when generation returns or a photographer is briefed).** (a) hero wide: dark data-centre aisle, racks receding, cool blue key + warm gold practical, 4:3 master ≥ 2400px; (b) Hydro ASIC close-up with ribbed transparent tubes, 4:3; (c) immersion tank drawer, 4:3; (d) air-cooled ASIC 3/4, 16:10; (e) tight rack-detail abstract, 16:10 for auth/CTA bands; (f) abstract gold-in-blue bokeh texture, 16:9 for CTA band. Each file logged with creator, licence, source URL, crop boxes in README credits; originals in `ops/assets-src/`, graded masters in `public/` or `assets/`.

---

## Stock imagery candidates

**Result: 9 licence-safe candidates found, 6 primary + 3 alternates, every direct CDN URL verified HTTP 200.** All are on **Pexels** under the **Pexels License**. Pexels' HTML pages (photo pages and `pexels.com/license`) return **HTTP 403** to automated fetch from this network, so photographer names, dimensions, dates and the "License: Free" badge were read from the search index on 20 Dec 2026; **every CDN URL below was requested with `curl.exe` and returned `200 image/jpeg`** at `?auto=compress&cs=tinysrgb&w=1600`, at `w=2400`, and at full resolution with no query string (HTTP Range `0-0`). Visual notes come from 17 candidate thumbnails downloaded to a temp folder and inspected (18 downloaded, 17 reviewed) — the temp copies were not committed.

### Summary table

| ID | Slot | Photographer (Pexels handle) | Pexels photo ID | Direct CDN URL (HTTP 200 verified 20 Dec 2026) |
|---|---|---|---|---|
| S01 | **Data-centre hero** (primary) | panumas nikhomkhai (`@cookiecutter`) | 17489153 | `https://images.pexels.com/photos/17489153/pexels-photo-17489153.jpeg?auto=compress&cs=tinysrgb&w=2400` |
| S02 | Data-centre with right-side negative space (hero overlay variant) | panumas nikhomkhai (`@cookiecutter`) | 37730211 | `https://images.pexels.com/photos/37730211/pexels-photo-37730211.jpeg?auto=compress&cs=tinysrgb&w=2400` |
| S03 | Data-centre rows, straight-on (facility card / CTA band) | panumas nikhomkhai (`@cookiecutter`) | 17489160 | `https://images.pexels.com/photos/17489160/pexels-photo-17489160.jpeg?auto=compress&cs=tinysrgb&w=2400` |
| S04 | **Mining-hardware close-up, landscape** (primary hardware plate) | KyoRa Kee (`@kyora-kee-1424366`) | 36644343 | `https://images.pexels.com/photos/36644343/pexels-photo-36644343.jpeg?auto=compress&cs=tinysrgb&w=2400` |
| S05 | Mining-rig close-up, portrait (mobile crop / hardware band) | panumas nikhomkhai (`@cookiecutter`) | 1148820 | `https://images.pexels.com/photos/1148820/pexels-photo-1148820.jpeg?auto=compress&cs=tinysrgb&w=2400` |
| S06 | GPU close-up, portrait (alternate) | Prince Soumya (`@learnersoumya`) | 34590948 | `https://images.pexels.com/photos/34590948/pexels-photo-34590948.jpeg?auto=compress&cs=tinysrgb&w=2400` |
| S07 | **Abstract blue-gold bokeh on black** (primary texture) | freestocks | 747784 | `https://images.pexels.com/photos/747784/pexels-photo-747784.jpeg?auto=compress&cs=tinysrgb&w=2400` |
| S08 | Gold + lavender bokeh (bright texture, overlay required) | Rob N (`@wildrob`) | 35960986 | `https://images.pexels.com/photos/35960986/pexels-photo-35960986.jpeg?auto=compress&cs=tinysrgb&w=2400` |
| S09 | Gold "particles" bokeh (alternate texture) | njeromin | 19562593 | `https://images.pexels.com/photos/19562593/pexels-photo-19562593.jpeg?auto=compress&cs=tinysrgb&w=2400` |

### Candidate details

**S01 · Data-centre hero — panumas nikhomkhai (`@cookiecutter`) · Pexels ID 17489153**
- Source page: https://www.pexels.com/photo/light-on-computer-17489153 (title "Light on Computer"; description "Detailed view of server racks with glowing lights in a data center environment.")
- Direct URL (2400px): `https://images.pexels.com/photos/17489153/pexels-photo-17489153.jpeg?auto=compress&cs=tinysrgb&w=2400` · original: `https://images.pexels.com/photos/17489153/pexels-photo-17489153.jpeg`
- Original size: 4256 × 2832 (3:2) · Nikon D700, 85mm, f/5.6, 1s, ISO 200 · published 5 Jul 2023 · ~7.4K downloads / 703.8K views on the page snippet.
- What was seen: tightly packed row of rack-mounted servers in saturated royal-blue light; one vivid green status LED and a flat blue server face right of centre; dark top edge and deep blue shadows. Reads "infrastructure", not "gaming PC".
- Use: hero photo plate (4:3 crop from the centre-left) or full-bleed background under `.bg-liquid-dark`-style overlay for the hero/CTA band. Grade toward `#091B2E`, keep the green LED as the only non-blue accent (or desaturate it).
- Licence: Pexels License — free for commercial use, no attribution required, modification allowed (see licence note below). Credit suggested: "Photo by panumas nikhomkhai on Pexels".

**S02 · Data-centre with right-side negative space — panumas nikhomkhai (`@cookiecutter`) · Pexels ID 37730211**
- Source page: https://www.pexels.com/photo/close-up-of-a-blue-server-rack-in-datacenter-37730211/ ("Modern server rack with blue lighting in a secure data center environment", indexed 23 May 2026; download filename `pexels-cookiecutter-37730211.jpg`).
- Direct URL (2400px): `https://images.pexels.com/photos/37730211/pexels-photo-37730211.jpeg?auto=compress&cs=tinysrgb&w=2400` · original without query string.
- What was seen: perforated server front panel on the left half lit electric blue with a teardrop cut-out, the right half falling off into near-black navy. Landscape.
- Use: the best candidate for a **full-bleed dark section with copy or chips on the right** (hero backdrop on wide screens, CTA band). Darken the right side another 20–30 % with a `linear-gradient(90deg, rgba(5,15,28,.15), rgba(5,15,28,.85))` and place chips/eyebrow there.
- Licence: Pexels License.

**S03 · Data-centre rows, straight-on — panumas nikhomkhai (`@cookiecutter`) · Pexels ID 17489160**
- Source page: https://www.pexels.com/photo/box-server-illuminated-on-blue-17489160/ ("Box Server Illuminated on Blue"; description "Detailed image of illuminated server racks showcasing modern technology infrastructure.")
- Direct URL (2400px): `https://images.pexels.com/photos/17489160/pexels-photo-17489160.jpeg?auto=compress&cs=tinysrgb&w=2400`
- Original size: 6016 × 4016 (3:2).
- What was seen: six server bays seen straight on, symmetric, saturated blue, small green LEDs, dark right third.
- Use: "How it works" facility card, About page, auth brand panel background (with 70–85 % navy overlay). Same shoot as S01/S02 → palette-consistent set.
- Licence: Pexels License.

**S04 · Mining-hardware close-up, landscape — KyoRa Kee (`@kyora-kee-1424366`) · Pexels ID 36644343**
- Source page: https://www.pexels.com/photo/high-performance-graphics-card-with-led-lights-36644343 ("High-Performance Graphics Card with LED Lights"; description "Close-up of a high-performance graphics card with decorative LED lights in the background.")
- Direct URL (2400px): `https://images.pexels.com/photos/36644343/pexels-photo-36644343.jpeg?auto=compress&cs=tinysrgb&w=2400`
- Original size: 6240 × 4160 (3:2) · Fujifilm X-S20, 56mm, f/2.0, 1/50s, ISO 1000 · created 27 Jan 2026, published 20 Mar 2026 · ~71 downloads / 15.6K views.
- What was seen: a large two-fan silver/grey graphics card resting on a dark wooden surface, warm **gold bokeh** lights behind it, shallow depth of field, dark background. Dominant colours reported by the page: `#372925 #66574b #96897f #d5c7bc`.
- Use: **best hardware atmosphere shot for MineCore** — landscape, dark, warm gold bokeh matches champagne accents. Use for the auth brand panel, a mid-page hardware band, or the About page. The tiny "GEFORCE RTX" marking on the fan hub should be darkened/removed in grading (or cropped). **Not** a listing photo for an ASIC machine (see §5.1).
- Licence: Pexels License. Pexels' own guidance: depicted trademarks/logos may still be protected — don't imply endorsement (help article 360042295214, updated 18 Dec 2026).

**S05 · Mining-rig close-up, portrait — panumas nikhomkhai (`@cookiecutter`) · Pexels ID 1148820**
- Source page: https://www.pexels.com/photo/close-up-photo-of-mining-rig-1148820/ ("Close Up Photo of Mining Rig"; download filename `pexels-cookiecutter-1148820.jpg`)
- Direct URL (2400px): `https://images.pexels.com/photos/1148820/pexels-photo-1148820.jpeg?auto=compress&cs=tinysrgb&w=2400`
- Original: portrait (2:3) · Nikon D600, 35mm, f/1.4 · published 12 Jun 2018 · ~282.1K downloads / 45.8M views / 1.3K likes on the page snippet.
- What was seen: top-down close-up of a dual-fan graphics card with orange blade accents, lying on dark maroon fabric; a large **"GIGABYTE"** wordmark on the fan hub. Dark, moody, high traffic.
- Use: portrait/mobile crop of a hardware band, or a background inside a narrow column. Because the GIGABYTE mark is prominent: crop or blur the hub, or use only as a blurred background at ≤ 35 % under an overlay. Never present it as MineCore hardware.
- Licence: Pexels License + trademark caveat (third-party brand mark visible).

**S06 · GPU close-up, portrait — Prince Soumya (`@learnersoumya`) · Pexels ID 34590948**
- Source page: https://www.pexels.com/photo/close-up-of-a-graphic-card-with-cooling-fans-34590948 ("Close-up of a Graphic Card with Cooling Fans"; description "Detailed close-up of a black and orange graphic card with cooling fans.")
- Direct URL (2400px): `https://images.pexels.com/photos/34590948/pexels-photo-34590948.jpeg?auto=compress&cs=tinysrgb&w=2400`
- Original size: 2952 × 3943 (3:4) · Pixel 6a, 4.38mm, f/1.7, 1/35s, ISO 296 · 4 Nov 2025 · ~298 downloads / 61.5K views — the **highest-resolution portrait** option of the GPU group.
- What was seen: pale silver two-fan card standing on a dark wooden table with warm bokeh behind; small "ZOTAC" marking on the fan hub. Colour list `#101416 #384144 #666e73 #8c5636 #b4bdc3`.
- Use: alternate to S05 where the GIGABYTE mark feels too prominent; same rules (grade/retouch the hub, atmosphere only).
- Licence: Pexels License + trademark caveat.

**S07 · Abstract blue-gold bokeh on black — freestocks · Pexels ID 747784**
- Source page: https://www.pexels.com/photo/macro-shot-of-yellow-and-blue-lights-747784/ ("Macro Shot of Yellow and Blue Lights"; description "Vibrant blue and gold bokeh lights create a stunning abstract pattern on a black background."; download filename `pexels-freestocks-747784.jpg`)
- Direct URL (2400px): `https://images.pexels.com/photos/747784/pexels-photo-747784.jpeg?auto=compress&cs=tinysrgb&w=2400`
- What was seen: crisp discs of blue and gold bokeh scattered over pure black, diagonal flow from upper right to lower left; real black background so it blends into `#091B2E` with almost no seam.
- Use: **primary abstract texture** — CTA band and footer background under a navy overlay, or a 15–30 % opacity layer on the dark hero behind the plate. Palette maps directly to royal/steel + gold/champagne.
- Licence: Pexels License.

**S08 · Gold + lavender bokeh — Rob N (`@wildrob`) · Pexels ID 35960986**
- Source page: https://www.pexels.com/photo/abstract-bokeh-lights-in-golden-and-blue-hues-35960986 ("Abstract Bokeh Lights in Golden and Blue Hues"; description "Vibrant bokeh with golden and blue tones in an abstract pattern, ideal for a festive background.")
- Direct URL (2400px): `https://images.pexels.com/photos/35960986/pexels-photo-35960986.jpeg?auto=compress&cs=tinysrgb&w=2400`
- Original size: 5280 × 3520 (3:2) · Canon EOS RP, 200mm, f/2.8, ISO 400 · 1 Feb 2026 · 118 downloads / 62.7K views. Page colour list `#574c3e #827a9c #a9abeb #bc954b #efc768`.
- What was seen: dense golden bokeh with lavender-blue discs at the edges and a bright band across the top — **much brighter than S07**, not on black.
- Use: gold "particle" texture only inside a masked corner or under a strong navy overlay (70–85 % `#091B2E`), or blended with `mix-blend-mode: overlay` at ≤ 25 % on dark cards. Do not place it behind text at full strength (gold bokeh is near-white in places).
- Licence: Pexels License.

**S09 · Gold bokeh "particles" — njeromin · Pexels ID 19562593**
- Source page: https://www.pexels.com/photo/a-close-up-of-a-blurry-bokeh-of-lights-19562593 ("A close up of a blurry bokeh of lights")
- Direct URL (2400px): `https://images.pexels.com/photos/19562593/pexels-photo-19562593.jpeg?auto=compress&cs=tinysrgb&w=2400`
- Original: Canon EOS 2000D · published 20 Dec 2023.
- What was seen: a cloud of overlapping warm-gold bokeh discs with a handful of blue/violet discs, filling the frame; mid-brightness, warm overall.
- Use: alternate gold-particle texture for the closing CTA band or a `.glass-gold` card backdrop at 15–25 % under a navy fill. Needs the same navy overlay as S08.
- Licence: Pexels License.

### Licence note (applies to S01–S09)

- **Licence:** Pexels License — https://www.pexels.com/license/. Each photo page indexed shows **"License: Free"** linking to that page.
- **Allowed** (Pexels licence page + help centre, captured via search index 20 Dec 2026): free for commercial and non-commercial use on websites, apps, ads and campaigns; **attribution not required** (welcome); **modification allowed** (crop, grade, composite).
- **Not allowed:** selling unaltered copies (posters/prints/merch without significant creative change); implying endorsement by the people or brands depicted; using the content as part of a trade mark, logo, business name or service mark; redistributing on other stock/wallpaper platforms. Pexels help article *"Can I use the photos and videos for a commercial project?"* (updated 18 Dec 2026) adds: **"depicted content like trademarks, logos, or brands may still be protected… You shouldn't imply that the depicted person, brand, trademark, or copyright holder… is endorsing or taking part in your product."**
- **Practical consequence for MineCore:** S04–S06 show third-party GPU brand marks (GeForce RTX, GIGABYTE, ZOTAC). Use them as graded atmosphere only, retouch/crop the hub markings before ship, never caption them as MineCore inventory, never place a logo lockup over the logo. S01–S03 and S07–S09 carry no visible brand marks.
- **Verification caveat:** `pexels.com` HTML (photo pages and the licence page) returns **HTTP 403** to automated requests from this network. Photographer, dimensions and licence badge were taken from the search index on 20 Dec 2026; the licence text should be re-read once in a normal browser before launch. The **image CDN** (`images.pexels.com`) was directly verified.

### How the candidates map to MineCore surfaces

| MineCore surface | First choice | Alternate | Treatment |
|---|---|---|---|
| Landing hero — right plate (4:3) | S01 | S02 (crop left half) | Grade to `#091B2E`; bottom gradient to `#091B2E`; chips overlap; `filter: saturate(.9) contrast(1.05)` |
| Landing hero — full-bleed backdrop (wide) | S02 | S01 + `linear-gradient(90deg, rgba(5,15,28,.2), rgba(5,15,28,.88))` | 60–75 % navy overlay; never under body copy without the overlay |
| CTA band / footer texture | S07 | S08, S09 | `background-color:#091B2E; background-image: linear-gradient(rgba(9,27,46,.72), rgba(9,27,46,.88)), url(…)` |
| Auth brand panel | S04 or S03 | S07 | Image + 70–85 % navy overlay + risk note |
| "How it works" facility card | S03 | S01 | 16:10 crop, `.glass-dark` frame or plain rounded 22 |
| Hardware/atmosphere band (About / mid-page) | S04 | S05 (mobile portrait) | Grade; retouch fan-hub logo |
| Machine listing cards | **SVG illustrative plates (§5.6)** — no stock | — | Stock GPUs are not ASIC miners (§5.1) |
| Wallet hero card backdrop (dark) | none — use `.bg-mesh-gold` | S07 at 12–18 % | Keep data legible; never behind figures |

### Download & verification recipe

```powershell
# 2400 px web master (verified 200 image/jpeg for all 9)
curl.exe -L -o "public/stock/dc-racks-17489153.jpg" "https://images.pexels.com/photos/17489153/pexels-photo-17489153.jpeg?auto=compress&cs=tinysrgb&w=2400"
# original resolution (drop the query string) — e.g. 4256×2832 for 17489153
curl.exe -L -o "ops/assets-src/17489153-original.jpg" "https://images.pexels.com/photos/17489153/pexels-photo-17489153.jpeg"
# status-only check
curl.exe -s -o NUL -w "%{http_code} %{content_type} %{size_download}`n" "https://images.pexels.com/photos/17489153/pexels-photo-17489153.jpeg?auto=compress&cs=tinysrgb&w=2400"
```

Record in README credits: `Photo by <Photographer> on Pexels` + source page URL (optional under the licence, recommended). Keep originals in `ops/assets-src/` (outside `public/`) and ship graded crops only.

### Grading overlay snippets

```css
/* dark photo plate: navy wash + bottom fade for chips (S01–S06) */
.stock-plate { position: relative; overflow: hidden; border-radius: var(--radius-card-lg); background: #091b2e; }
.stock-plate > img { width: 100%; height: 100%; object-fit: cover; display: block; }
.stock-plate::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background:
    linear-gradient(180deg, rgba(9,27,46,.20) 0%, rgba(9,27,46,.38) 55%, rgba(5,15,28,.88) 100%),
    linear-gradient(90deg, rgba(16,42,70,.28), transparent 55%);
}

/* bokeh texture band (S07–S09) */
.band-bokeh {
  background-color: #091b2e;
  background-image:
    linear-gradient(180deg, rgba(9,27,46,.70), rgba(5,15,28,.90)),
    url("/stock/bokeh-747784.jpg");
  background-size: cover; background-position: center;
}
```

### Evaluated and not used

| Candidate | Why not |
|---|---|
| Unsplash `iZe21DzHnUg` — Winston Chen, "Close-up of server cooling fans in a vibrant data center" (free HD per index) | Page fetch returns 401 from this network; CDN URL not verified here — can be substituted for the data-centre slot after a manual check in a browser |
| Unsplash+ `--yyZwIVuwOA` "Mining Farm Interior… Neon Lighting" | Paid Unsplash+ licence and neon look off-brand (§5.7) |
| CoinDesk immersion-farm photos (Eliza Gkritsi, R49) and Axios photo (Brady Dale, R50) | Editorial copyright — reference only, never reused |
| Apexto S21 XP Hydro studio product shot (R52); Bitmain press renders | Vendor assets, rights not licensed for reuse |
| Pexels 33049092 (blue streaks on white), 5506217 (purple ink on white), 6563056 (light blue/gold paint texture), 37635304 (woven gold-blue foil) | Checked and downloaded: all bright/light or off-palette; rejected for a navy-first design |
| Pixabay 2648005 "Graphics cards in a crypto mining rig" | Pixabay Content License, page not verified from this network; no advantage over S04–S06 |

### If stock is not used: CSS/SVG-rendered hardware art (recommended for the catalogue regardless)

No free, licence-safe **ASIC miner product photography** was verifiable (vendor shots are rights-restricted; immersion-farm photos are editorial). For machine listing cards the recommended route is therefore the **SVG illustrative plate** in §5.6 — allowed by `BUILD_PLAN.md` §1.6 ("clearly illustrative plates"), consistent across the six `MACHINE_CATEGORIES`, sharp at any density, themeable to light/dark, and zero licence risk. Stock photos cover the human/brand surfaces (hero, bands, auth, CTA). If the image-generation tool is restored, use the §5 shot list (items a–f) as the prompt/brief base and keep the same navy + gold lighting rules.

---

## 6. Do-not-copy & truth rules

- **No trade dress copying.** Quiqx Pay, Sanad/Laser Fintech, Robinhood, Revolut, Mercury, Aera/Aether concepts are references for *craft patterns only* (colour roles, spacing, motion timings, table structure). Do not reproduce their page layouts, logos, card art, typography lockups or distinctive compositions. Never use Robin Neon, Mercury indigo `#5266EB`, Quiqx Navy `#12334D` or Sanad Gold `#C5A059` as MineCore tokens — brand hexes come only from `BUILD_PLAN.md` §1.5.
- **No invented numbers.** Every statistic, counter, badge count, uptime, payout or hashrate shown on marketing or in demo UI must come from a real database row, a real product fact, or a clearly labelled demo dataset. If the hero trust row has no verified figures, use qualitative true facts or drop the row — **do not animate a made-up number**.
- **No invented social proof.** No testimonials, logos of customers, "trusted by N users", awards or press mentions unless they are real and documented.
- **Honest projections.** Every estimated/projected output is labelled "Estimated"/"Projected", shows a named baseline and variance note, and links to `/legal/mining-risk-disclosure` (`BUILD_PLAN.md` §1.4). Estimated chart series are dashed and labelled. No "profit calculator" language implying certainty.
- **No fake UI.** Charts and figures in docs use real accrual/ledger data or the seeded demo dataset, labelled as demo where applicable.
- **Stock discipline.** Record creator, source URL and licence for every photo shipped; retouch third-party logos out of crops (S04–S06); no editorial images (R49/R50); no vendor assets without a licence (R52); no AI/stock image presented as an actual MineCore facility or machine unless it truly depicts one.
- **Copy voice.** Sentence case, plain verbs, no hype superlatives, no urgency ("only 2 left!") unless it reflects real availability from the database; one CTA per section.

---

## 7. Blockers & access notes

1. **Image generation tool unavailable** — provider credential invalid. Worked around with verified stock candidates (this section) and the SVG/CSS illustrative-plate direction (§5.6). Not blocking the design start.
2. **Unsplash** page fetch returned HTTP 401; **Behance** 403; **Pinterest** returned title/snippet only; **pexels.com HTML** (photo pages and licence page) 403 to automated fetch — CDN (`images.pexels.com`) reachable and verified. Sources obtained via search index are marked **S** in §1 and their claims kept to what the snippet actually showed.
3. **Brand system landed mid-research** (`docs/BUILD_PLAN.md` §1.5, §2 and `app/globals.css` appeared while this doc was being compiled). This document was reconciled to the supplied palette, fonts and "light app + dark brand surfaces" direction; the original dark-canvas / Instrument Serif direction was dropped (recorded in §2/§3 for the record only).
4. **No licence-safe ASIC product photography** found on Pexels/Unsplash index — machine cards should use SVG illustrative plates until generation returns or a photographer is briefed.
5. **Shipped `app/globals.css` issues observed (not edited — docs-only scope):** focus ring champagne on light = 1.93:1 (§4.1.2); `--color-muted` used as small text fails AA on light; `.stagger > *` `animation-fill-mode: both` leaves a transform that traps fixed descendants if used as a bottom-nav ancestor (§4.10); ten infinite keyframes need trimming (§4.11). All addressed as recommendations in §4.
6. **Source note (R37):** the Caylent `tufte-data-viz` skill file was read for its values but its exact GitHub URL was not captured in this session; its figures (gridlines, line weights, sparkline size) were cross-checked against R35/R36.

---

## 8. Queries run

**Web searches (20–21 Dec 2026):**

1. `Behance fintech dashboard dark navy gold UI 2026`
2. `Dribbble crypto wallet dashboard dark blue gold luxury`
3. `liquid glass UI 2026 Apple iOS 26 glassmorphism blur spec`
4. `Mercury banking dashboard design review dark mode typography tables`
5. `Robinhood Gold design luxury dark UI gold accents`
6. `Kraken Institutional OR Coinbase Prime OR Binance VIP navy gold branding`
7. `Awwwards fintech website dark blue gold luxury 2026`
8. `Pinterest navy blue and gold luxury fintech app UI`
9. `Antminer S21 XP Hydro product photography mining farm immersion cooling`
10. `Revolut Metal card design dark UI gold platinum`
11. `floating glass bottom tab bar mobile finance app 2026 safe area spec`
12. `admin dashboard data table design best practices 2026`
13. `fintech dashboard KPI card design tabular numerals smaller cents`
14. `luxury fintech typography pairing serif display grotesque sans monospace 2026`
15. `unsplash bitcoin mining farm photo immersion cooling data center asic miner`
16. `dashboard chart design 2026 gradient area chart sparkline no gridlines`
17. `fintech UI micro-interactions 2026 motion spec count-up duration easing`
18. `"midnight navy" "sand gold" OR champagne gold glassmorphism fintech brand identity Behance 2026`
19. `behance crypto mining platform premium hashpower marketplace UI`
20. `pexels dark data center server room blue lights photo`
21. `pexels crypto mining rig graphics card close-up photo`
22. `pexels blue gold abstract background particles bokeh photo`
23. Stock metadata look-ups (20 Dec 2026): `pexels 17489153 panumas nikhomkhai server rack` · `pexels 36644343 "High-Performance Graphics Card with LED Lights" KyoRa Kee` · `pexels 747784 freestocks "blue and gold bokeh"` · `pexels 34590948 "Close-up of a Graphic Card with Cooling Fans" Prince Soumya` · `Pexels license "free to use" attribution not required modify photos commercial rules`

**Verification commands (shell, 20 Dec 2026):**

- `curl.exe` status check on 19 candidate Pexels CDN URLs at `?auto=compress&cs=tinysrgb&w=1600` → all `200 image/jpeg`.
- `curl.exe` status check on the 9 final URLs at `w=2400` → all `200 image/jpeg` (262–666 KB).
- `curl.exe -r 0-0` on the 9 original (no-query) URLs → all `200 image/jpeg`.
- 18 thumbnails at `w=700` downloaded to `%TEMP%\opencode\minecore-stock\`; 17 inspected visually: 17489153, 17489156, 17489157, 17489160, 17489163, 37605913, 37730211, 1148820, 34590948, 36644343, 35960986, 747784, 19562593, 33049092, 5506217, 6563056, 37635304 (17323801 downloaded but not reviewed; temp copies not committed).
- Contrast ratios computed with a Node luminance script against the shipped hex values (§4.1.2).

