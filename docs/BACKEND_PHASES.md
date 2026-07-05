# Accede — Backend Implementation Phases

**Version:** 0.1 (pre-implementation)  
**Status:** Draft — documentation phase  
**Last updated:** 2026-07-05 (Phase 1 implemented — Next.js full-stack)

---

## Architecture note

Phase 1 uses **Next.js Route Handlers** + `apps/web/src/server` (not NestJS `apps/api`). See `docs/ARCHITECTURE_DECISION.md`.

---

## Overview

This document defines a **sequential, safety-first** backend implementation plan. Each phase has entry criteria, deliverables, exit criteria, and explicit out-of-scope items.

**Global rules during all phases:**

- No production logic changes without tests for that phase's scope.
- No schema migration without review against this document.
- Server timestamps only for ordering.
- Frontend never authoritative for ad completion or token issuance.
- Admin actions must emit audit logs (once audit system exists).

---

## Phase 1: Backend Foundation & Schema

### Goal

Establish repository structure, database connectivity, auth baseline, API skeleton, and core tables without business workflows.

### Entry criteria

- Docs approved (`PRODUCT_SPEC.md`, this file, `BACKEND_ARCHITECTURE_PLAN.md`).
- Stack decision confirmed: **Next.js full-stack on Vercel** + PostgreSQL + Prisma + Redis.

### Deliverables

| Item | Details |
|------|---------|
| Monorepo scaffold | `apps/web`, `packages/database`, `packages/shared`, `packages/config` |
| PostgreSQL + Redis | **Neon** + **Upstash** (cloud; no local Docker) |
| Prisma schema v1 | `users`, `user_profiles`, `admin_users`, `audit_logs` (append-only) |
| Migrations | Initial migration only for foundation tables |
| Auth foundation | `AuthAdapter` interface; dev stub; admin API key guard |
| API shell | `GET /api/v1/health`, `GET /api/v1/admin/health`, error envelope, request ID |
| Validation | Zod shared schemas pattern |
| CI | Lint, typecheck, test, build |
| Env template | `.env.example` without secrets |

### Exit criteria

- `GET /api/v1/health` returns DB + Redis status.
- Audit log write helper creates append-only records.
- Admin route namespace exists and **denies by default** without configured admin auth.
- Auth adapter interface ready for Clerk/Auth0/Better Auth integration.

**Deferred from original exit criteria:** Full user register/login/profile CRUD awaits production auth provider selection (Phase 1 foundation only).

### Out of scope

- Draws, guesses, sponsor ads, payouts.

### Estimated duration

1–2 weeks (1 engineer).

---

## Phase 2: Daily Draw + Commit-Reveal

### Goal

Implement draw lifecycle, secret generation, commit hash publication, and post-reveal verification — **no user guesses yet**.

### Entry criteria

- Phase 1 complete.

### Deliverables

| Item | Details |
|------|---------|
| Table | `daily_draws` |
| Draw FSM | `scheduled → committed → active → closed → revealed` |
| Secret generation | CSPRNG secret + hex salt at commit |
| Commit hash | SHA-256 per spec in `@accede/shared` |
| Public API | `GET /draws/current`, `GET /draws/:dateUtc`, `GET /draws/:dateUtc/verify` |
| Admin API | Create, commit, activate, close, reveal, list |
| Cron API | `/internal/cron/activate-draws`, `close-draws`, `reveal-draws` |
| Tests | Hash reproducibility, state transitions, **no-secret-leak** |

### Exit criteria

- Admin can schedule and commit a draw; public API shows `commitHash` only pre-reveal.
- Reveal exposes secret + salt only after `closed` and UTC window ended.
- Verify endpoint returns `DRAW_NOT_REVEALED` before reveal.
- Automated no-secret-leak tests pass.

### Status

**Implemented** (2026-07-05).

### Out of scope

- Guesses, tokens, winners.

### Estimated duration

1–2 weeks.

---

## Phase 3: Attempts + Guesses

### Goal

Free attempt tokens and guess submission with privacy rules and tie-break-ready timestamps.

### Status: **Implemented**

### Entry criteria

- Phase 2 complete (active draw exists in staging).

### Deliverables

| Item | Details | Status |
|------|---------|--------|
| Tables | `attempt_tokens`, `guesses`, `idempotency_keys` | Done |
| Free token claim | Idempotent `POST /attempts/free/claim` | Done |
| Guess submit | Atomic token consume + guess insert | Done |
| Validation | Range check, draw window, active draw | Done |
| User API | `GET /attempts/me`, `GET /guesses/me` | Done |
| Admin API | `GET /admin/attempt-tokens`, `GET /admin/guesses` | Done |
| Turnstile | Optional via `TURNSTILE_REQUIRED` | Done (abstraction) |
| Idempotency | `Idempotency-Key` on guess submit (DB-backed) | Done |
| Rate limiting | Per-user/IP on claim + submit | Deferred (Phase 4 hardening) |
| Tests | Concurrency, privacy, no-secret-leak | Done |

### Exit criteria

- User claims free token once per draw. ✅
- Guess recorded with server `submitted_at` ms precision. ✅
- User sees only own guesses. ✅
- Invalid/expired/revoked token rejected. ✅

### Out of scope

- Sponsor ads, winner ranking, jurisdiction matrix.

### Estimated duration

1–2 weeks.

---

## Phase 4: Sponsor Ad Sessions

### Status: **Implemented**

### Goal

Admin-managed sponsor campaigns and server-validated ad view sessions that mint sponsor attempt tokens.

### Entry criteria

- Phase 3 complete.

### Deliverables

| Item | Details |
|------|---------|
| Tables | `sponsor_campaigns`, `ad_view_sessions`, `analytics_events` |
| Object storage | Media URL/reference for campaigns (signed URLs deferred) |
| Admin CRUD | Campaign lifecycle + prepayment gate |
| Session flow | Start → heartbeat (optional) → complete |
| Token mint | One sponsor token per user per draw on valid complete |
| Campaign selection | Priority + date window + status = live + prepaid |
| Analytics events | Raw `sponsor.session_started`, `sponsor.completed`, etc. |
| Tests | Fake fast complete rejected; double complete rejected; concurrency |

### Exit criteria

- Prepayment required before campaign goes live.
- Valid ad session creates exactly one sponsor token.
- Sponsor token behaves identically to free token on guess submit.
- Google/passive ads have no API path to tokens.

### Out of scope

- Sponsor CSV export, external pixels.

### Estimated duration

2–3 weeks.

---

## Phase 5: Winner Selection

### Status: **Implemented**

### Goal

Post-reveal ranking, co-winner split, and winner records (mathematical winner only — no payout).

### Entry criteria

- Phase 3 complete (guesses exist); Phase 2 reveal job running.

### Deliverables

| Item | Details |
|------|---------|
| Tables | `winners` |
| Job | `compute_winners` after reveal (admin + cron) |
| Ranking | `absolute_delta ASC`, `submitted_at ASC`, co-winners on exact ms match |
| Invalidation hook | Exclude `is_valid = false` guesses |
| Public API | `GET /results/:dateUtc` — winner summary + own user result only |
| Admin API | `POST /admin/draws/:id/compute-winners`, `GET /admin/winners`, ranking |
| Cron | `POST /internal/cron/compute-winners` |

### Exit criteria

- Winners computed idempotently for revealed draws.
- Tie-break ordering matches product rules in test fixtures.
- Co-winner split amounts sum to gross prize.
- User result shows own delta/rank, not live leaderboard.

### Out of scope

- KYC integration, automated payout, winner notification emails (Phase 8).

### Estimated duration

1–2 weeks.

---

## Phase 6: Jurisdiction & Legal Eligibility

### Goal

Region gating, legal document versioning, acceptance tracking, and eligibility API integrated into all play paths.

### Status: **Implemented (early — before Phase 4)**

### Entry criteria

- Phase 3 complete (eligibility hooks exist).

### Deliverables

| Item | Details | Status |
|------|---------|--------|
| Tables | `jurisdictions`, `legal_documents`, `legal_acceptances` | Done |
| Admin CRUD | Jurisdictions with full rule flags | Done |
| Legal docs | Version publish + locale/jurisdiction scoping | Done |
| Eligibility engine | Central service; block reasons enumerated | Done |
| User API | `GET /eligibility`, `POST /eligibility/check`, legal acceptances | Done |
| Integration | Enforce on token claim + guess submit | Done |
| Profile | `PATCH /account/profile` country, DOB, residency | Done |
| GeoIP hint | Optional; never sole authority | Deferred |
| Block behavior | Sponsor-blocked region blocks all participation (MVP) | Done |

### Exit criteria

- Ineligible users cannot claim tokens or submit guesses. ✅
- Legal acceptance required before first play. ✅
- Block reasons are stable error codes for frontend. ✅

### Out of scope

- Automated legal research; KYC vendor.

### Estimated duration

2–3 weeks (depends on legal matrix seed data).

---

## Phase 7: Admin Platform

### Status: **Phase 7A Implemented** (backend consolidation, RBAC, audit hardening — no admin UI)

### Phase 7A implementation notes (2026-07-06)

- **RBAC layer:** `auth/admin-permissions.ts` (permission constants + role→permission map, deny-by-default), `auth/admin-rbac.ts` (`assertAdminPermission`, `assertAdminRole`, `adminHasPermission`), integrated into `auth/admin-auth.ts` via `requireAdmin` / `requireAdminPermission` / `requireAdminRole`.
- **Roles:** superadmin (all), ops (draws/campaigns/sessions/guesses/winners review), finance (prepayment/winners/payouts read+write), support (read-only operational + payouts read), readonly (read-only).
- **Route protection:** every `apps/web/app/api/v1/admin/**` route guarded by an explicit permission; suspended/missing admins denied.
- **Audit log read API:** `GET /admin/audit-logs` (+ `/:id`), permission `audit_logs.read`, paginated + filterable (actorType, actorId, action, entityType, entityId, date range). List view redacts payloads/IP hashes.
- **Serializers:** admin serializers return summaries on list endpoints; sponsor billing/prepayment fields only serialized for finance/superadmin (`includeBilling` flag).
- **Health:** `GET /admin/health` reports API/DB/Redis/UTC + safe admin identity summary (id, role, permission count), no secrets.
- **Migration:** none for 7A.

### Goal

Operational admin APIs (and minimal admin UI if desired) for day-to-day management.

### Entry criteria

- Phases 2–6 substantially complete.

### Deliverables

| Item | Details |
|------|---------|
| RBAC | Roles: superadmin, ops, finance, support, readonly |
| Admin modules | Jurisdictions, draws, campaigns, sessions, tokens, guesses, winners |
| Audit logs | All admin mutations logged |
| Search/filter | Paginated list endpoints |
| Manual overrides | Forfeit winner, revoke token, invalidate guess (with audit) |
| Admin UI (optional) | Internal Next app or Retool-style — **API-first regardless** |

### Exit criteria

- Ops can run a full daily cycle without DB access.
- Every mutation visible in audit log.
- Readonly role cannot write.

### Out of scope

- Self-serve sponsor portal.

### Estimated duration

2–4 weeks.

---

## Phase 8: Payout Review

### Status: **Implemented** (2026-07-06) — manual workflow only, no bank/KYC vendor integration

### Phase 8 implementation notes

- **Model/migration:** `payout_requests` table + `PayoutStatus` enum (migration `20250706130000_add_payout_requests`). One request per winner (`winner_id` unique). No raw KYC documents stored — manual/off-platform handling documented.
- **Workflow states:** `pending_winner_response → winner_responded → pending_kyc → kyc_submitted → under_review → approved → paid`, plus terminal `rejected`, `expired`, `forfeited`, `zero_net`.
- **Net calculation:** pure `computeNetPayout` — `net = gross − tax − fees − conversion − other`. If `net <= 0` or `net < minimum_threshold` → status `zero_net` (no cascade). Threshold via `PAYOUT_MINIMUM_THRESHOLD` (dev placeholder default; unconfigured in production until finance-approved).
- **Forfeit/cascade:** `forfeitWinnerAndPromote` is a single atomic transaction that marks the current winner forfeited and deterministically promotes the next valid ranked participant. `zero_net` and `expired`-below-threshold do **not** cascade.
- **Deadlines:** 7-day winner response window, 7-day KYC window after response. Enforced by crons `expire-winner-responses` and `expire-kyc-deadlines` (CRON_SECRET + Redis lock, idempotent).
- **Admin endpoints:** `winners/:id/notify|mark-responded|forfeit`, `payouts` list/detail, `payouts/:id/mark-kyc-submitted|deductions|approve|mark-paid|reject`. Deductions/approve/mark-paid restricted to finance/superadmin; all mutations audited.
- **User endpoints:** `GET /account/payouts` (own only, no internal notes), `POST /account/payouts/:id/respond`, `POST /account/payouts/:id/kyc-submitted`.

### Goal

Manual payout workflow from winner confirmation through paid/rejected/expired states.

### Entry criteria

- Phase 5 winners; Phase 6 eligibility/KYC status fields.

### Deliverables

| Item | Details |
|------|---------|
| Table | `payout_requests` |
| Workflow FSM | pending → kyc → review → paid / rejected / expired / zero_net |
| Deadlines | 7-day response; 7-day KYC after response |
| Cron | `expire_winner_response`, `expire_kyc_deadline` |
| Net calculation | Configurable deductions + minimum threshold |
| Escalation | Forfeit → recompute next eligible winner |
| Admin API | Review payout, record bank reference |
| User API | Payout status read-only |

### Exit criteria

- Winner forfeiture promotes next ranked valid user.
- Zero net payout does not cascade prize to second place.
- Manual paid status requires finance role.

### Out of scope

- Automated bank transfers; tax filing.

### Estimated duration

2 weeks.

---

## Phase 9: Analytics & Sponsor Reporting

### Status: **Implemented** (2026-07-06) — no migration; computed from source-of-truth tables

### Phase 9 implementation notes

- **No new tables.** Reports are computed directly from `ad_view_sessions`, `attempt_tokens`, and `analytics_events` (the billing sources of truth). Optional `sponsor_campaign_daily_stats` rollup + `aggregate-analytics` cron intentionally deferred to avoid a risky migration; can be added later if query cost requires it.
- **Metric definitions (reconcilable):**
  - impressions / `sessionStarts` = `ad_view_sessions` rows (by `started_at`).
  - `completedValidViews` = sessions with `status = completed` (excludes invalid/expired).
  - `invalidSessions` / `expiredSessions` = sessions with those statuses.
  - `clicks` = `analytics_events` where `event_name = sponsor.click` (never mints tokens).
  - `attemptsGenerated` = `attempt_tokens` with `source = sponsor_ad` joined via the ad session's `campaign_id` (equals sponsor tokens minted).
  - `uniqueViewers` = distinct `user_id` on sessions.
  - `skipRate` = `skippedSessions / sessionStarts`; `averageWatchSeconds` from completed sessions.
  - `fraudFilteredViews` = **placeholder 0** until the fraud module lands (labeled, not presented as validated).
  - `daily` = per-UTC-day breakdown (starts, valid views, clicks, attempts).
- **Country/device** deliberately omitted — only hashes are stored, so safe geo/device breakdowns are unavailable (documented, not faked).
- **Endpoints:** `GET /admin/analytics/campaigns/:id`, `GET /admin/analytics/campaigns/:id/export.csv`, `GET /admin/analytics/summary`. All require `analytics.read` (readonly/support/ops/finance/superadmin).
- **CSV:** aggregate-only, no PII (no email/phone/IP/device/user id/KYC/payout). Formula-injection guarded; `text/csv` + `no-store` + `attachment` disposition.
- **GA4/Cloudflare** are supplementary; the internal server-validated view is the billing source unless a contract says otherwise.

### Goal

Trustworthy sponsor metrics, exports, and hooks for external analytics.

### Entry criteria

- Phase 4 sponsor sessions live.

### Deliverables

| Item | Details |
|------|---------|
| Table | `analytics_events` (if not already) |
| Event taxonomy | impression, click, view_start, view_complete, token_minted |
| Aggregation job | Hourly campaign rollups |
| Admin reports | Campaign dashboard API |
| CSV export | Date-range export with fraud-filtered counts |
| UTM capture | On redirect / session start |
| Reconciliation | Prepaid cap vs delivered valid views report |

### Exit criteria

- Sponsor report numbers reconcile with `ad_view_sessions` + tokens.
- CSV export matches API totals.
- Fraud-filtered metric documented and computable.

### Out of scope

- GA4/Cloudflare automated pipelines (hooks only).

### Estimated duration

2 weeks.

---

## Phase 10: Hardening & Security

### Status: **Partially implemented** (2026-07-06) — hardening done; fraud module + load test + external pen test remain

### Phase 10 implementation notes

- **Rate limiting:** central Upstash fixed-window helper (`security/rate-limit.ts`) applied to free claim, guess submit, sponsor session start + complete, legal acceptance, profile update. Identity = user id → hashed IP → anon. Production **fails closed** (`SERVICE_NOT_CONFIGURED`) on backend outage unless `RATE_LIMIT_FAIL_OPEN=true`; skipped under `NODE_ENV=test`.
- **Turnstile:** enforced on guess submit + sponsor session start; enable in prod via `TURNSTILE_REQUIRED` + `TURNSTILE_SECRET_KEY`. No fake validation in prod.
- **Cron safety:** all crons require `CRON_SECRET` (deny-by-default all envs), idempotent, Redis-locked (added lock to `expire-ad-sessions`); `GET` alias added for Vercel Cron; schedules in `apps/web/vercel.json`.
- **Response/security headers:** `no-store`, `nosniff`, frame-deny, referrer policy, requestId; generic error envelope, no stack traces in prod.
- **Observability:** structured JSON logger (`observability/logger.ts`) with requestId correlation + optional `SENTRY_DSN`; `captureException` wired into `handleRouteError`.
- **Dev auth in prod:** confirmed impossible (triple gate), covered by tests.
- **Docs:** `docs/RUNBOOKS.md`, `docs/LAUNCH_CHECKLIST.md`, `docs/SECURITY_REVIEW.md`.
- **Still open (launch blockers):** fraud/multi-account heuristics, replay nonce, load testing, external penetration test, production auth provider.

### Goal

Production readiness: fraud detection, load testing, security review, observability.

### Entry criteria

- Phases 1–9 feature-complete in staging.

### Deliverables

| Item | Details |
|------|---------|
| Fraud service | `fraud_events` creation rules; admin queue |
| Multi-account heuristics | Shared device/IP patterns (hashed) |
| Replay protection | Nonce on ad session complete |
| Load tests | Guess submit, reveal job, winner compute |
| Security review | OWASP API Top 10 checklist |
| Observability | Metrics, alerts on failed reveal, payout backlog |
| Backup/restore | DR drill for PostgreSQL |
| Pen test remediation | External pen test optional |
| Runbooks | Reveal failure, payout escalation, jurisdiction emergency block |

### Exit criteria

- SLOs defined (e.g. 99.9% API availability).
- No critical/high open security findings.
- On-call runbooks documented.

### Out of scope

- Multi-region active-active.

### Estimated duration

2–4 weeks.

---

## Implementation Order Summary

```
Phase 1  Foundation ─────────────────────────────────────────►
Phase 2  Draw + commit-reveal ───────────────────────────────►
Phase 3  Attempts + guesses ─────────────────────────────────►
Phase 4  Sponsor ad sessions ────────────┐
Phase 5  Winner selection ◄──────────────┤ (5 after 3; parallel with 4 after 3)
Phase 6  Jurisdiction + legal ◄──────────┘ (integrate into 3+ paths)
Phase 7  Admin ──────────────────────────────────────────────►
Phase 8  Payout review ──────────────────────────────────────►
Phase 9  Analytics ──────────────────────────────────────────►
Phase 10 Hardening ───────────────────────────────────────────►
```

**Recommended serial path:** 1 → 2 → 3 → 6 (early eligibility) → 4 → 5 → 7 → 8 → 9 → 10.

**Rationale for Phase 6 before 4:** Sponsor-blocked regions should not be built on and reworked later; eligibility should exist before sponsor tokens go live.

---

## Phase Dependencies Matrix

| Phase | Depends on |
|-------|------------|
| 1 | — |
| 2 | 1 |
| 3 | 2 |
| 4 | 3, 6 (recommended) |
| 5 | 3 |
| 6 | 1, 3 |
| 7 | 2–6 |
| 8 | 5, 6 |
| 9 | 4 |
| 10 | 1–9 |

---

## Testing Strategy (cross-phase)

| Layer | Approach |
|-------|----------|
| Unit | Hash function, eligibility rules, ranking comparator |
| Integration | API + DB transactions, cron jobs |
| Concurrency | Parallel guess submit, token consume |
| Property | Random guess sets → deterministic winner |
| Security | Secret non-leak scans in API responses |
| E2E | Daily cycle script in staging |

---

## 11. Pre-Implementation Confirmation Checklist

Before starting Phase 1 code, confirm:

| # | Question | Owner | Status |
|---|----------|-------|--------|
| 1 | Launch jurisdictions list (allow/block matrix) | Legal / Product | **Open** |
| 2 | Gross prize formula (fixed vs pool) | Finance | **Open** |
| 3 | Minimum net payout threshold per currency | Finance | **Open** |
| 4 | Integer guess range defaults (e.g. 0–9999) | Product | **Open** |
| 5 | Auth provider choice (Clerk vs custom) | Engineering | **Open** |
| 6 | Hosting region & data residency requirements | Legal / DevOps | **Open** |
| 7 | Sponsor prepayment billing process (off-platform OK?) | Ops | **Open** |
| 8 | KYC manual process and document storage | Compliance | **Open** |
| 9 | Co-winner rounding rules for indivisible currency units | Finance | **Open** |
| 10 | Salt encoding in hash (hex vs base64) | Engineering | **Proposed: hex** |
| 11 | Sponsor-blocked region = full participation block (MVP) | Product / Legal | **Assumed yes** |
| 12 | Company entity for payouts and tax withholding | Legal / Finance | **Open** |

---

## 12. Risk Report

### 12.1 Legal / compliance risks

| Risk | Severity | Notes |
|------|----------|-------|
| Product classified as gambling/lottery in some markets | **Critical** | MVP blocks unclear jurisdictions; legal matrix required before launch |
| Sponsor ad = consideration for extra entry | **High** | Some regions treat this as promotional lottery; may require separate rules |
| Age verification insufficient without KYC vendor | **High** | DOB self-declaration OK for play; payout requires manual KYC |
| Tax withholding obligations | **High** | Manual process; wrong jurisdiction config → liability |
| GDPR / data retention for analytics | **Medium** | Hash IPs; define retention on `analytics_events` |
| Accessibility of legal docs per locale | **Medium** | Block if localized doc missing |

### 12.2 Technical risks

| Risk | Severity | Notes |
|------|----------|-------|
| Clock skew affecting tie-breaks | **High** | NTP + monotonic server time; log clock source |
| Secret leakage via logs or API | **Critical** | Redaction, column access control, tests |
| Cron misfire / double reveal | **High** | Distributed locks + idempotent jobs |
| DB contention on reveal day spike | **Medium** | Index tuning; connection pooling |
| Greenfield stack drift | **Medium** | Monorepo shared types; OpenAPI contract |

### 12.3 Fraud risks

| Risk | Severity | Notes |
|------|----------|-------|
| Scripted ad completion | **High** | Server timing validation; min duration |
| Multi-account farming | **High** | Heuristics + KYC at payout; not fully preventable pre-KYC |
| Token replay | **High** | Atomic consume; idempotency keys |
| API abuse / guess flooding | **Medium** | Rate limits + Turnstile |
| Collusion on co-winner timestamp | **Low** | ms precision + server authority makes this extremely hard |

### 12.4 Payout risks

| Risk | Severity | Notes |
|------|----------|-------|
| Winner unreachable | **Medium** | 7-day windows + escalation |
| Net zero payout dispute | **Medium** | Clear comms; config threshold |
| Manual payout errors | **High** | Dual approval for finance (Phase 8) |
| Sanctioned individual wins | **Critical** | KYC + sanctions check before pay |
| No cascade on zero net | **Low** | Product rule — document clearly to users |

### 12.5 Analytics trust risks

| Risk | Severity | Notes |
|------|----------|-------|
| Sponsor disputes impression counts | **High** | Raw event retention + export |
| Client-side impression inflation | **Medium** | Server-validated views for billing metrics |
| Discrepancy vs GA4 | **Medium** | Define GA4 as supplementary, not billing source, until reconciled |

### 12.6 Implementation risks

| Risk | Severity | Notes |
|------|----------|-------|
| Building sponsor flow before eligibility | **Medium** | Phase order adjustment recommended |
| Scope creep into automated payouts | **Medium** | Hold MVP manual |
| No admin UI delays ops | **Medium** | API-first; temporary SQL/Retool acceptable short-term |
| Empty repo → unclear ownership | **Low** | This doc set establishes baseline |

### 12.7 Must confirm before backend implementation

1. **Initial jurisdiction allowlist** with legal sign-off.  
2. **Prize economics** (gross amount, currency, pool rules).  
3. **Auth & hosting** decisions.  
4. **KYC/payout operational owner** and manual runbook.  
5. **Sponsor commercial workflow** (prepayment recording).  
6. **Acceptance of MVP non-goals** (no public leaderboard, manual payouts, no KYC vendor).

---

## 13. Safe to Proceed?

| Gate | Status |
|------|--------|
| Product rules documented | ✅ |
| Schema proposed | ✅ |
| API surface proposed | ✅ |
| Phases defined | ✅ |
| Legal jurisdiction matrix | ❌ Required before Phase 6 / public launch |
| Prize economics | ❌ Required before Phase 5 |
| Stack sign-off | ⚠️ Recommended default documented; team should confirm |

**Verdict:** **Safe to proceed to Phase 1 (foundation)** — repository scaffold, tooling, auth, and empty schema patterns — **provided** legal and finance items run in parallel before Phase 6 and public beta.

**Not safe** to expose public real-money play until jurisdiction matrix, KYC runbook, and payout process are signed off.

---

## Appendix: Suggested First Sprint Backlog (Phase 1)

1. Initialize monorepo (pnpm workspaces or turborepo).
2. Configure Neon PostgreSQL + Upstash Redis in `.env`.
3. Prisma init: `users`, `user_profiles`, `admin_users`, `audit_logs`.
4. API bootstrap with health check and error handler.
5. Integrate auth provider (email magic link or OAuth).
6. Zod + OpenAPI spec stub.
7. GitHub Actions: lint, test, migrate check.
8. `.env.example` and README setup section (engineering only — not product marketing).
