# Accede — Backend Architecture Plan

**Version:** 0.1 (pre-implementation)  
**Status:** Draft — documentation phase  
**Last updated:** 2026-07-05 (Phase 1 — Next.js full-stack decision)

---

## 0. MVP Architecture Decision (Phase 1)

**Accepted:** Next.js App Router full-stack on **Vercel** for MVP.

| Topic | Decision |
|-------|----------|
| API | Route Handlers at `apps/web/app/api/v1` |
| Business logic | `apps/web/src/server/` modules — not in route files |
| Extraction path | `src/server` → standalone `apps/api` later if needed |
| Cron | Vercel Cron (Phase 2+) |
| Redis | Rate limits, idempotency, distributed locks (later) |
| PostgreSQL | Source of truth via Prisma (`packages/database`) |

Full rationale: `docs/ARCHITECTURE_DECISION.md`

The NestJS `apps/api` layout described earlier is a **future extraction option**, not the MVP default.

---

## 1. Project Audit Summary

### 1.1 Repository state

| Item | Finding |
|------|---------|
| Git remote | `https://github.com/karogab/accede` |
| Application source | **None** |
| Existing docs | `accede-design-strategy.md` (frontend/design only) |
| `docs/` folder | Created in this phase |
| Backend framework | **Next.js full-stack** (see `docs/ARCHITECTURE_DECISION.md`) |
| Database / ORM | **None** |
| Auth | **None** |
| API structure | **None** |
| Environment config | **None** |
| CI/CD | **None** |
| Deployment | **Vercel** (MVP) |
| Database | **Neon PostgreSQL** (pooled + direct URLs) |
| Redis | **Upstash Redis** (HTTP REST) |
| Backend runtime | **Next.js Route Handlers** + `src/server` modules |

### 1.2 Frontend stack assumption (from design strategy)

- **Next.js** (App Router), React, TypeScript, Tailwind CSS
- Public-facing pages only in design scope; admin tooling deferred
- Typed UI states for eligibility, attempts, blocked regions

### 1.3 Recommended backend stack (greenfield recommendation)

Given compliance, auditability, scheduled jobs, and admin complexity:

| Layer | Recommendation | Rationale |
|-------|----------------|-----------|
| Language | **TypeScript** (strict) | Shared types with Next.js frontend |
| API style | **REST + OpenAPI** (JSON) | Clear contracts, admin tooling, external audit |
| Runtime layout | **Modular monolith** | Single deployable API service with domain modules; split later if needed |
| Framework | **NestJS** or **Fastify + modular folders** | Structure for guards, schedulers, DI; NestJS preferred if team knows it |
| Database | **Neon PostgreSQL 16+** | ACID, constraints, window functions for winner ranking |
| ORM | **Prisma** or **Drizzle** | Migrations, type-safe queries; Prisma for velocity |
| Cache / rate limit | **Upstash Redis** (HTTP REST) | Rate limits, idempotency keys, job locks; serverless-safe |
| Job queue | **BullMQ** (Redis) or **pg-boss** | Reveal job, notifications, report generation |
| Object storage | **S3-compatible** (R2/S3) | Sponsor media |
| Auth (users) | **Clerk**, **Auth0**, or **Better Auth** + Postgres | MFA-ready; evaluate cost vs control |
| Auth (admin) | Separate admin users table + RBAC + MFA | Never share session namespace with players |
| Bot protection | **Cloudflare Turnstile** | Guess submit, ad session start |
| Email | **Resend** / **Postmark** | Winner notification |
| Observability | Structured logs (JSON), **OpenTelemetry**, error tracking (**Sentry**) | Audit + incident response |
| Deployment | **Vercel** (primary MVP target) | Serverless Next.js; Neon + Upstash |

**Alternative (smaller team):** Next.js Route Handlers as BFF + separate worker for cron/queues. Still use Neon + Upstash.

### 1.4 Where backend code lives (Phase 1 — implemented)

```
accede/
├── apps/
│   └── web/                      # Next.js App Router (frontend + API)
│       ├── app/api/v1/           # Route Handlers
│       └── src/server/           # Backend domain modules
├── packages/
│   ├── database/                 # Prisma schema, migrations, client
│   ├── shared/                   # Zod, errors, API envelopes
│   └── config/                   # ESLint, TS config
├── docs/
└── SECURITY_NOTES.md
```

**Local development:** Neon PostgreSQL + Upstash Redis (no Docker required).  
**Production:** Same providers via Vercel environment variables.

### 1.5 Conventions to establish (Phase 1)

| Concern | Convention |
|---------|--------------|
| Naming | `snake_case` DB columns; `camelCase` TS/API JSON; `kebab-case` URLs |
| IDs | UUID v7 or ULID for public IDs; internal serial OK for audit tables |
| Timestamps | `timestamptz` UTC only; never trust client time |
| Validation | **Zod** at API boundary; shared schemas in `packages/shared` |
| API responses | Envelope: `{ data, meta }` success; `{ error: { code, message, details? } }` failure |
| Error codes | Stable machine codes: `ELIGIBILITY_BLOCKED`, `TOKEN_ALREADY_USED`, etc. |
| Pagination | Cursor-based for guesses/logs; offset OK for admin lists MVP |
| Idempotency | `Idempotency-Key` header on token claim, guess submit |
| Auth | Bearer JWT/session cookie; admin separate issuer |
| Versioning | `/api/v1/...` prefix |

---

## 2. Service Boundaries (Modular Monolith)

```
┌─────────────────────────────────────────────────────────────────┐
│                         API Gateway Layer                        │
│  Auth middleware │ Rate limit │ Request ID │ Audit context      │
└─────────────────────────────────────────────────────────────────┘
        │              │              │              │
        ▼              ▼              ▼              ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ Eligibility  │ │ Draw         │ │ Attempt      │ │ Guess        │
│ Service      │ │ Service      │ │ Service      │ │ Service      │
└──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘
        │              │              │              │
        ▼              ▼              ▼              ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ Legal        │ │ Sponsor      │ │ Winner       │ │ Payout       │
│ Service      │ │ Ad Service   │ │ Service      │ │ Service      │
└──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘
        │              │              │
        ▼              ▼              ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ Jurisdiction │ │ Analytics    │ │ Fraud        │
│ Service      │ │ Service      │ │ Service      │
└──────────────┘ └──────────────┘ └──────────────┘
        │              │              │
        └──────────────┴──────────────┘
                         ▼
              ┌────────────────────┐
              │ PostgreSQL + Redis │
              └────────────────────┘
```

### Module responsibilities

| Module | Owns |
|--------|------|
| **Eligibility** | Resolve user jurisdiction; gate play, sponsor ads, payout |
| **Legal** | Document versions, acceptance records |
| **Draw** | Daily draw lifecycle, commit/reveal, hash verification |
| **Attempt** | Free claim, token mint/consume, per-user limits |
| **Sponsor Ad** | Campaign selection, session start/complete, token linkage |
| **Guess** | Submit guess, user-visible history (own only) |
| **Winner** | Post-reveal ranking, co-winner split calculation |
| **Payout** | Winner workflow, deadlines, manual payout states |
| **Fraud** | Signals, events, admin review hooks |
| **Analytics** | Event ingestion, aggregations, CSV export |
| **Admin** | CRUD orchestration, audit log writes |
| **Notification** | Email/in-app winner contact (MVP: email) |

**Rule:** Cross-module calls go through service interfaces, not direct table access from unrelated modules.

---

## 3. Proposed Database Schema

> **No migrations in this phase.** Schema below is the implementation target.

### 3.1 Entity relationship overview

```
users ── user_profiles
  │
  ├── legal_acceptances ── legal_documents
  ├── attempt_tokens ── daily_draws
  │         │
  │         └── guesses
  ├── ad_view_sessions ── sponsor_campaigns
  └── winners ── payout_requests

jurisdictions ── legal_documents (scoped)
daily_draws
fraud_events (polymorphic subject)
audit_logs
analytics_events
```

---

### 3.2 `users`

**Purpose:** Authenticated account identity.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| email | citext unique | Normalized lowercase |
| email_verified_at | timestamptz | |
| auth_provider | text | `email`, `google`, etc. |
| auth_subject | text | External IdP subject |
| status | enum | `active`, `suspended`, `closed` |
| created_at, updated_at | timestamptz | |

**Constraints:** Unique `(auth_provider, auth_subject)`.

**Indexes:** `email`, `status`.

**Security:** No PII beyond email in this table; profile holds extended data.

---

### 3.3 `user_profiles`

**Purpose:** Display + eligibility inputs.

| Field | Type | Notes |
|-------|------|-------|
| user_id | UUID PK/FK | |
| display_name | text | Optional |
| country_code | char(2) | ISO 3166-1 alpha-2 |
| region_code | text | State/province if needed |
| date_of_birth | date | For age check pre-KYC |
| residency_country_code | char(2) | May differ from detected |
| residency_declared_at | timestamptz | |
| jurisdiction_id | UUID FK | Resolved jurisdiction |
| kyc_status | enum | `none`, `pending`, `approved`, `rejected` |
| kyc_reviewed_at | timestamptz | |
| payout_blocked_reason | text | |

**Constraints:** `date_of_birth` required before first guess (MVP).

**Indexes:** `jurisdiction_id`, `country_code`, `kyc_status`.

**Fraud:** Track sudden jurisdiction changes; rate-limit updates.

---

### 3.4 `jurisdictions`

**Purpose:** Region rule configuration.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| code | text unique | e.g. `US-CA`, `DE`, `GB` |
| country_code | char(2) | |
| name | text | |
| participation_allowed | boolean | Master switch |
| sponsor_ad_allowed | boolean | |
| min_age | smallint | 18 or 21 |
| cash_prize_allowed | boolean | |
| chance_promotion_allowed | boolean | |
| license_required | boolean | |
| license_obtained | boolean | Admin-set |
| local_rep_required | boolean | MVP: if true → block |
| tax_supported | boolean | |
| payout_supported | boolean | |
| residents_only | boolean | |
| legal_locale | text | e.g. `en-US` |
| blocked_reason_public | text | User-facing copy key |
| effective_from | timestamptz | |
| created_at, updated_at | timestamptz | |

**Indexes:** `country_code`, `participation_allowed`.

**Security:** Admin-only mutation; changes audited.

---

### 3.5 `legal_documents`

**Purpose:** Versioned legal content.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| slug | text | `terms`, `privacy`, `rules` |
| jurisdiction_id | UUID FK nullable | Null = global default |
| locale | text | BCP 47 |
| version | text | Semver or date stamp |
| title | text | |
| content_markdown | text | Or URL to CMS |
| status | enum | `draft`, `published`, `archived` |
| published_at | timestamptz | |
| requires_reaccept | boolean | Force re-accept on login |

**Constraints:** Unique `(slug, jurisdiction_id, locale, version)`.

---

### 3.6 `legal_acceptances`

**Purpose:** Proof of consent.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| user_id | UUID FK | |
| legal_document_id | UUID FK | |
| accepted_at | timestamptz | Server time |
| ip_hash | text | Hashed IP |
| user_agent_hash | text | |

**Constraints:** Unique `(user_id, legal_document_id)` for latest-only queries via partial index or append-only with `is_current`.

**Indexes:** `user_id`, `legal_document_id`.

---

### 3.7 `daily_draws`

**Purpose:** One row per UTC challenge day.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | Used in hash |
| date_utc | date unique | Calendar day |
| min_number | integer | |
| max_number | integer | CHECK min ≤ max |
| status | enum | `scheduled`, `committed`, `active`, `closed`, `revealed` |
| commit_hash | text | SHA-256 hex |
| secret_number | integer | Null until reveal |
| salt | text | Null until reveal |
| gross_prize_amount | numeric(18,2) | Currency in separate field |
| gross_prize_currency | char(3) | ISO 4217 |
| commit_published_at | timestamptz | |
| reveal_published_at | timestamptz | |
| winner_computed_at | timestamptz | |

**Constraints:** Unique `date_utc`. Secret/salt null when status < `revealed`.

**Indexes:** `date_utc`, `status`.

**Security:** Secret fields readable only by draw/admin services; never exposed in APIs pre-reveal.

---

### 3.8 `sponsor_campaigns`

**Purpose:** Admin-managed sponsor placements.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| title, sponsor_name | text | |
| media_type | enum | `video`, `image` |
| media_storage_key | text | |
| target_url | text | Validated URL |
| start_at, end_at | timestamptz | |
| duration_seconds | integer | |
| skippable | boolean | |
| skippable_after_seconds | integer nullable | |
| completion_rule | jsonb | Structured rule |
| status | enum | See product spec |
| priority | integer | Higher first |
| prepayment_amount | numeric | |
| prepayment_received_at | timestamptz | Required before go-live |
| prepayment_reference | text | |
| utm_campaign | text | |
| created_by_admin_id | UUID FK | |

**Indexes:** `(status, start_at, end_at)`, `priority DESC`.

---

### 3.9 `ad_view_sessions`

**Purpose:** Server-tracked sponsor ad watches.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| user_id | UUID FK | |
| campaign_id | UUID FK | |
| draw_id | UUID FK | |
| status | enum | `started`, `completed`, `invalid`, `expired` |
| started_at | timestamptz | Server |
| completed_at | timestamptz nullable | |
| watch_duration_ms | integer | Server-computed |
| skip_used | boolean | |
| client_ip_hash | text | |
| device_fingerprint_hash | text | Optional |
| invalid_reason | text | |
| attempt_token_id | UUID FK nullable | Set on successful completion |

**Constraints:** Unique partial: one `completed` session per `(user_id, draw_id)` for sponsor path.

**Indexes:** `user_id`, `draw_id`, `campaign_id`, `status`.

**Fraud:** Min/max duration bounds; reject impossibly fast completions; single active session per user.

---

### 3.10 `attempt_tokens`

**Purpose:** Backend-issued right to submit one guess.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| user_id | UUID FK | |
| draw_id | UUID FK | |
| source | enum | `free`, `sponsor_ad` |
| status | enum | `issued`, `consumed`, `revoked` |
| issued_at | timestamptz | |
| consumed_at | timestamptz nullable | |
| ad_view_session_id | UUID FK nullable | For sponsor source |
| guess_id | UUID FK nullable | Back-link after consume |

**Constraints:**

- Unique `(user_id, draw_id, source)` where source = `free` and status != `revoked`.
- Unique `(user_id, draw_id, source)` where source = `sponsor_ad` and status != `revoked`.
- One-to-one token → guess on consume.

**Indexes:** `(user_id, draw_id)`, `status`.

**Security:** Token ID required on guess submit; atomic UPDATE … WHERE status = `issued`.

---

### 3.11 `guesses`

**Purpose:** User numeric submissions.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| draw_id | UUID FK | |
| user_id | UUID FK | |
| attempt_token_id | UUID FK unique | |
| guess_number | integer | CHECK within draw range |
| submitted_at | timestamptz | **Server only** |
| absolute_delta | integer nullable | Computed at reveal |
| rank | integer nullable | Computed at reveal |
| is_valid | boolean default true | Fraud invalidation |

**Constraints:** Unique `(draw_id, user_id, guess_number)` optional — **product rule:** same number allowed across users, not same user twice (token limit enforces). Index for winner query: `(draw_id, absolute_delta, submitted_at)`.

**Indexes:** `(user_id, draw_id)`, `(draw_id, is_valid, absolute_delta, submitted_at)`.

**Privacy:** Public API never lists other users' guesses pre/post reveal except anonymized winner summary.

---

### 3.12 `winners`

**Purpose:** Draw outcome records (supports co-winners).

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| draw_id | UUID FK | |
| guess_id | UUID FK | |
| user_id | UUID FK | |
| rank | integer | 1 = primary |
| absolute_delta | integer | |
| gross_share_amount | numeric | Split for co-winners |
| gross_share_currency | char(3) | |
| status | enum | `pending_review`, `notified`, `forfeited`, `confirmed` |
| notified_at | timestamptz | |
| response_deadline_at | timestamptz | +7 days |
| created_at | timestamptz | |

**Constraints:** At least one rank=1 per revealed draw.

---

### 3.13 `payout_requests`

**Purpose:** Manual payout workflow.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| winner_id | UUID FK | |
| user_id | UUID FK | |
| status | enum | `pending_kyc`, `kyc_submitted`, `under_review`, `approved`, `paid`, `rejected`, `expired`, `zero_net` |
| gross_amount | numeric | |
| tax_withholding | numeric | |
| fees | numeric | |
| net_amount | numeric | |
| currency | char(3) | |
| minimum_threshold | numeric | Snapshot at creation |
| kyc_deadline_at | timestamptz | |
| paid_at | timestamptz | |
| paid_reference | text | Bank ref |
| rejection_reason | text | |
| reviewed_by_admin_id | UUID FK | |

---

### 3.14 `fraud_events`

**Purpose:** Suspicious activity tracking.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| user_id | UUID FK nullable | |
| subject_type | text | `guess`, `ad_session`, `token`, etc. |
| subject_id | UUID | |
| event_type | text | |
| severity | enum | `low`, `medium`, `high` |
| metadata | jsonb | |
| resolved | boolean | |
| resolved_by_admin_id | UUID FK | |
| created_at | timestamptz | |

**Indexes:** `user_id`, `(subject_type, subject_id)`, `resolved`.

---

### 3.15 `audit_logs`

**Purpose:** Immutable admin and system action trail.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| actor_type | enum | `admin`, `system`, `user` |
| actor_id | UUID nullable | |
| action | text | e.g. `draw.reveal`, `payout.approve` |
| entity_type | text | |
| entity_id | UUID | |
| before_state | jsonb nullable | |
| after_state | jsonb nullable | |
| ip_hash | text | |
| request_id | text | Correlation |
| created_at | timestamptz | Append-only |

**Indexes:** `created_at`, `(entity_type, entity_id)`, `actor_id`.

**Rule:** No UPDATE/DELETE on application path; archive old partitions if needed.

---

### 3.16 `analytics_events`

**Purpose:** Raw event stream for sponsor and ops reporting.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| event_name | text | `sponsor.impression`, etc. |
| occurred_at | timestamptz | Server |
| user_id | UUID nullable | |
| campaign_id | UUID nullable | |
| draw_id | UUID nullable | |
| session_id | UUID nullable | |
| properties | jsonb | UTM, durations, etc. |
| ip_hash | text | |

**Indexes:** `(campaign_id, occurred_at)`, `event_name`, `occurred_at`.

**Retention:** Partition by month; export to cold storage for disputes.

---

### 3.17 `admin_users` (recommended)

**Purpose:** Separate admin identity.

| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| email | citext unique | |
| role | enum | `superadmin`, `ops`, `finance`, `support`, `readonly` |
| mfa_enabled | boolean | |
| last_login_at | timestamptz | |

---

## 4. Proposed API Surface

Base path: `/api/v1`. All times ISO 8601 UTC. Auth = Bearer unless noted.

### 4.1 Public / user endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/draws/current` | Active or today's draw metadata (no secret); commit hash if published |
| GET | `/draws/:dateUtc` | Historical draw public fields; post-reveal includes secret + salt |
| GET | `/draws/:dateUtc/verify` | Returns hash inputs for client-side verification helper |
| GET | `/eligibility` | Current user eligibility breakdown |
| POST | `/eligibility/check` | Anonymous or authed pre-check (country, age) |
| GET | `/legal/documents` | Applicable docs for user's jurisdiction |
| POST | `/legal/acceptances` | Record acceptance batch |
| POST | `/attempts/free/claim` | Issue free token (idempotent) |
| GET | `/attempts/me` | User's tokens + guesses for draw (`?draw=YYYY-MM-DD`) |
| POST | `/sponsor/sessions` | Start ad view session → `{ sessionId, campaign, rules }` |
| POST | `/sponsor/sessions/:id/heartbeat` | Optional progress pings (server validates timing) |
| POST | `/sponsor/sessions/:id/complete` | Server validates → mints sponsor token if valid |
| POST | `/guesses` | Body: `{ attemptTokenId, guessNumber }` — atomic consume |
| GET | `/guesses/me` | Own guesses only (active or historical) |
| GET | `/results/:dateUtc` | Post-reveal + computed: winner summary, verification, optional authed user result |
| GET | `/results/:dateUtc/me` | Authenticated user's own guesses/rank for a computed draw |
| GET | `/account/profile` | Profile + KYC status |
| PATCH | `/account/profile` | Update country, DOB, residency declaration |
| GET | `/account/payouts` | Payout history |

**Intentionally absent:** Public leaderboard, live ranking, other users' guesses.

### 4.2 Admin endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET/POST/PATCH | `/admin/jurisdictions` | CRUD jurisdictions |
| GET/POST/PATCH | `/admin/legal-documents` | Manage versions |
| GET/POST/PATCH | `/admin/draws` | Create/configure draws |
| POST | `/admin/draws/:id/commit` | Publish commit hash |
| POST | `/admin/draws/:id/reveal` | Trigger reveal (or system cron) |
| POST | `/admin/draws/:id/compute-winners` | Run ranking job (idempotent) |
| GET | `/admin/draws/:id/ranking` | Paginated valid-guess ranking (revealed + computed only) |
| GET/POST/PATCH | `/admin/sponsor-campaigns` | Campaign CRUD |
| POST | `/admin/sponsor-campaigns/:id/record-prepayment` | Gate go-live |
| GET | `/admin/ad-sessions` | Filter/search sessions |
| GET | `/admin/attempt-tokens` | Inspect tokens |
| GET | `/admin/guesses` | Search guesses |
| GET | `/admin/winners` | Review winners (filter by draw/user/status) |
| GET | `/admin/winners/:id` | Winner detail (admin-safe) |
| POST | `/admin/winners/:id/notify` | Send notification |
| POST | `/admin/winners/:id/forfeit` | Escalate to next rank |
| GET/PATCH | `/admin/payouts/:id` | Review and mark paid |
| GET/POST | `/admin/fraud-events` | List and resolve |
| GET | `/admin/analytics/campaigns/:id` | Sponsor report |
| GET | `/admin/analytics/export` | CSV export |
| GET | `/admin/audit-logs` | Filter audit trail |

### 4.3 Internal / webhook endpoints (future)

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/internal/cron/reveal-draws` | Cron-triggered reveal |
| POST | `/internal/cron/compute-winners` | Cron-triggered winner computation (CRON_SECRET) |
| POST | `/internal/jobs/expire-payout-deadlines` | Cron-triggered |
| POST | `/webhooks/kyc` | Future KYC provider |

---

## 5. Validation Rules (API / domain)

### 5.1 Draw

- `min_number` < `max_number`; range width reasonable cap (e.g. max 1,000,000 span — configurable).
- Status transitions: `scheduled → committed → active → closed → revealed` (strict FSM).
- Commit requires secret generated and stored; hash verified before publish.
- Reveal only after `closed`; idempotent reveal.

### 5.2 Eligibility

- Evaluate on **every** token claim and guess submit (not only login).
- Cache jurisdiction rules in Redis with short TTL; invalidate on admin update.

### 5.3 Attempt tokens

- Free: max 1 issued per `(user, draw)`.
- Sponsor: max 1 issued per `(user, draw)`; requires completed ad session.
- Revoked tokens cannot consume.

### 5.4 Guesses

- Integer within `[min_number, max_number]`.
- Draw status must be `active`.
- Server time within draw UTC window.
- Idempotent retry: same idempotency key returns same guess response.

### 5.5 Ad sessions

- Must start during draw active window.
- Completion: `watch_duration_ms >= required_duration` unless skip allowed after threshold.
- Expire sessions after TTL (e.g. 30 min).
- Heartbeat monotonic; reject time travel.

### 5.6 Winner computation

- Run in transaction; lock draw row.
- Filter `is_valid = true`.
- Order by `(absolute_delta ASC, submitted_at ASC)`.
- Co-winner detection: group by `(absolute_delta, submitted_at)` at ms precision.

---

## 6. Scheduled Jobs / Cron

| Job | Schedule | Action |
|-----|----------|--------|
| `activate_draws` | 00:00:05 UTC daily | Set today's draw `active` if committed |
| `close_draws` | 00:00:05 UTC daily | Close **previous** day draw |
| `reveal_draws` | 00:00:30 UTC daily | Reveal closed draws for prior day |
| `compute_winners` | After reveal | Rank guesses, insert `winners` |
| `notify_winners` | After compute | Queue emails |
| `expire_winner_response` | Hourly | Mark forfeited; trigger escalation job |
| `expire_kyc_deadline` | Hourly | Payout status → expired/forfeit |
| `expire_ad_sessions` | Every 5 min | Mark stale sessions expired |
| `aggregate_analytics` | Hourly | Roll up campaign metrics |
| `jurisdiction_cache_warm` | On change + daily | Refresh eligibility cache |

**Critical:** Use distributed lock (Redis) so multi-instance deploys don't double-run reveal.

---

## 7. Security Rules

| Area | Requirement |
|------|-------------|
| Transport | TLS everywhere |
| Secrets | KMS/env vault; DB encryption at rest |
| Auth | Short-lived access tokens; refresh rotation |
| Admin | Separate auth realm; RBAC; IP allowlist optional |
| Rate limits | Per-IP and per-user on write endpoints |
| CAPTCHA | Turnstile on guess submit, ad session start |
| CSRF | SameSite cookies if cookie auth |
| Input | Zod validation; reject unknown fields |
| Headers | `X-Request-Id` correlation |
| PII | Hash IPs in logs; minimize retention |
| Dependency | Automated CVE scanning in CI |

---

## 8. Audit Logging Rules

Log to `audit_logs` on:

- All admin mutations
- Draw commit/reveal (system actor)
- Manual winner forfeit / payout approval
- Jurisdiction rule changes
- Fraud event resolution
- Token revocation

Include: actor, action, entity, before/after JSON, request_id, timestamp.

**Do not log:** secret_number, salt pre-reveal, full raw IP, government ID numbers.

---

## 9. Integration Points

| System | Integration | Phase |
|--------|-------------|-------|
| Auth provider | OAuth/email signup | Phase 1 |
| PostgreSQL | Primary store | Phase 1 |
| Redis | Cache, rate limit, locks | Phase 1 |
| Object storage | Sponsor media | Phase 4 |
| Email provider | Winner notifications | Phase 5 |
| Turnstile | Bot protection | Phase 3 |
| KYC vendor | Document verification | Post-MVP |
| Payment rails | Automated payout | Post-MVP |
| GA4 / CF Analytics | External analytics | Phase 9 |
| GeoIP | Jurisdiction detection hint | Phase 6 |

---

## 10. Risks & Assumptions

### 10.1 Technical assumptions

- Single PostgreSQL primary is sufficient for MVP traffic.
- Server clock synchronized via NTP (tie-break integrity).
- Monorepo with shared Zod schemas prevents drift.
- Manual payouts acceptable for first 90 days.

### 10.2 Architectural risks

| Risk | Mitigation |
|------|------------|
| Secret leakage pre-reveal | Strict column-level access; separate reveal service; audit reads |
| Double token consume | DB transaction + unique constraints |
| Cron duplicate execution | Distributed locks |
| Frontend/backend logic drift | Shared types; OpenAPI codegen |
| Sponsor fraud | Server-side session timing; min duration; device heuristics |

### 10.3 Items requiring confirmation

See **Section 11** in `BACKEND_PHASES.md` and Risk Report in implementation brief.

---

## 11. Hash Implementation Reference

```typescript
// packages/shared/src/commit-reveal.ts (future)
function buildCommitPayload(input: {
  drawId: string;
  dateUtc: string;       // YYYY-MM-DD
  minNumber: number;
  maxNumber: number;
  secretNumber: number;
  salt: string;
}): string {
  return [
    'v1',
    input.drawId,
    input.dateUtc,
    String(input.minNumber),
    String(input.maxNumber),
    String(input.secretNumber),
    input.salt,
  ].join('|');
}

// commitHash = sha256(payload).hex
```

Publish verification endpoint returns `{ drawId, dateUtc, minNumber, maxNumber, secretNumber, salt, commitHash }` only post-reveal.
