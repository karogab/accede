# Accede

Daily prize challenge platform — Phase 1 backend foundation.

## Stack

- **Next.js** (App Router) full-stack on **Vercel**
- **Prisma** + **Neon PostgreSQL**
- **Upstash Redis** (HTTP REST, serverless-safe)
- **TypeScript**, **Tailwind**
- API Route Handlers: `apps/web/app/api/v1`
- Backend modules: `apps/web/src/server`

See `docs/ARCHITECTURE_DECISION.md` and `SECURITY_NOTES.md`.

## Prerequisites

- Node.js 20+
- [pnpm](https://pnpm.io/) 9+
- [Neon](https://neon.tech/) account (PostgreSQL)
- [Upstash](https://upstash.com/) account (Redis)

**Docker is not required.**

## Local setup (without Docker)

### 1. Create cloud services

**Neon PostgreSQL**

1. Create a project at [console.neon.tech](https://console.neon.tech/)
2. Copy **Pooled connection** → `DATABASE_URL`
3. Copy **Direct connection** → `DIRECT_URL`
4. Ensure `?sslmode=require` is present in both URLs

**Upstash Redis**

1. Create a Redis database at [console.upstash.com](https://console.upstash.com/)
2. Copy **UPSTASH_REDIS_REST_URL**
3. Copy **UPSTASH_REDIS_REST_TOKEN**

### 2. Configure environment

```bash
pnpm install

cp .env.example .env
cp apps/web/.env.example apps/web/.env.local
```

Edit `.env` and `apps/web/.env.local` with your Neon and Upstash credentials, plus:

- `IP_HASH_SECRET` — min 32 random characters
- `ADMIN_API_KEY` — min 32 random characters

> **Security:** Never commit `.env`, `apps/web/.env.local`, or real connection strings.

### 3. Migrate, seed, and run

```bash
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Health check: [http://localhost:3000/api/v1/health](http://localhost:3000/api/v1/health)

Expected when connected:

```json
{
  "data": {
    "status": "ok",
    "api": "ok",
    "database": "ok",
    "redis": "ok",
    "timestamp": "..."
  },
  "meta": { "requestId": "..." }
}
```

## Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Next.js dev server |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint all packages |
| `pnpm typecheck` | TypeScript check all packages |
| `pnpm test` | Unit tests (all packages) |
| `pnpm db:migrate` | Run Prisma migrations (uses root `.env`) |
| `pnpm db:migrate:deploy` | Deploy migrations (CI/production) |
| `pnpm db:seed` | Seed admin user |
| `pnpm db:studio` | Prisma Studio |
| `pnpm db:generate` | Regenerate Prisma client |

### Integration tests

Unit tests run by default. Full integration tests require real Neon + Upstash credentials:

```bash
RUN_INTEGRATION_TESTS=true pnpm --filter @accede/web test
```

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | Neon **pooled** connection (runtime) |
| `DIRECT_URL` | Yes | Neon **direct** connection (migrations) |
| `UPSTASH_REDIS_REST_URL` | Yes | Upstash Redis REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | Yes | Upstash Redis REST token |
| `IP_HASH_SECRET` | Yes | Min 32 chars; hashes IPs for audit logs |
| `ADMIN_API_KEY` | Yes (admin API) | Min 32 chars; protects `/api/v1/admin/*` |
| `AUTH_PROVIDER` | No | `none` (default), `dev`, `clerk`, `auth0`, `better-auth` |
| `DEV_AUTH_ENABLED` | No | `true` only for local dev auth (never production) |
| `CRON_SECRET` | Yes (cron) | Min 32 chars; protects `/api/v1/internal/cron/*` |
| `TURNSTILE_SECRET_KEY` | No | Cloudflare Turnstile secret (when bot protection enabled) |
| `TURNSTILE_REQUIRED` | No | `true` to require Turnstile on guess submit (default `false`) |
| `PAYOUT_MINIMUM_THRESHOLD` | No | Decimal string; min net payout. Below it → `zero_net` (no cascade). Dev placeholder default; unconfigured in production until finance-approved |
| `RATE_LIMIT_ENABLED` | No | `true` (default) enables rate limiting; skipped under `NODE_ENV=test` |
| `RATE_LIMIT_FAIL_OPEN` | No | `false` (default). If the limiter backend errors, production fails closed unless this is `true` |
| `SENTRY_DSN` | No | Optional error-sink DSN placeholder; no vendor SDK required |

Prisma migrate/seed/studio load variables from the repo root `.env` via `dotenv-cli`.

## Admin API (local)

1. Run `pnpm db:seed` (creates `admin@accede.local`)
2. Set `ADMIN_API_KEY` in `.env.local` (min 32 chars)
3. Request:

```bash
curl -s http://localhost:3000/api/v1/admin/health \
  -H "x-admin-api-key: YOUR_ADMIN_API_KEY" \
  -H "x-admin-email: admin@accede.local"
```

## Vercel deployment

1. Connect repo to Vercel; set **Root Directory** to `apps/web`.
2. Add environment variables in Vercel project settings:

   | Variable | Value |
   |----------|-------|
   | `DATABASE_URL` | Neon pooled connection |
   | `DIRECT_URL` | Neon direct connection |
   | `UPSTASH_REDIS_REST_URL` | Upstash REST URL |
   | `UPSTASH_REDIS_REST_TOKEN` | Upstash REST token |
   | `IP_HASH_SECRET` | Strong random secret |
   | `ADMIN_API_KEY` | Strong random secret |

3. Run migrations before or during deploy:

   ```bash
   pnpm db:migrate:deploy
   ```

   Use a CI step, deploy hook, or manual run with production `.env`.

4. Never commit `.env` or `.env.local` to git.
5. Future scheduled jobs will use **Vercel Cron** (Phase 2+).

## Project structure

```
apps/web/           Next.js app (public frontend + API routes)
apps/web/app/       App Router pages (/, /challenge, /eligibility, …)
apps/web/src/       Frontend components, API client, server modules
packages/database/  Prisma schema & client (Neon)
packages/shared/    Zod schemas, error codes, API envelopes
packages/config/    Shared TS/ESLint config
docs/               Product & architecture documentation
```

## Public frontend (implemented)

| Route | Purpose |
|-------|---------|
| `/` | Landing — hero, trust strip, how it works |
| `/challenge` | Daily guess submission, attempts, sponsor flow |
| `/eligibility` | Profile, eligibility, legal acceptance |
| `/fairness` | Commit-reveal explainer + verification demo |
| `/rules` | Readable rules summary |
| `/results/[dateUtc]` | Post-reveal results (no leaderboard) |
| `/account` | User dashboard summary |
| `/account/payouts` | Payout workflow status |

**Local demo flow**

1. `pnpm dev` and open [http://localhost:3000](http://localhost:3000)
2. Set `AUTH_PROVIDER=dev` and `DEV_AUTH_ENABLED=true` in `.env`
3. Use the **Demo / dev auth** banner to set subject + email
4. `/eligibility` — set profile (e.g. `AM`, DOB), accept legal docs
5. `/challenge` — claim free token, submit guess, optional sponsor flow
6. Admin API — reveal + compute-winners, then open `/results/YYYY-MM-DD`

Production auth (Clerk/Auth0/Better Auth) is **not** integrated — dev auth is local-only and hidden in production builds.

## Phase 2 — Draw API (implemented)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/draws/current` | Today's draw (no secrets pre-reveal) |
| GET | `/api/v1/draws/:dateUtc` | Draw by UTC date |
| GET | `/api/v1/draws/:dateUtc/verify` | Verification data after reveal |
| POST | `/api/v1/admin/draws` | Create scheduled draw |
| POST | `/api/v1/admin/draws/:id/commit` | Commit and publish hash |
| POST | `/api/v1/admin/draws/:id/activate` | Activate draw |
| POST | `/api/v1/admin/draws/:id/close` | Close draw |
| POST | `/api/v1/admin/draws/:id/reveal` | Reveal draw |
| POST | `/api/v1/internal/cron/*` | Cron jobs (requires `CRON_SECRET`) |

## Phase 3 — Attempts + Guesses (implemented)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/v1/attempts/free/claim` | User | Claim one free token for active draw (idempotent) |
| GET | `/api/v1/attempts/me?draw=YYYY-MM-DD` | User | Own attempt tokens for a draw |
| POST | `/api/v1/guesses` | User | Submit guess (consumes token atomically) |
| GET | `/api/v1/guesses/me?draw=YYYY-MM-DD` | User | Own guesses for a draw |
| GET | `/api/v1/admin/attempt-tokens` | Admin | Paginated token inspection |
| GET | `/api/v1/admin/guesses` | Admin | Paginated guess inspection |

### Dev auth (local only)

```bash
# .env
AUTH_PROVIDER=dev
DEV_AUTH_ENABLED=true
```

```bash
curl -s -X POST http://localhost:3000/api/v1/attempts/free/claim \
  -H "x-dev-auth-subject: user-123" \
  -H "x-dev-auth-email: user@example.com"

curl -s -X POST http://localhost:3000/api/v1/guesses \
  -H "Content-Type: application/json" \
  -H "x-dev-auth-subject: user-123" \
  -H "x-dev-auth-email: user@example.com" \
  -H "Idempotency-Key: guess-$(uuidgen)" \
  -d '{"attemptTokenId":"TOKEN_UUID","guessNumber":5000}'

curl -s "http://localhost:3000/api/v1/attempts/me" \
  -H "x-dev-auth-subject: user-123" \
  -H "x-dev-auth-email: user@example.com"

curl -s "http://localhost:3000/api/v1/guesses/me" \
  -H "x-dev-auth-subject: user-123" \
  -H "x-dev-auth-email: user@example.com"
```

Optional bot protection env:

| Variable | Default | Description |
|----------|---------|-------------|
| `TURNSTILE_SECRET_KEY` | empty | Cloudflare Turnstile secret |
| `TURNSTILE_REQUIRED` | `false` | Require valid Turnstile token on guess submit |

## Phase 6 — Eligibility & Legal (implemented)

After `pnpm db:seed`, development jurisdictions **AM** (supported) and **XX** (under review) are available with placeholder legal documents.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/v1/eligibility` | User | Current eligibility breakdown |
| POST | `/api/v1/eligibility/check` | Optional | Preview eligibility by country/DOB |
| GET | `/api/v1/legal/documents` | User or `?countryCode=` | Published legal docs only |
| POST | `/api/v1/legal/acceptances` | User | Record legal acceptance |
| PATCH | `/api/v1/account/profile` | User | Set country, DOB, residency |
| GET/POST | `/api/v1/admin/jurisdictions` | Admin | Manage jurisdiction rules |
| PATCH | `/api/v1/admin/jurisdictions/:id` | Admin | Update jurisdiction |
| GET/POST | `/api/v1/admin/legal-documents` | Admin | Manage legal document versions |
| PATCH | `/api/v1/admin/legal-documents/:id` | Admin | Publish/update legal docs |
| GET | `/api/v1/admin/legal-acceptances` | Admin | Read-only acceptance audit |

### Local eligibility flow

```bash
# 1. Seed jurisdictions + legal docs
pnpm db:seed

# 2. Enable dev auth (see Phase 3 section)

# 3. Set profile
curl -s -X PATCH http://localhost:3000/api/v1/account/profile \
  -H "Content-Type: application/json" \
  -H "x-dev-auth-subject: user-123" \
  -H "x-dev-auth-email: user@example.com" \
  -d '{"countryCode":"AM","dateOfBirth":"1990-01-01","residencyCountryCode":"AM"}'

# 4. Check eligibility
curl -s http://localhost:3000/api/v1/eligibility \
  -H "x-dev-auth-subject: user-123" \
  -H "x-dev-auth-email: user@example.com"

# 5. List + accept legal docs, then claim/submit guess (Phase 3 endpoints)
```

**Play paths enforce eligibility:** free token claim, guess submit, and sponsor session start call the central eligibility service before minting/consuming tokens.

**MVP rule:** jurisdictions with `sponsorAdAllowed=false` block **all** prize participation (free claim, guess submit, sponsor sessions), not sponsor flows alone.

## Phase 4 — Sponsor ad session dev flow

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/api/v1/sponsor/sessions` | User | Start ad view session (no token yet) |
| POST | `/api/v1/sponsor/sessions/:id/heartbeat` | User | Optional analytics heartbeat |
| POST | `/api/v1/sponsor/sessions/:id/complete` | User | Server-validated completion → mint `sponsor_ad` token |
| POST | `/api/v1/sponsor/sessions/:id/click` | User | Track click, return target URL |
| GET | `/api/v1/sponsor/sessions/me?draw=YYYY-MM-DD` | User | Own session state for draw |
| GET/POST | `/api/v1/admin/sponsor-campaigns` | Admin | List/create campaigns |
| PATCH | `/api/v1/admin/sponsor-campaigns/:id` | Admin | Update campaign |
| POST | `/api/v1/admin/sponsor-campaigns/:id/record-prepayment` | Admin | Record prepayment |
| POST | `/api/v1/admin/sponsor-campaigns/:id/status` | Admin | Change campaign status |
| GET | `/api/v1/admin/ad-sessions` | Admin | List ad view sessions |
| POST | `/api/v1/internal/cron/expire-ad-sessions` | Cron | Expire stale started sessions |

### Local sponsor session flow

```bash
# Prerequisites: db seed, dev auth, eligible AM profile, legal acceptances, active draw

# 1. Create campaign (admin)
curl -s -X POST http://localhost:3000/api/v1/admin/sponsor-campaigns \
  -H "Content-Type: application/json" \
  -H "x-admin-api-key: $ADMIN_API_KEY" \
  -H "x-admin-email: admin@accede.local" \
  -d '{
    "title":"Dev Campaign",
    "sponsorName":"Acme",
    "mediaType":"video",
    "mediaUrl":"https://cdn.example.com/ad.mp4",
    "targetUrl":"https://example.com",
    "startAt":"2026-07-05T00:00:00.000Z",
    "endAt":"2026-07-06T00:00:00.000Z",
    "durationSeconds":15,
    "skippable":false,
    "completionRule":"full_duration"
  }'

# 2. Record prepayment, set live (admin) — see record-prepayment + status endpoints

# 3. Start session (user) — returns session payload, no token
curl -s -X POST http://localhost:3000/api/v1/sponsor/sessions \
  -H "x-dev-auth-subject: user-123" \
  -H "x-dev-auth-email: user@example.com"

# 4. Wait >= durationSeconds server-side, then complete
curl -s -X POST http://localhost:3000/api/v1/sponsor/sessions/{sessionId}/complete \
  -H "Content-Type: application/json" \
  -H "x-dev-auth-subject: user-123" \
  -H "x-dev-auth-email: user@example.com" \
  -d '{"skipUsed":false}'

# 5. Submit guess with returned sponsor_ad token (same as Phase 3)
```

**Rules:** completion uses server time only; one sponsor token per user per draw; prepayment required before live; no billing fields in user responses.

## Phase 5 — Winner compute dev flow

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/api/v1/admin/draws/:id/compute-winners` | Admin | Compute winners for revealed draw (idempotent) |
| GET | `/api/v1/results/:dateUtc` | Public (+ optional user) | Post-reveal result, verification, winner summary |
| GET | `/api/v1/results/:dateUtc/me` | User | Own guesses with delta/rank after compute |
| GET | `/api/v1/admin/winners` | Admin | List winner records |
| GET | `/api/v1/admin/winners/:id` | Admin | Winner detail |
| GET | `/api/v1/admin/draws/:id/ranking` | Admin | Paginated ranking (post-compute, unrevealed blocked) |
| POST | `/api/v1/internal/cron/compute-winners` | Cron | Compute for revealed draws missing `winner_computed_at` |

```bash
# After close + reveal (Phase 2 admin routes):
curl -s -X POST http://localhost:3000/api/v1/admin/draws/{drawId}/compute-winners \
  -H "x-admin-api-key: $ADMIN_API_KEY" \
  -H "x-admin-email: admin@accede.local"

# Public result (revealed + computed only):
curl -s http://localhost:3000/api/v1/results/2026-07-05

# Authenticated user's own result:
curl -s http://localhost:3000/api/v1/results/2026-07-05/me \
  -H "x-dev-auth-subject: user-123" \
  -H "x-dev-auth-email: user@example.com"
```

**Rules:** no public leaderboard; delta/rank only after compute; winners are `pending_review` (not paid); commit hash verified before compute.

## Phase 7A — Admin RBAC & audit logs (implemented)

| Method | Path | Permission | Purpose |
|--------|------|------------|---------|
| GET | `/api/v1/admin/audit-logs` | `audit_logs.read` | Paginated/filterable audit log list (payloads/IP redacted) |
| GET | `/api/v1/admin/audit-logs/:id` | `audit_logs.read` | Single audit log detail |
| GET | `/api/v1/admin/health` | `admin.read` | API/DB/Redis/UTC + safe admin identity summary |

Roles: `superadmin`, `ops`, `finance`, `support`, `readonly`. Every admin route enforces an explicit permission (deny-by-default). Sponsor billing/prepayment fields are visible only to finance/superadmin. Admin list endpoints are paginated (default 25, max 100).

## Phase 8 — Payout review workflow (implemented, manual)

Winner selection is **not** payment. Payout is a separate manual workflow (`payout_requests`). No automated bank transfer, no KYC vendor, no raw KYC documents stored.

**Workflow:** `pending_winner_response → winner_responded → pending_kyc → kyc_submitted → under_review → approved → paid`, plus terminal `rejected` / `expired` / `forfeited` / `zero_net`.

| Method | Path | Access | Purpose |
|--------|------|--------|---------|
| POST | `/api/v1/admin/winners/:id/notify` | ops/finance/superadmin | Create payout request, set 7-day response deadline |
| POST | `/api/v1/admin/winners/:id/mark-responded` | ops/finance/superadmin | Mark responded, start 7-day KYC deadline |
| POST | `/api/v1/admin/winners/:id/forfeit` | ops/finance/superadmin | Forfeit + promote next valid ranked participant |
| GET | `/api/v1/admin/payouts` | payouts.read | Paginated/filterable payout list |
| GET | `/api/v1/admin/payouts/:id` | payouts.read | Payout detail |
| POST | `/api/v1/admin/payouts/:id/mark-kyc-submitted` | ops/finance/superadmin | Mark KYC submitted → under_review |
| PATCH | `/api/v1/admin/payouts/:id/deductions` | finance/superadmin | Set tax/fees/conversion/other, compute net |
| POST | `/api/v1/admin/payouts/:id/approve` | finance/superadmin | Approve (net ≥ threshold) |
| POST | `/api/v1/admin/payouts/:id/mark-paid` | finance/superadmin | Record `paid_reference`, mark paid |
| POST | `/api/v1/admin/payouts/:id/reject` | finance/superadmin | Reject + forfeit/cascade |
| GET | `/api/v1/account/payouts` | User | Own payout statuses (no internal notes) |
| POST | `/api/v1/account/payouts/:id/respond` | User | Winner responds, starts KYC deadline |
| POST | `/api/v1/account/payouts/:id/kyc-submitted` | User | Mark manual KYC submitted |
| POST | `/api/v1/internal/cron/expire-winner-responses` | Cron | Forfeit + promote on expired response |
| POST | `/api/v1/internal/cron/expire-kyc-deadlines` | Cron | Forfeit + promote on expired KYC |

**Net:** `net = gross − tax − fees − conversion − other`. If `net <= 0` or `net < PAYOUT_MINIMUM_THRESHOLD` → status `zero_net`, winner gets nothing, and prize does **not** cascade to next place.

```bash
# Notify winner (creates payout request + 7-day deadline):
curl -s -X POST http://localhost:3000/api/v1/admin/winners/{winnerId}/notify \
  -H "x-admin-api-key: $ADMIN_API_KEY" -H "x-admin-email: admin@accede.local"

# Finance sets deductions (computes net, may become zero_net):
curl -s -X PATCH http://localhost:3000/api/v1/admin/payouts/{payoutId}/deductions \
  -H "x-admin-api-key: $ADMIN_API_KEY" -H "x-admin-email: finance@accede.local" \
  -H "content-type: application/json" \
  -d '{"taxWithholding":"10.00","fees":"5.00"}'
```

## Phase 9 — Analytics & sponsor reporting (implemented)

Reports are computed from source-of-truth tables (`ad_view_sessions`, `attempt_tokens`, `analytics_events`) — no new tables, no reliance on client beacons for billing metrics.

| Method | Path | Permission | Purpose |
|--------|------|------------|---------|
| GET | `/api/v1/admin/analytics/campaigns/:id` | `analytics.read` | Campaign report (metrics + daily breakdown) |
| GET | `/api/v1/admin/analytics/campaigns/:id/export.csv` | `analytics.read` | Aggregate CSV export (no PII) |
| GET | `/api/v1/admin/analytics/summary` | `analytics.read` | Paginated per-campaign summary |

**Metric definitions (reconcile with DB):** `sessionStarts` = ad view sessions; `completedValidViews` = completed sessions (excludes invalid/expired); `clicks` = `sponsor.click` events (never mint tokens); `attemptsGenerated` = `sponsor_ad` tokens minted via the session; `uniqueViewers` = distinct users; `skipRate`, `averageWatchSeconds` from completed sessions; `fraudFilteredViews` = **placeholder 0** (fraud module pending). Country/device breakdowns are omitted (only hashes stored).

CSV is aggregate-only with **no PII** (no email/phone/IP/device/user id/KYC/payout) and is formula-injection guarded. Query range via `?from=&to=` (ISO); defaults to the last 30 days. GA4/Cloudflare are supplementary — the internal server-validated view is the billing source unless a contract says otherwise.

## Phase 10 — Production hardening (implemented)

- **Rate limiting** (Upstash fixed-window) on free claim, guess submit, sponsor session start + complete, legal acceptance, profile update. Keyed by user id → hashed IP → anon. **Fails closed in production** on backend outage (`503 SERVICE_NOT_CONFIGURED`) unless `RATE_LIMIT_FAIL_OPEN=true`.
- **Turnstile** enforced on guess submit and sponsor session start (`x-turnstile-token`); enable via `TURNSTILE_REQUIRED=true` + `TURNSTILE_SECRET_KEY`.
- **Cron safety:** all internal crons require `CRON_SECRET`, deny-by-default, idempotent, Redis-locked; accept `GET` (Vercel Cron) and `POST` (manual). Schedules in `apps/web/vercel.json`.
- **Response safety:** `no-store` + `nosniff` + frame-deny + requestId on all responses; generic error envelope with no stack traces in production.
- **Observability:** structured JSON logger with requestId correlation; optional `SENTRY_DSN`.
- **Dev auth** cannot activate in production (triple-gated, tested).
- Runbooks: [`docs/RUNBOOKS.md`](docs/RUNBOOKS.md), [`docs/LAUNCH_CHECKLIST.md`](docs/LAUNCH_CHECKLIST.md), [`docs/SECURITY_REVIEW.md`](docs/SECURITY_REVIEW.md).

> Backend MVP may be technically complete, but public real-money launch is **NOT** approved yet (production auth, legal matrix/docs, KYC/payout approval, and external security review are open blockers).

## Phase 1 scope

Implemented: monorepo, health endpoints, Prisma foundation tables, Upstash Redis client, audit helper, auth adapter stub, admin guard, daily draws (Phase 2), attempt tokens + guesses (Phase 3), jurisdiction + legal eligibility (Phase 6 early), sponsor ad sessions (Phase 4), winner selection (Phase 5).

**Not implemented:** automated bank transfers, KYC vendor integration, KYC document storage/upload, production user auth provider, admin UI, sponsor self-serve portal, winner notification emails (manual notification state only).

**Public frontend:** implemented (see README § Public frontend). Production auth and legal docs remain launch blockers.

## Security

Read `SECURITY_NOTES.md` before implementing Phase 2+.

**Never commit:** `.env`, `apps/web/.env.local`, Neon URLs, Upstash tokens, `ADMIN_API_KEY`, `IP_HASH_SECRET`.
