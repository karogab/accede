# ACCEDE — Design Strategy & Cursor Implementation Master Prompt

---

## SECTION 1 — BRAND & CREATIVE DIRECTION

### The direction: "Precision Trust" — futuristic fintech meets cryptographic transparency

Accede should not look like a game, a lottery, or a promotion. It should look like something between a **quant trading platform**, a **cryptographic verification tool**, and a **premium fintech product**. Think: the visual confidence of Stripe or Linear, the depth and motion sophistication of a modern data platform, and the precision language of a security/crypto product that proves things rather than promises them.

The core creative insight: **this product's entire value proposition is proof, not luck.** Commit-reveal hashing, verifiable fairness, exact numeric precision — these aren't compliance footnotes, they're the design's main character. Every casino and prize site leans on excitement and chance. Accede should lean on **certainty, precision, and verifiability**. That reframing is what prevents the "cheap casino" trap and is also what makes it feel genuinely differentiated.

### Why this fits the product

- The mechanic is a **number line problem** — closest guess wins. That's inherently mathematical, not emotional-random like a slot reel. The UI should treat it like a precision instrument (sliders, ranges, exact deltas, live math) rather than a scratch card.
- Commit-reveal hashing is a **cryptographic trust mechanism**. Visually foregrounding hashes, timestamps, and reveal proofs signals "audited system," not "trust us."
- Global eligibility, KYC, and regional rules mean the brand needs to read as **compliant infrastructure**, similar to how modern fintechs (Wise, Revolut, Mercury) present legal complexity as calm and structured rather than alarming.

### Emotional impression

The brand should feel like:
- **"This is engineered, not gambled."**
- **Calm confidence** — the interface never begs, flashes, or hypes.
- **Quiet exclusivity** — premium restraint, like a well-made instrument or a private trading terminal.
- **Global and serious** — could plausibly be a fintech unicorn's product page, not a regional promo site.

The feeling on landing should be closer to "I trust this enough to give it my ID" than "I want to spin this."

### Positioning the word "Accede"

"Accede" means to agree to, to enter into, to gain access/admittance. Conceptually position it as:

- **"Accede to today's challenge"** — a formal, deliberate act of entry, not an impulsive bet.
- The name implies **consent and access**, which pairs naturally with eligibility, KYC, and terms — the brand literally means "you have agreed and been admitted."
- Tagline direction: *"One number. Total transparency."* / *"Precision has a name."* / *"Access earned, not chanced."*
- The wordmark should feel like an **access credential** — think of it as the name printed on a keycard or a verified terminal login, not a game logo.

---

## SECTION 2 — VISUAL DESIGN SYSTEM

### Color system

Dark-first, with light-mode as a fully supported secondary mode (fintech products increasingly ship both; dark primary reinforces the "terminal/precision" feel).

**Primary palette (dark mode default):**
- `--bg-primary: #05070A` (near-black, slight blue undertone — not pure black, avoids "cheap casino black")
- `--bg-elevated: #0D1117` (cards, panels)
- `--bg-elevated-2: #131822` (nested surfaces, modals)
- `--border-subtle: #1E2530`
- `--border-strong: #2A3340`
- `--text-primary: #F4F6F8`
- `--text-secondary: #9AA4B2`
- `--text-tertiary: #5C6672`

**Signature accent — used surgically, never flooded:**
- `--accede: #ACCEDE` — the signature mint-cyan. This is the brand's single most valuable asset. Use it like a laser pointer: CTAs, active states, the logo, key data points (the winning number, the hash, live countdowns), success confirmations, focus rings.
- `--accede-dim: #7FA8A6` (muted variant for secondary emphasis, borders, disabled-but-visible states)
- `--accede-glow: rgba(172, 206, 222, 0.18)` (used only for soft glow/shadow, never as a fill)

**Supporting semantic colors (desaturated, not neon — this is what keeps it "fintech" not "casino"):**
- Success: `#5FD9A0` (muted green, not slot-machine green)
- Warning: `#E8B95F` (amber, not traffic-light yellow)
- Error/blocked: `#E86C6C` (muted red, never pure `#FF0000`)
- Info: `#7FA9E8` (cool blue, used for informational/legal callouts)

**Light mode:** `--bg-primary: #FAFBFC`, `--bg-elevated: #FFFFFF`, text inverted, `#ACCEDE` darkened slightly to `#5FA6A3` for AA contrast on CTAs, but the raw `#ACCEDE` is preserved for the logo and large decorative elements where contrast isn't a legibility concern.

**Rule of thumb:** 90% of any screen is near-black/near-white and grey. `#ACCEDE` should occupy roughly 3–5% of visual weight per screen, concentrated at the single most important element. This scarcity is what makes it feel premium rather than gimmicky.

### Typography system

- **Primary typeface (headlines, logo, numerals):** A geometric-humanist sans with slightly technical character — e.g. *Neue Montreal*, *General Sans*, *Inter Display*, or *Space Grotesk* for numeral-heavy contexts. Numerals should be tabular/monospaced-adjacent so guess numbers and countdowns don't jitter.
- **Secondary/body typeface:** *Inter* or *Suisse Int'l* — neutral, highly legible, built for long-form legal/rules content.
- **Numeric/data typeface (hashes, IDs, countdowns, guess deltas):** A monospace such as *JetBrains Mono* or *IBM Plex Mono* — this single choice does enormous work in making the product feel like a verifiable system rather than a game. Every hash, timestamp, salt, and number delta renders in mono.

**Scale (fluid, clamp-based):**
- Display: 56–96px, tight tracking (-2%), used only on hero/reveal moments
- H1: 40–56px
- H2: 28–36px
- H3: 20–24px
- Body: 16–18px
- Small/meta: 13–14px, mono for data

### Spacing system

8px base grid: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. Generous whitespace is a premium signal — resist the urge to fill space with decorative elements. Section padding on desktop: 96–160px vertical.

### Border radius

Restrained and consistent — this avoids the "bubbly game UI" look:
- Small elements (badges, chips, inputs): 8px
- Cards/panels: 16px
- Large hero containers/modals: 20–24px
- Buttons: 10–12px (not fully pill-shaped — pill buttons skew toward consumer-app-playful; a slightly rounded rectangle skews toward serious fintech)

### Shadows / glow / depth

No drop-shadows in the traditional sense — use **layered elevation via subtle borders + soft ambient glow**, which reads as more technical/premium:
- Cards: 1px `border-subtle` + very soft `box-shadow: 0 20px 60px rgba(0,0,0,0.35)`
- Active/focused elements: soft `#ACCEDE` glow at low opacity (`0 0 24px rgba(172,206,222,0.15)`), never a hard neon halo
- Depth is built primarily through **z-layering, blur (glassmorphic panels at low opacity), and grain/noise texture** on the background rather than heavy shadows — this is the "premium tech" visual language (see: Linear, Arc, Vercel).
- A very subtle animated gradient mesh or particle field in the hero background (dark navy → near-black, with faint `#ACCEDE` light bleeding from one corner) creates the "wow" without noise.

### Grid / layout system

- 12-column responsive grid, max content width 1280–1440px, generous side gutters (min 24px mobile, 80px+ desktop)
- Asymmetric hero layouts are encouraged (large numeral/hash visual on one side, copy on the other) — symmetry everywhere reads generic
- Consistent section rhythm: every major page follows Hero → Proof/Trust strip → Core mechanic/content → Secondary detail → Footer CTA

### Icon style

Thin-stroke (1.5px), geometric, monochrome by default, using `#ACCEDE` only for active/selected icon states. Use a single consistent icon set (Phosphor or Lucide, customized stroke weight) — never mix icon styles. Icons should feel like instrument/dashboard iconography (lock, shield, hash, clock, globe-check) rather than playful game icons (no dice, no coins, no confetti icons in the UI chrome — confetti is reserved for the one-time win-reveal animation only).

### Button style

- Primary: solid `#ACCEDE` background, near-black text (`#05070A`) for max contrast and to keep the accent color, not white-on-color, as the "loud" version
- Secondary: transparent with `border-strong`, text `text-primary`, hover reveals subtle `#ACCEDE` border glow
- Ghost/tertiary: text-only, underline-on-hover
- All buttons: 12px radius, medium weight label, letter-spacing +1%, subtle scale (1.0 → 1.02) and glow-intensify on hover, 150–200ms ease-out

### Card style

Elevated dark panels with 1px hairline borders, 16px radius, subtle top-edge highlight (a 1px lighter gradient line at the top of the card simulates studio lighting — a signature premium-tech detail). Data-heavy cards (guess history, hash reveal) use the mono typeface internally and a slightly darker inset background to feel like a "readout."

### Form input style

Flat dark fields, 1px `border-subtle`, 10px radius, generous 14–16px vertical padding. On focus: border transitions to `#ACCEDE` with soft glow, label micro-animates upward (floating label pattern). Numeric guess input is the hero form element of the whole product — treat it larger than a normal input, centered, with a live large-numeral display, subtle tick marks or a range indicator beneath it showing where the guess sits within the valid range.

### Motion / animation style

Physically-inspired, not bouncy: ease-out curves (`cubic-bezier(0.16, 1, 0.3, 1)`), 150–400ms for UI, up to 1200ms for hero/reveal cinematic moments. No cartoon bounce, no elastic overshoot — motion should feel like precision engineering (think camera focus-pull, not spring-toy).

### Loading / state transitions

Skeleton loaders in `bg-elevated-2` with a slow shimmer using `#ACCEDE` at very low opacity (not the generic grey shimmer). Numeric values that are loading show a "scrambling digits" animation (digits rapidly cycle then lock into place) — this becomes a signature motion motif reused at the reveal moment, tying loading states and the big reveal into one consistent visual language.

### Using #ACCEDE elegantly

Treat it like gold foil on a business card: the logo, the primary CTA, the live countdown numerals, the winning number at reveal, active nav state, focus rings, and chart/data highlight lines. Never as a full-bleed background, never in body text, never in more than one element's "loud" state on screen at once.

---

## SECTION 3 — LOGO DIRECTION

**Text-only wordmark: "Accede"**

- **Case:** Lowercase, "accede" — lowercase reads as modern, quiet-confident, software-native (see: linear, stripe, vercel, notion). All-caps would push it toward corporate/legal; lowercase keeps it approachable-premium.
- **Typeface feeling:** A custom-feeling geometric sans with subtly technical details — slightly squared-off curves on the "c" and "e," a distinctive single-story "a." Think a refined cousin of Space Grotesk / Neue Montreal — modern, a little unusual, not a generic system font. The letterforms should feel machined, not organic — precision-cut rather than hand-drawn.
- **Tracking:** Slightly expanded letter-spacing (+2–4%), which reads as engineered and confident rather than cramped/urgent (cramped tracking reads "urgent/salesy," which we want to avoid entirely).
- **Weight:** Medium to Semibold — never thin (thin reads fragile/fashion-brand) and never black/heavy (heavy reads shouty/promo).
- **Color:** The full wordmark rendered in `#ACCEDE` on the dark background is the primary lockup — this is the single boldest use of color in the entire brand, which is exactly why it belongs to the logo. On light backgrounds, use the near-black `#05070A` wordmark with a small `#ACCEDE` accent detail (see below) to preserve contrast/legibility while still tying to the brand color.
- **Optional structural accent (not a mascot/icon):** A single thin `#ACCEDE` underline-tick or a subtle cursor/caret mark after the wordmark (like a terminal cursor, or a small "access granted" tick) can reinforce the access/verification concept without becoming a logo icon. This should be treated as optional and secondary — the wordmark alone must work perfectly with zero embellishment.
- **Construction logic:** Design the wordmark so the "cc" or "cede" ligature has one small distinguishing custom joint or cut — enough to make it legally/visually distinctive and unrecognizable as a stock font, without adding decoration.

---

## SECTION 4 — UX STRATEGY

**Landing experience:** The homepage should communicate the mechanic and the trust system within the first viewport — big, confident numeral-driven hero (e.g., a live countdown to today's reveal, or an animated "range" visual), one clear primary CTA ("Enter today's challenge"), and an immediate, quiet trust signal strip (hash published, provably fair, licensed/regions served, KYC-protected payouts) directly beneath the fold. Trust is not a footnote — it is above the fold, styled with the same premium weight as the hero.

**Trust-building:** Trust is built through *specificity*, not badges. Instead of generic "100% Secure!" language, show the actual mechanism: today's published hash, a countdown to reveal, a link to "How fairness works," and real numbers (e.g., "3,214 verified reveals to date, 0 disputes"). Legal/compliance information should be organized, calm, and easy to scan — never a wall of grey legal text dumped at the bottom.

**Eligibility flow:** Before any core interaction (guess submission), run a lightweight, non-punitive eligibility check — country + age — styled as a quick "access check" (fitting the brand name) rather than a blocking form. If eligible, it should feel like unlocking, not passing a test. If ineligible, avoid shaming language — clear, respectful, informative (see blocked-region below).

**Free attempt flow:** The free daily attempt should feel like the core ritual of the product — fast, satisfying, low-friction. Enter a number → live position on the range → confirm → get an immediate on-chain-style receipt (submission timestamp, guess hash/ID) reinforcing that this action was recorded and verifiable, not just "submitted into the void."

**Sponsor ad attempt flow:** Present the second attempt as an optional unlock, framed value-first ("Unlock a second attempt today") rather than "watch ad to continue" (which reads mobile-game-freemium). Show a clear, honest step (ad plays → attempt unlocked) with a visible progress state, and immediately confirm the unlocked attempt with the same premium receipt treatment as the free attempt. If unavailable in the user's region, state that plainly and calmly rather than hiding the option awkwardly.

**Transparency / fairness communication:** This deserves its own flagship page, not a FAQ entry. Explain commit-reveal in plain language with a simple 3-step visual (Hash published → Day plays out → Number & salt revealed, hash verifiable), plus a technical accordion for users who want the cryptographic detail. This page should feel like the most "designed" trust artifact on the site — it's the emotional proof point of the whole brand promise.

**Reveal moment:** This is the one place genuine delight/spectacle is earned — a controlled, elegant reveal animation (digits resolving into place, hash-to-plaintext transition, subtle light/glow bloom in `#ACCEDE`) at a fixed daily time. It should feel like a product moment (an Apple-keynote-style reveal), not a slot-machine spin.

**Winner communication:** Calm, specific, verifiable — show the winning number, the winning guess, the delta, and a link to verify the hash independently. Avoid hype language ("YOU'RE A WINNER!!!") in favor of confident clarity ("Closest guess: 4,812 — 3 away from today's number").

**Blocked region communication:** Respectful and informative, never a dead-end error page. Explain why (legal/regulatory), what regions are supported, and offer a way to be notified if that changes. Style it with the same design quality as every other page — a "blocked" screen that still looks premium reinforces trust rather than feeling like rejection.

**Legal/rules clarity without heaviness:** Use progressive disclosure — a clean summary card per topic (age requirement, KYC, payout timing, one attempt per method) with an expandable "full details" section underneath. Use iconography and short statements for the 80% case, reserve dense legal text for those who click through.

---

## SECTION 5 — PAGE-BY-PAGE DESIGN PLAN

### 1. Landing page
- **Purpose:** Convert curiosity into an eligibility check / first attempt, establish premium+trustworthy brand instantly.
- **Key sections:** Hero (live countdown + one-line value prop + CTA) → Trust strip (hash published today, regions served, verified reveals count) → "How it works" 3-step visual → Live/recent results teaser → Fairness explainer teaser → Testimonial/press strip (if available) → FAQ preview → Footer with legal/eligibility links.
- **Layout hierarchy:** Asymmetric hero (60/40 split: copy+CTA left, animated numeral/range visual right). Strong vertical rhythm below.
- **UI components:** Countdown timer (mono numerals), primary CTA button, trust badge row, animated step diagram, result card preview.
- **Emotional tone:** Confident, calm, high-craft.
- **Wow opportunities:** Subtle animated gradient/particle field behind hero numerals; scroll-triggered reveal of the trust strip; a live ticking countdown that feels alive without being distracting.

### 2. Daily Challenge page
- **Purpose:** The core interaction — submit a guess.
- **Key sections:** Range display (min–max), current attempt status (free used? sponsor available?), guess input, countdown to reveal, past-day quick link.
- **Layout hierarchy:** Centered, focused, minimal distraction — this page should feel like a precision tool, single-column, generous whitespace.
- **UI components:** Large numeral input with live range indicator/slider beneath it, attempt-status chips (Free — available / used), sponsor-unlock card, submit button with confirmation state.
- **Emotional tone:** Focused, deliberate, calm — the opposite of frantic.
- **Wow opportunities:** Live-updating range visualization as the user types; micro-animation confirming submission with a generated "attempt ID" in mono type.

### 3. Reveal / Result page
- **Purpose:** Deliver the outcome with maximum trust and appropriate ceremony.
- **Key sections:** Hero reveal animation (hash → number), winner card, your result card (your guess vs. actual, delta), verify-this-reveal link, next challenge CTA.
- **Layout hierarchy:** Full-width ceremonial hero, then a clean results table/card beneath.
- **UI components:** Digit-resolve animation component, verification badge, results comparison card, share-result component (understated, not "boastful" styled).
- **Emotional tone:** Ceremonial but composed — satisfying, not gaudy.
- **Wow opportunities:** Signature "digit scramble to lock" reveal animation tied to the loading-state motif from Section 2; soft `#ACCEDE` glow bloom timed to the reveal.

### 4. Fairness / Transparency page
- **Purpose:** Prove the system is fair — the brand's flagship trust artifact.
- **Key sections:** 3-step commit-reveal visual, live/past hash archive, technical explanation accordion (SHA-256, salt, verification steps), "verify it yourself" tool.
- **Layout hierarchy:** Editorial, diagram-led — treat like a technical whitepaper page but visually premium.
- **UI components:** Step diagram, hash archive table (mono type), expandable technical detail, inline verification widget.
- **Emotional tone:** Rigorous, credible, quietly impressive.
- **Wow opportunities:** Interactive hash verification demo where a user can paste the revealed number+salt and see it resolve to the published hash live in-browser.

### 5. Rules / Eligibility page
- **Purpose:** Communicate legal/eligibility clearly without feeling like a compliance dump.
- **Key sections:** Age/region summary cards, attempt rules, prize/payout rules, KYC explanation, full legal text (collapsed by default).
- **Layout hierarchy:** Card-grid summary at top, accordion detail below.
- **Emotional tone:** Clear, respectful, organized.
- **Wow opportunities:** Interactive "check my eligibility" mini-tool at the top that gives an instant, styled answer.

### 6. Dashboard / My Attempts
- **Purpose:** Personal record-keeping — attempts, results, verification history.
- **Key sections:** Today's status, attempt history table, prize/payout history link, account/KYC status.
- **Layout hierarchy:** Sidebar or top-tab navigation + content area, data-table driven.
- **UI components:** Status chips, history table (mono numerals/dates), KYC progress indicator.
- **Emotional tone:** Personal, organized, "your account with a serious institution" feeling.
- **Wow opportunities:** Subtle data-viz (sparkline of your guesses vs. actual numbers over time).

### 7. Sponsor / Advertise With Us page
- **Purpose:** B2B page for advertisers — needs a distinct but consistent register: more corporate-confident, data/ROI-forward.
- **Key sections:** Value prop for advertisers, reach/engagement stats, format explanation, contact/lead form.
- **Layout hierarchy:** Classic B2B SaaS layout — stat strip, benefits grid, case-study/logo strip, CTA form.
- **Emotional tone:** Credible, data-driven, still premium but less "consumer wow," more "enterprise trust."

### 8. Blocked Region screen
- **Purpose:** Handle ineligibility gracefully.
- **Key sections:** Clear explanation, supported-region list/link, notify-me option.
- **Layout hierarchy:** Centered, minimal, still fully branded — no generic browser-error feeling.
- **Emotional tone:** Respectful, calm, non-punitive.
- **Wow opportunities:** Even the "no" screen has the gradient/mesh background and full typographic polish — proving design consistency everywhere is itself a trust signal.

### 9. Auth (Login/Signup)
- **Purpose:** Fast, secure-feeling entry.
- **Key sections:** Minimal form, social/email options, security messaging (encrypted, KYC-linked).
- **Layout hierarchy:** Centered card over the branded gradient background, logo prominent.
- **Emotional tone:** Fast, secure, frictionless.
- **Wow opportunities:** Subtle animated background consistent with landing hero, reinforcing brand continuity even on a purely functional screen.

---

## SECTION 6 — MICROINTERACTIONS & WOW FACTOR

- **Hover states:** CTA buttons scale 1.02 + soft `#ACCEDE` glow intensifies; cards lift 2–4px with border brightening from subtle to `border-strong`; nav links get an animated underline that grows from center.
- **Transitions:** Page transitions use a quick fade+8px vertical shift (200–250ms) — avoid full-screen wipes/slides, which feel more "app demo" than product.
- **Counters:** Any numeric counter (countdown, stats, live participant count) uses tabular mono figures with a smooth odometer-style roll rather than instant digit swap.
- **Reveal animations:** The signature motif — digits rapidly scramble (like a hash resolving) then decelerate and lock into the true value with a soft glow pulse in `#ACCEDE`. Reuse this exact motion for: page loading states, the daily reveal, and KYC/verification confirmations — this repetition is what makes it feel like an intentional design system rather than one-off flourishes.
- **Countdowns:** Persistent, calm countdown component (mono digits, thin separators) present on hero, challenge page, and dashboard — never alarming/red, always neutral until the final 60 seconds where it can shift subtly to `#ACCEDE` emphasis.
- **Hash/fairness presentation:** Present hashes as elegant mono-type strings with a "copy" affordance and a subtle scan-line/typewriter reveal animation when first shown — reinforces the cryptographic/serious framing.
- **Attempt confirmation:** On submit, a compact "receipt" slides/fades in with a generated attempt ID, timestamp, and a checkmark animation (a single clean stroke draw, not a cartoon bounce).
- **Premium motion details:** Cursor-reactive subtle parallax on the hero background mesh (very slight, desktop only); soft focus-pull blur transitions when opening modals; consistent 150–400ms ease-out timing across all UI motion.
- **Subtle futuristic effects:** Fine grain/noise texture overlay on dark backgrounds (reduces flatness, adds "engineered material" feel); very low-opacity animated gradient mesh; thin animated scan-line accents on data-heavy panels (hash archive, dashboard) used sparingly.

---

## SECTION 7 — FRONTEND IMPLEMENTATION STRATEGY

**Stack assumption:** Next.js (App Router) + React + TypeScript + Tailwind CSS.

**Design tokens as the foundation:** Define all colors, spacing, radii, typography scale, and motion timing as Tailwind theme extensions / CSS variables in one central `tokens.css` or `tailwind.config.ts`, so the entire product inherits from a single source of truth. Never hardcode `#ACCEDE` or spacing values inline — always reference tokens (`text-accede`, `bg-elevated`, `rounded-card`, etc.).

**Component architecture (atomic, reusable):**
- `ui/` primitives: Button, Input, Card, Badge/Chip, Modal, Tooltip, Accordion, Tabs, Table — each with documented variants (primary/secondary/ghost, sizes, states) so they're reused identically across all 13 pages rather than rebuilt per page.
- `patterns/` composite components: CountdownTimer, DigitRevealAnimation, HashDisplay, RangeGuessInput, AttemptReceiptCard, EligibilityCheckWidget, TrustStrip, ResultComparisonCard — these encapsulate the product's signature interactions and should be built once, used everywhere relevant.
- `layout/`: PageShell, NavBar, Footer, SectionContainer — enforce consistent spacing/grid across pages.
- Each component should support both dark and light theme via CSS variables, not duplicated styles.

**State handling:** Clear typed states for every data-driven component — loading / empty / error / blocked / success — with a designed treatment for each (never a bare spinner or blank screen). Attempt/eligibility/region-blocking logic should drive UI state via a small set of well-typed enums (e.g. `AttemptStatus = 'available' | 'used' | 'locked-sponsor' | 'unavailable-region'`) so the design system's states map 1:1 to product logic.

**Responsive strategy:** Mobile-first Tailwind breakpoints; the guess-input and reveal-animation components need distinct, carefully considered mobile layouts (large touch-friendly numeral input, simplified single-column reveal) rather than a naive scale-down of desktop.

**Performance/motion:** Use CSS transitions/Framer Motion for the majority of UI motion; reserve canvas/WebGL (if used) strictly for the hero background mesh and reveal moment, with graceful static fallbacks for reduced-motion preference (`prefers-reduced-motion` must be fully respected — no exceptions, since this is also a trust/accessibility signal).

**Content/legal architecture:** Rules, eligibility, and fairness content should be structured as typed content models (not hardcoded JSX strings) so region-specific legal variations (18+ vs 21+, blocked countries) can be data-driven and easily maintained.

---

## SECTION 8 — MASTER PROMPT FOR CURSOR AI

Copy everything in the code block below directly into Cursor as your implementation instruction.

```
You are acting as a senior product designer and senior frontend engineer. Your task is to redesign and implement the public-facing frontend of a web product called "Accede" to a world-class, production-grade standard. This is a full design-system-driven redesign, not a cosmetic patch.

PRODUCT CONTEXT (preserve this logic exactly — do not alter product behavior, only design/UX/frontend implementation):
Accede is a daily prize challenge platform. Each day there is one secret number in a defined range. Users submit guesses; the closest valid guess wins, and ties are broken by earliest valid submission. Each user gets 1 free attempt per day, plus 1 additional attempt after watching a sponsor ad (only in supported regions). Some countries are blocked entirely. Users must meet age eligibility (18+, or 21+ in certain regions) and complete KYC before payout. The platform uses a commit-reveal fairness system: a hash is published before the day starts, and the secret number plus salt are revealed after the day ends so anyone can verify the hash independently. There is a prize pool; payout may occur after validation. Do not change any of this logic — only design and build the frontend experience around it.

CRITICAL BRAND DIRECTION — READ CAREFULLY:
Accede must feel like a premium, futuristic, trust-first consumer tech / fintech product — NOT a casino, NOT a gambling site, NOT a childish game. Think: the visual confidence of Stripe/Linear/Vercel combined with the precision language of a cryptographic verification tool. The entire product's credibility rests on PROOF and TRANSPARENCY (commit-reveal hashing, verifiable fairness), not on excitement or chance — design accordingly. Absolutely avoid: neon overload, confetti-heavy UI chrome, slot-machine visual metaphors, dice/coin/chip iconography, all-caps hype copy, bouncy/elastic animation, cheap gradients, stock casino imagery, or anything that reads as a mobile freemium game.

LOGO:
Design a text-only wordmark reading "accede" in lowercase. Typeface should feel like a refined geometric-technical sans (in the spirit of Space Grotesk / Neue Montreal / General Sans) — precision-cut letterforms, medium/semibold weight (never thin, never black), slightly expanded letter-spacing (+2–4%). Primary color for the wordmark on dark backgrounds is exactly #ACCEDE. On light backgrounds, use a near-black wordmark (#05070A) with a small #ACCEDE accent detail (e.g. a thin tick/caret mark, optional) to preserve legibility while keeping brand color presence. No mascot, no icon-first identity — the wordmark must work perfectly on its own with zero embellishment. Build this as a reusable Logo component supporting both theme variants and at least 2 sizes (nav-size, hero-size).

DESIGN SYSTEM TO IMPLEMENT:

Colors (define as CSS variables / Tailwind theme, dark mode as default, full light mode supported):
- Background: near-black with blue undertone (#05070A primary, #0D1117 elevated, #131822 elevated-2), light mode equivalents near-white (#FAFBFC / #FFFFFF)
- Text: #F4F6F8 primary / #9AA4B2 secondary / #5C6672 tertiary on dark; inverted on light
- Borders: subtle #1E2530, strong #2A3340 on dark
- Signature accent: #ACCEDE — used sparingly and surgically (roughly 3–5% of visual weight per screen) for: logo, primary CTAs, active/focus states, the live countdown, the winning number at reveal, key data highlights. NEVER use it as a large background fill or in body text.
- Semantic colors must be muted/desaturated, not neon: success #5FD9A0, warning #E8B95F, error/blocked #E86C6C, info #7FA9E8.

Typography:
- Headlines/logo: geometric-technical sans (Space Grotesk, General Sans, or Neue Montreal-style)
- Body: neutral highly-legible sans (Inter or similar)
- ALL numeric data — hashes, timestamps, countdowns, guess deltas, attempt IDs — must render in a monospace font (JetBrains Mono or IBM Plex Mono) with tabular figures. This is a core brand rule: numbers/proof data always look "verifiable," never decorative.

Spacing & shape:
- 8px base spacing grid, generous whitespace (96–160px vertical section padding on desktop)
- Restrained border radius: 8px small elements, 16px cards, 10–12px buttons (rounded rectangles, NOT full pill shapes)
- Depth via 1px hairline borders + soft ambient glow/shadow (0 20px 60px rgba(0,0,0,0.35)) rather than heavy drop shadows; subtle grain/noise texture on dark backgrounds; a soft low-opacity animated gradient mesh in hero sections only

Motion:
- Ease-out physical motion (cubic-bezier(0.16,1,0.3,1)), 150–400ms for UI, up to ~1200ms for the daily reveal moment
- No bounce, no elastic overshoot
- Signature motif: numeric values "scramble then lock" when loading or revealing (rapid digit cycling that decelerates into the final value with a soft #ACCEDE glow pulse) — reuse this exact animation for loading states, the daily reveal, and confirmation moments so it reads as one coherent system
- Fully respect prefers-reduced-motion with graceful static fallbacks

COMPONENT SYSTEM TO BUILD (as reusable, documented components — do not hand-build one-off styles per page):
UI primitives: Button (primary/secondary/ghost variants), Input, Card, Badge/Chip, Modal, Tooltip, Accordion, Tabs, DataTable.
Product patterns: CountdownTimer (mono digits, odometer-roll transitions), DigitRevealAnimation, HashDisplay (mono type with copy affordance and typewriter/scan reveal), RangeGuessInput (large centered numeral input with a live visual range/slider indicator beneath it), AttemptReceiptCard (post-submission confirmation with generated ID/timestamp), EligibilityCheckWidget, TrustStrip, ResultComparisonCard, StatusChip (for attempt states: available / used / locked-sponsor / unavailable-region).
Layout: PageShell, NavBar, Footer, SectionContainer — enforce identical spacing/grid rhythm across every page.

Every component must support: default/hover/active/focus/disabled states, loading state, empty state, and error state where applicable — with a fully designed treatment for each, never a bare spinner or blank div.

PAGES TO DESIGN AND BUILD (public frontend only; do not build deep admin tooling):
1. Landing / Home — hero with live countdown + clear value prop + single primary CTA, trust strip directly below the fold (hash published today, regions served, verified reveal count), "how it works" 3-step visual, recent results teaser, fairness explainer teaser, FAQ preview, footer.
2. Daily Challenge page — the core guess submission flow; single-column, focused, minimal distraction; range display, attempt-status chips, large RangeGuessInput, countdown to reveal.
3. Free attempt state and Sponsor ad attempt state — design as distinct, clearly explained states within the challenge flow (sponsor attempt framed as a value-first unlock, never as a "watch ad to continue" freemium mechanic); include a clear post-ad confirmation and premium receipt treatment identical in quality to the free attempt.
4. Daily Result / Reveal / Winner page — ceremonial but composed digit-reveal animation, winner card, your-result comparison card (your guess vs actual, delta), link to verify the reveal.
5. Fairness / Transparency page — the brand's flagship trust artifact; 3-step commit-reveal diagram, hash archive (mono type), expandable technical detail, and an interactive tool where a user can input the revealed number + salt and see it resolve to the published hash in-browser.
6. Rules / Eligibility page — summary cards for age/region/attempt/payout rules with progressive disclosure (accordion) for full legal text; include an interactive "check my eligibility" mini-tool.
7. Supported Countries / Blocked Region page and state — fully branded, calm, respectful (never a generic error page); explain why, list supported regions, offer a notify-me option.
8. Login / Signup — minimal, fast, centered card over the branded animated background, consistent logo treatment.
9. User Dashboard / My Attempts — today's status, attempt history table (mono data), KYC status indicator, small data visualization of guess history.
10. Prize / Payout history — clear table-driven history with status states (pending validation, paid, etc.).
11. Sponsor / Advertise With Us page — distinct but consistent register: more B2B/data-driven (stats, benefits grid, lead form) while still using the same design tokens and typography.

IMPLEMENTATION REQUIREMENTS:
- Stack: Next.js (App Router), React, TypeScript, Tailwind CSS.
- Define all design tokens (colors, spacing, radius, typography scale, motion timing) centrally in the Tailwind config / CSS variables — no hardcoded hex values or magic numbers in components.
- Build atomic, reusable components as described above; do not duplicate bespoke styling per page — every page should compose the same shared component library.
- Ensure full responsive behavior, mobile-first, with special design attention to the guess-input and reveal-animation components on small screens.
- Model attempt/eligibility/region states as explicit TypeScript types/enums and ensure every UI state (loading, empty, error, blocked, success) has a deliberately designed treatment.
- Support both dark (default) and light theme via CSS variables.
- Treat this as a production-grade deliverable: consistent spacing, consistent component reuse, accessible color contrast (WCAG AA minimum for all text), keyboard-navigable interactive elements, and fully respected reduced-motion preferences.
- Maintain absolute visual and interaction consistency across all 11 pages — same header/nav, same footer, same button styles, same card styles, same type scale, same motion timing everywhere.
- Do not introduce casino, gambling-site, or childish-game visual metaphors anywhere in the product, including empty states, error states, and marketing pages.

Deliver a cohesive, premium, futuristic, trust-first frontend that looks and feels like a serious global consumer tech product — polished enough to represent a funded, credible startup, not a shallow mockup or template.
```

---

## SECTION 9 — FINAL RECOMMENDATIONS

**Single best design direction:** "Precision Trust" — futuristic fintech/cryptographic-verification aesthetic (dark-first, `#ACCEDE` used as a scarce signature accent, mono-type for all numeric/proof data, restrained motion built around a "digits resolve/lock" signature animation). This is the direction most structurally resistant to drifting into casino territory, because it's built around proof and precision rather than excitement and chance.

**Top risks to avoid:**
1. **Overusing `#ACCEDE`** — if it becomes a background color or dominates multiple elements per screen, the whole thing tips from "premium accent" to "neon gambling site" instantly. Keep it scarce.
2. **Playful/bouncy motion** — any elastic, bouncy, or confetti-heavy animation outside the one-time win moment will read as game-like. Keep motion physical and restrained.
3. **Treating legal/trust content as an afterthought** — if the fairness/rules pages feel like bolted-on FAQ pages instead of first-class, well-designed sections, the "trust-first" positioning collapses.
4. **Inconsistent component reuse** — if each page is designed in isolation without a shared system, the product will feel assembled rather than engineered, undermining the precision-brand promise.
5. **Hype copywriting** — "WIN BIG!" / "YOU'RE A WINNER!" style language anywhere will instantly conflict with the calm, credible tone the rest of the system establishes.

**5 most important design principles for this product:**
1. **Proof over promise** — always show the mechanism (hash, timestamp, delta), never just assert trust.
2. **Scarcity of color, precision of type** — `#ACCEDE` is rare and mono type is everywhere numbers matter.
3. **Calm ceremony, not hype** — the reveal moment earns spectacle; everything else stays composed.
4. **One system, every page** — zero one-off components; every screen composes the same design language.
5. **Respect at every edge case** — blocked regions, empty states, and legal pages get the same design care as the hero, because that consistency is itself the trust signal.
