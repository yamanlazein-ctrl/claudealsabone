# Al-Sabouni Digital Archive — Whole-Page Design System (`DESIGN.md`)

## 1. Whole-Page Creative Direction

Al-Sabouni (`الأرشيف الرقمي للشيخ محمد علي الصابوني`) is an Arabic RTL scholarly archive built as **one continuous visual and interactive composition**, rather than isolated sections stitched together. Its editorial voice combines quiet museum permanence, luminous reading surfaces for jurisprudence, focused dark listening/cinema rooms for audio and video, and warm archival restraint throughout.

Original assets preserved intact: `public/images/portrait.webp`, `public/images/mosque.webp`, `public/images/about-archive.webp`, `public/images/library.webp`, `public/images/logo.webp`, and `public/images/kaaba.jpg` (Adli Wahid, CC BY-SA 4.0).

---

## 2. Whole-Page Color & Surface Cadence

Every section sits within one strict warm-charcoal / obsidian / warm-milk / parchment / muted-gold family. **No two neighbouring sections share the same background surface or atmosphere**, and every boundary uses an intentional multi-stop gradient or scroll-scrubbed luminance bridge.

| # | Section | CSS Token | Hex / Surface | Role & Rationale |
| --- | --- | --- | --- | --- |
| 1 | **Hero** (`#hero`) | `--surface-hero` | `#11100e` + archival mosque & chandelier lighting | Welcoming warm ink atmosphere anchoring Sheikh portrait and archive search |
| 2 | **About** (`#about`) | `--surface-about` | `#181612` + subtle top-right warm gold radial wash (`5.5%`) | Elevated warm obsidian-espresso lifts biographical prose and archival video out of Hero |
| 3 | **Scientific Library** (`#library`) | `--surface-library` | `#11100e` + blurred wooden library backdrop & 3D volumes | Deep dark timber-ink stage giving colored book spines rich contrast |
| 4 | **Fatwas** (`#fatwas`) | `--surface-fatwas` | `#f5f3ed` + centered warm paper radial lift | High-luminance "Warm Milk" reading room breaking the dark stretch for long-form jurisprudence |
| 5 | **Audio Library** (`#audio`) | `--surface-audio` | `#100f0d` + subtle bronze studio spotlight (`5%`) | Focused dark listening studio with warm charcoal tone, distinct from pure cinema black |
| 6 | **Video Library** (`#video`) | `--surface-video` | `#060605` + top gradient bridge from `--surface-audio` | Deep cinema obsidian optimizing contrast for 16:9 video frames and playback controls |
| 7 | **Digital Index** (`#digital-index`) | `--surface-index` | `#eee9de` + soft parchment radial highlight | Tactile warm parchment surface. Each row reveals its image horizontally from the right as it is scrolled |
| 8 | **Contact** (`#contact`) | `--surface-contact` | `#0d0c0a` beneath the full-bleed Kaaba photograph | Full-bleed Kaaba plate, editorial headline, and a dialog for the contact form |
| 9 | **Footer** (`footer`) | `--surface-footer` | Gradient `#0d0c0a` → `#050504` | Quiet obsidian architectural conclusion with subtle oversized faded Arabic wordmark (`4.5%` ivory) |

### Core Palette Tokens (`src/styles/globals.css`)
- **Ink / Primary Dark:** `--ink: #11100e`
- **Ivory / Warm Milk:** `--ivory: #f5f3ed` (`--ivory-soft: 88%`, `--ivory-muted: 72%`)
- **Luminous Ivory (Display):** `--luminous: #faf8f2`
- **Brand Gold:** `--gold: #d2c26b` · **Soft Gold (Hover):** `--gold-soft: #e6d891` · **Deep Antique Gold (Light Surfaces):** `--gold-deep: #7c6520`
- **Hairlines:** `--line: rgb(245 243 237 / .13)` on dark · `rgb(17 16 14 / .10)` on light surfaces

---

## 3. Adaptive Frosted Glass Navigation

The floating scrolled navbar (`width: min(92%, 1140px)`, `height: 64px`, `border-radius: 999px`) uses lighter, high-clarity translucent glass and automatically adapts polarity over light sections:

- **Over Dark Sections (Hero, About, Library, Audio, Video, Contact):**
  - Background: `--nav-bg-scrolled: rgb(26 24 20 / .44)`
  - Backdrop: `--nav-blur: blur(18px) saturate(1.25)`
  - Border: `1px solid rgb(245 243 237 / .12)`
  - Links: `--ivory-soft`, active dot `--gold`, gold calligraphic logo.
- **Over Light Sections (Fatwas `.on-fatwas` & Digital Index `.on-index`):**
  - Background: `--nav-bg-scrolled-light: rgb(245 243 237 / .78)`
  - Border: `1px solid rgb(17 16 14 / .10)`
  - Links: `rgb(17 16 14 / .78)` (active `#11100e`, active dot `--gold-deep`)
  - Calligraphic logo: darkened via CSS filter (`brightness(0.44) contrast(1.24) saturate(1.15)`) into rich antique bronze so the brand mark remains crisp without swapping assets.

---

## 4. Unified Arabic Typography System

Zero phantom or unregistered font families exist anywhere in CSS. One self-hosted family, Thmanyah Sans, is exposed as `--font-thmanyah` and shared by `--font-display` and `--font-body`. Fallback: `Arial, sans-serif`. Available weights: 300, 400, 500, 700, and 900; weight 600 uses the Bold file.

- **Display Headings (`--font-display`):** `var(--font-thmanyah)` (weight `600`)
  - Hero `<h1>`: `clamp(54px, 5.2vw, 86px)` / `1.05`, with «الصابوني» in `--gold-soft`
  - Primary section `<h2>`: `clamp(38px, 4.6vw, 78px)` / `1.14–1.28`
  - Card & modal headings: `clamp(22px, 2.8vw, 42px)` / `1.2–1.35`
- **Body, Navigation & Controls (`--font-body`):** `var(--font-thmanyah)` (`400 / 500 / 600`)
  - Body baseline: `16px` / `1.6`
  - Long-form Arabic scholarly prose: `17–19px` / `1.85–1.95`
  - Metadata, labels, chips: `12.5–15px`
- **Arabic Typography Rules:**
  - **Zero `letter-spacing`** on Arabic text (prevents broken cursive letter joins).
  - Logical CSS properties (`margin-inline`, `padding-inline`, `inset-inline-start`) preserve clean RTL flow.
  - `font-variant-numeric: tabular-nums` and `<bdi dir="ltr">` wrap durations, phone numbers, and Latin credits.

---

## 5. Spacing, Radii, Elevation & Motion Language

- **Spacing Scale:** `--space-1` (`8px`), `--space-2` (`16px`), `--space-3` (`24px`), `--space-4` (`32px`), `--space-5` (`40px`), `--space-6` (`48px`), `--space-8` (`64px`).
- **Container Widths:** Wide editorial shell `min(91%, 1460px)` (Hero `min(89.2%, 1620px)`, Fatwas reading column `min(calc(100% - 48px), 1040px)`). Mobile gutters `16px` (`calc(100% - 32px)`).
- **Radii Tokens:** `--radius-sm: 10px`, `--radius-md: 16px`, `--radius-lg: 22px`, `--radius-pill: 999px`.
- **Single Icon Family:** Minimalist `1.6px` stroke inline SVG icons in `src/components/icons.tsx` (`aria-hidden="true"` on decorative glyphs).
- **Motion System:**
  - Single easing curve everywhere: `--ease-editorial: cubic-bezier(0.16, 1, 0.3, 1)`.
  - Micro-interactions: `240ms`; entrance reveals: `660–850ms` with `80ms` stagger.
  - Compositor-only properties (`transform`, `opacity`, `clip-path`).
  - Hero slogan typing rhythm slowed to a dignified editorial pace (`102ms` base + `36ms` word pause).
  - `@media (prefers-reduced-motion: reduce)` immediately shows resting states with zero parallax or reveal lag.

---

## 6. Interactive, Accessibility & Production Rules

- Single `<h1>` per page; semantic landmarks (`<header>`, `<main>`, `<section aria-labelledby>`, `<footer>`); skip-to-content link.
- Minimum `44×44px` touch targets for all buttons, nav triggers, audio/video controls, and form actions.
- Native `<dialog>` modals (`BookDetail`, `FatwaReader`, `VideoViewer`, `BiographySheet`, `ArchiveSearchDialog`) trap focus cleanly and restore focus on close.
- Zero visible demo, test, staging, placeholder, or environment-variable strings anywhere in the UI.
- Real interactive flows:
  - Hero search queries real Fatwas, Books, and Archive sections via `normalizeArabic` (`src/lib/arabic-search.ts`) and opens/navigates directly to clicked results.
  - Video Library hydrates seamlessly from `/api/videos` when YouTube credentials are configured, or presents the curated scholarly catalog with zero error banners when unconfigured.
  - Contact form posts to `POST /api/contact` with shared validation (`src/lib/contact.ts`), honeypot bot protection, per-IP rate limiting, loading/error states preserving user input, and optional server-side webhook forwarding.
