# Accede — Product Specification

**Version:** 0.1 (pre-implementation)  
**Status:** Draft — documentation phase  
**Last updated:** 2026-07-05

---

## 1. Product Overview

Accede is a global daily prize challenge platform built on **provable fairness** (commit-reveal cryptography), **regional compliance**, and **precision winner selection**.

Each UTC calendar day, the platform runs exactly one global challenge: users submit numeric guesses within a configured range. After the day ends, the platform reveals the secret number and salt so anyone can verify the pre-published commit hash. The valid guess closest to the secret number wins the gross daily prize (subject to tie-break rules, KYC, and payout validation).

### Core value proposition

- **Proof, not promise:** Commit-reveal hashing makes the draw auditable.
- **Precision:** Winner selection is deterministic and rule-based (smallest absolute delta, then earliest server timestamp).
- **Compliance-first:** Participation is gated by jurisdiction, age, residency, and payout eligibility before play and again before payout.
- **Privacy during play:** Users see only their own attempts; no public live leaderboard or hints.

### Target users

| Persona | Goal |
|---------|------|
| Player | Submit daily guess(es), verify fairness, claim prize after KYC |
| Sponsor | Run prepay campaigns; receive auditable engagement metrics |
| Admin / Ops | Configure draws, jurisdictions, campaigns, winners, payouts, fraud review |
| Auditor | Verify commit-reveal integrity and sponsor reporting |

### Current project state (audit snapshot)

| Area | Status |
|------|--------|
| Application code | **None** — greenfield repository |
| Frontend | Design strategy only (`accede-design-strategy.md`); assumed Next.js App Router + TypeScript + Tailwind |
| Backend | **Not started** |
| Database | **Not started** |
| Auth | **Not started** |
| Admin UI | **Not started** |
| Deployment | **Not defined** |

---

## 2. Daily Challenge Rules

### 2.1 Global draw cadence

1. **One global daily challenge per UTC day.**
2. Challenge window: **00:00:00.000 UTC** (inclusive start) through **23:59:59.999 UTC** (inclusive end).
3. Each challenge has a configured numeric range `[min_number, max_number]` (inclusive integers unless explicitly configured otherwise — **MVP assumption: inclusive integers**).
4. Exactly **one secret number** exists per draw, drawn from the configured range.

### 2.2 Commit-reveal fairness

**Before challenge start (publish phase):**

- Platform publishes a **commit hash** for the draw.
- Secret number and salt remain server-side only.

**After challenge end (reveal phase):**

- Platform publishes `secret_number` and `salt`.
- Anyone can verify:

```
SHA256("v1|draw_id|date_utc|min_number|max_number|secret_number|salt")
```

| Field | Format / notes |
|-------|----------------|
| `v1` | Protocol version literal |
| `draw_id` | Stable UUID or slug for the draw |
| `date_utc` | `YYYY-MM-DD` |
| `min_number`, `max_number`, `secret_number` | Integer string representation, no padding |
| `salt` | Cryptographically random, server-generated; hex or base64 — **document chosen encoding in API** |

**Assumption:** Commit hash is published at or before draw window open; late publish is an operational incident requiring admin audit entry.

### 2.3 Guess submission

- Users submit guesses only while the draw is **active** (within UTC day window).
- Guesses must fall within `[min_number, max_number]`.
- Each guess consumes exactly **one attempt token** (free or sponsor-derived).
- **Duplicate numbers:** If multiple users submit the same number, the **earlier valid submission** (server timestamp) wins among those tied on delta later.
- **Visibility:** During an active challenge, users see **only their own** attempts — no public ranking, hints, hot/cold, or aggregate guess lists.

### 2.4 Winner selection (post-reveal)

After reveal, rank all **valid** guesses:

1. **Primary:** Smallest absolute difference `|guess - secret_number|`.
2. **Secondary:** Earliest **server** `submitted_at` timestamp (millisecond precision).
3. **Tertiary (co-winners):** If difference **and** `submitted_at` are identical down to millisecond, **gross prize may be split equally** among co-winners.

Winner selection runs **once per draw** after reveal; ranking is immutable except via fraud/admin override with audit trail.

### 2.5 Non-goals (challenge mechanics)

- No skill-based mini-games affecting odds.
- No public live leaderboard during active draw.
- No hints or proximity feedback before reveal.
- No retroactive guess edits or deletes by users.

---

## 3. Attempt Rules

### 3.1 Attempt budget

| Source | Limit per user per draw | Notes |
|--------|-------------------------|-------|
| Free attempt | 1 | Same odds/status as sponsor attempt |
| Sponsor ad attempt | 0 or 1 | Only if jurisdiction allows sponsor-ad entry |

**Maximum valid attempts per user per draw: 2** (1 free + 1 sponsor), when sponsor path is enabled.

### 3.2 Attempt tokens

- Every guess requires a **backend-issued attempt token**.
- Token sources: `free` | `sponsor_ad`.
- Free and sponsor tokens are **functionally equivalent** for winner selection.
- One token → one guess → token marked **consumed** atomically at submission.

### 3.3 Free attempt

- Eligible users may **claim** one free token per draw (idempotent claim — repeated claim returns existing token state, not a second token).
- Claim requires authenticated user + draw active + user eligible for participation.

### 3.4 Sponsor ad attempt

- Available only when:
  - User's jurisdiction allows sponsor-ad participation (MVP: if blocked, entire prize participation blocked for that region).
  - User has not already consumed sponsor token for the draw.
  - A live sponsor campaign is available (priority-ordered).
- **1 valid sponsor ad view = 1 additional attempt token.**
- Sponsor ads are **platform-owned campaigns** (admin-configured), not Google/passive placements.

### 3.5 Ads that do NOT grant attempts

- Google Ads, passive third-party banners, interstitials without validated sponsor session.
- Passive ads may monetize the site but **never** increase win probability or issue attempt tokens.

### 3.6 Passive ad monetization (future pool input)

- Google/passive ad revenue may feed **future prize pool calculations** after validation.
- MVP: track separately; do not auto-link to daily gross prize without manual/admin validation.

---

## 4. Sponsor Campaigns

### 4.1 Campaign lifecycle

1. Admin creates campaign with full configuration.
2. **100% prepayment required** before status → `scheduled` or `live`.
3. Campaign runs within `[start_at, end_at]` window.
4. Analytics collected for sponsor reporting.

### 4.2 Configuration fields

| Field | Required | Notes |
|-------|----------|-------|
| title | Yes | Display name |
| sponsor_name | Yes | Billing / reporting identity |
| media_type | Yes | `video` \| `image` |
| media_url / media_file_ref | Yes | CDN or object storage reference |
| target_url | Yes | Click-through destination |
| start_at, end_at | Yes | UTC timestamps |
| duration_seconds | Yes | Minimum watch duration for completion |
| skippable | Yes | Boolean |
| skippable_after_seconds | If skippable | Minimum watch before skip allowed |
| completion_rule | Yes | e.g. `min_watch_time`, `full_duration_if_not_skippable` |
| status | Yes | `draft` \| `pending_payment` \| `scheduled` \| `live` \| `paused` \| `ended` \| `cancelled` |
| priority | Yes | Higher wins when multiple campaigns eligible |
| tracking fields | Yes | UTM template, internal campaign code, billing reference |

### 4.3 Ad view session integrity

- Frontend **never** self-attests completion.
- Backend creates `ad_view_session` with server start time.
- Completion validated server-side against duration, skip rules, and session integrity.
- Successful completion mints **one** sponsor attempt token linked to `user_id`, `draw_id`, `campaign_id`, `session_id`.

---

## 5. Region & Legal Eligibility

### 5.1 Participation gating (pre-play)

Participation allowed only when **all** applicable checks pass for the user's detected/declared jurisdiction:

| Condition | MVP action if unmet |
|-----------|---------------------|
| Country/region not in supported list | **Block** participation |
| Cash prize not allowed or legally unclear | **Block** |
| Chance-based promotion not allowed or unclear | **Block** |
| Registration/license/permit required and not completed | **Block** |
| Local representative required | **Block** |
| Tax handling cannot be supported | **Block** |
| Required local legal documents unavailable in required language | **Block** |
| Payout country/method unsupported | **Block** (before play) |
| Sponsor-ad entry not allowed in region | **Block** sponsor path; **MVP assumption: block entire prize participation** for that region |

### 5.2 Age requirements

- Default minimum: **18+**.
- Jurisdictions requiring **21+**: enforce 21+.
- Unknown age rules: **block until legal review**.
- No parent/guardian KYC in MVP.
- KYC must be completed by the **actual adult account holder**.

### 5.3 Residency & KYC (pre-payout)

- If jurisdiction allows **residents only**, collect residency declaration at signup or pre-play; **confirm via KYC before payout**.
- KYC failure (age, identity, residency, country mismatch, sanctions, payout ineligibility) → reject payout → advance to next valid ranked participant.

### 5.4 Legal documents

- Versioned Terms, Privacy, Rules, Regional addenda.
- User must accept applicable document versions before play (and re-accept on material version bump).
- Acceptance recorded with timestamp, document version, jurisdiction context.

---

## 6. Payout Rules

### 6.1 Winner ≠ immediate payment

1. Daily winner selected algorithmically after reveal.
2. Ops validates prize pool, fraud signals, and gross prize amount.
3. Winner notified; must respond within **7 calendar days**.
4. KYC/document submission window: **7 calendar days** after response.
5. Manual payout review and execution (MVP).

### 6.2 Gross vs net

```
net_payout = gross_prize
           - taxes / withholdings
           - bank fees
           - payment processor fees
           - FX conversion costs
           - other documented deductions
```

- If `net_payout < minimum_payout_threshold` or `net_payout == 0`, winner receives **nothing**.
- **Prize does not cascade to second place** in that case.

### 6.3 Winner forfeiture & replacement

Move to next valid ranked participant if winner:

- Fails KYC or eligibility re-check
- Does not respond within 7 days
- Does not complete KYC/docs within 7 days after response
- Refuses prize
- Is fraudulent or flagged
- Cannot receive payout due to personal eligibility (e.g. unsupported bank country)

Each escalation requires audit log and admin visibility.

### 6.4 Payout method (MVP)

- **Manual** bank transfer / SWIFT where supported.
- Unsupported payout corridors → user blocked at participation time.

---

## 7. Admin Requirements

Admin backend (and future admin UI) must support:

| Domain | Capabilities |
|--------|--------------|
| Jurisdictions | CRUD, enable/disable, age rules, sponsor-ad flag, payout support |
| Legal documents | Version management, locale assignment, publish |
| Daily draws | Configure range, schedule, publish commit, trigger reveal |
| Sponsor campaigns | Full lifecycle, prepayment recording, priority |
| Ad view sessions | Inspect, invalidate, link to tokens |
| Attempt tokens | Inspect issuance/consumption |
| Guesses | Read-only search, fraud review |
| Winners | Review, override (with audit), initiate notification |
| Payout review | Status workflow, manual mark paid, deductions |
| Fraud flags | Create, resolve, link to entities |
| Analytics | Campaign reports, exports |
| Audit logs | Immutable admin/action trail |

### Admin security (MVP minimum)

- Separate admin authentication / RBAC.
- MFA recommended for production.
- All mutating actions logged with actor, before/after snapshot or diff reference.

---

## 8. Analytics Requirements

### 8.1 Principles

- Internal counters alone are **insufficient** for sponsor trust.
- Design for **auditable, exportable** reporting from day one.

### 8.2 MVP metrics (per campaign & global)

| Metric | Definition |
|--------|------------|
| Impressions | Ad surface rendered (server or validated client beacon + dedupe) |
| Clicks | Valid click-through to `target_url` |
| Valid views | Sessions passing completion rules |
| Attempts generated | Sponsor tokens minted from valid views |
| Unique viewers | Deduped by user_id (and optionally device fingerprint hash) |
| Fraud-filtered views | Views excluded by fraud rules |

### 8.3 Future integrations (design hooks)

- GA4 / external analytics (server-side events)
- Cloudflare analytics correlation
- UTM capture on all sponsor links
- Immutable log stream / external verification pixels
- CSV export and scheduled sponsor reports

### 8.4 Sponsor report trust

- Reconcile internal events with payment/prepaid impression caps.
- Retain raw `analytics_events` for replay and dispute resolution.

---

## 9. Anti-Fraud Principles

| # | Principle |
|---|-----------|
| 1 | Attempt tokens minted **only** by backend |
| 2 | Never trust frontend for ad completion |
| 3 | Validate ad session timing server-side |
| 4 | One valid ad session → one token max |
| 5 | One token → one guess max |
| 6 | Token bound to `user_id`, `draw_id`, `source` |
| 7 | **Server timestamps only** for ordering and tie-breaks |
| 8 | Rate limiting on all public write endpoints |
| 9 | Bot protection (CAPTCHA / Turnstile on sensitive flows) |
| 10 | Suspicious activity scoring and `fraud_events` |
| 11 | Admin audit logs for overrides |
| 12 | Protect against replay, duplicate token use, fake ad completion, API abuse, multi-account farming |

---

## 10. Explicit MVP Non-Goals

| Area | Non-goal |
|------|----------|
| Payments | Automated payout rails, crypto payouts |
| KYC | Automated document verification vendor integration (manual review OK for MVP) |
| Legal | Auto-interpretation of global gambling law — human-configured jurisdiction matrix |
| Social | Public leaderboards, friend feeds, sharing bonuses affecting odds |
| Gameplay | Multiple daily draws, skill games, partial hints |
| Ads | Google Ads granting attempts; passive ad → attempt linkage |
| Admin | Full self-serve sponsor portal (admin-operated for MVP) |
| Scale | Multi-region active-active; start single-primary DB |
| Mobile | Native apps (responsive web only) |
| Parent/guardian | Minor account flows |

---

## 11. Open Assumptions (documented)

| ID | Assumption | Confirm before build |
|----|------------|----------------------|
| A1 | Guesses are integers within inclusive range | Product owner |
| A2 | `date_utc` in hash uses draw calendar date, not user locale | Engineering + legal |
| A3 | Sponsor-blocked regions block **all** prize participation in MVP | Product + legal |
| A4 | Gross prize amount is fixed per draw or derived from validated pool — formula TBD | Finance |
| A5 | User identity via email/OAuth; one account per person enforced heuristically + KYC | Product |
| A6 | Clock authority is server UTC; NTP-synced infrastructure | DevOps |
| A7 | Co-winner split is equal fractional split of gross, rounded per currency rules | Finance + legal |
| A8 | Minimum payout threshold is configurable per currency/jurisdiction | Finance |

---

## 12. Glossary

| Term | Definition |
|------|------------|
| Draw | Single UTC-day challenge instance |
| Commit hash | Pre-published SHA-256 digest binding draw parameters and secret (hidden until reveal) |
| Attempt token | Backend credential allowing one guess submission |
| Valid guess | Guess submitted with consumed token within range and active window |
| Gross prize | Pre-deduction winner amount |
| Net payout | Amount after taxes/fees actually transferred |
| Jurisdiction | Country/region configuration record driving eligibility rules |
