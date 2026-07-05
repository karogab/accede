# Accede — Launch Checklist

**Status legend:** ✅ done · ⚠️ partial/needs verification · ❌ blocker for real-money public launch.

This checklist separates **technical readiness** (engineering can complete) from **launch approval** (legal/finance/compliance must sign off). Passing the technical column does **not** authorize a real-money public launch.

---

## A. Technical / backend

| # | Item | Status |
|---|------|--------|
| A1 | Health endpoints return DB + Redis + UTC | ✅ |
| A2 | Admin RBAC enforced deny-by-default on every admin route | ✅ |
| A3 | Audit logs on all money/admin mutations; no secrets/IP in logs | ✅ |
| A4 | Draw commit-reveal; no secret/salt leak pre-reveal (tested) | ✅ |
| A5 | Winner selection deterministic + idempotent | ✅ |
| A6 | Payout workflow manual, audited; zero-net no-cascade rule | ✅ |
| A7 | Analytics reconciles with sessions/tokens; CSV has no PII | ✅ |
| A8 | Rate limiting on high-abuse endpoints (fail-closed in prod) | ✅ |
| A9 | Turnstile enforcement wired (guess, sponsor session start) | ⚠️ enable `TURNSTILE_REQUIRED=true` + secret in prod |
| A10 | Cron endpoints require `CRON_SECRET`, idempotent, Redis-locked | ✅ |
| A11 | Security headers (no-store, nosniff, frame-deny); no stack in prod errors | ✅ |
| A12 | Structured logging with requestId correlation; no PII/secret logs | ✅ |
| A13 | `vercel.json` cron schedules configured | ✅ (verify plan supports frequency) |
| A14 | Migrations committed and deployable via `DIRECT_URL` | ✅ |
| A15 | DB backup/PITR retention confirmed + restore drill | ⚠️ perform drill (see RUNBOOKS §7) |
| A16 | Load test on guess submit / reveal / compute | ❌ not done |
| A17 | Fraud module (multi-account, replay heuristics) | ❌ placeholder only |

---

## B. Environment variables (production)

Confirm all present and valid before deploy:

- `DATABASE_URL`, `DIRECT_URL` (Neon)
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- `IP_HASH_SECRET` (≥32)
- `ADMIN_API_KEY` (≥32)
- `CRON_SECRET` (≥32)
- `AUTH_PROVIDER` (must **not** be `dev` in prod) + `DEV_AUTH_ENABLED=false`
- `TURNSTILE_REQUIRED=true` + `TURNSTILE_SECRET_KEY` (for prod bot protection)
- `PAYOUT_MINIMUM_THRESHOLD` (finance-approved value — no placeholder in prod)
- `RATE_LIMIT_ENABLED=true`, `RATE_LIMIT_FAIL_OPEN=false`
- `SENTRY_DSN` (optional)

Never commit `.env` / `.env.local`.

---

## C. Launch approval blockers (NON-engineering)

| # | Item | Owner | Status |
|---|------|-------|--------|
| C1 | Production auth provider chosen + integrated (Clerk/Auth0/Better Auth) | Engineering + Product | ❌ dev/none only |
| C2 | Legal jurisdiction allow/block matrix with sign-off | Legal | ❌ placeholder |
| C3 | Legal documents finalized (not dev placeholders) | Legal | ❌ placeholder |
| C4 | KYC operational process + secure document storage runbook | Compliance | ⚠️ manual, no vendor |
| C5 | Payout process legally/financially approved; tax withholding rules | Finance + Legal | ❌ |
| C6 | Minimum payout threshold approved per currency | Finance | ❌ |
| C7 | External security review / penetration test | Security | ❌ not done |
| C8 | Company entity for payouts confirmed | Legal/Finance | ❌ |

---

## D. Go / No-Go

**Backend MVP may be technically complete, but public real-money launch is NOT approved yet.**

**Frontend:** public pages are implemented (`/`, `/challenge`, `/eligibility`, `/fairness`, `/rules`, `/results/[dateUtc]`, `/account`, `/account/payouts`). Production auth (C1) and legal placeholders (C2–C3) remain blockers despite UI availability.

Do not claim real-money launch readiness while any of C1–C8 remain open, `TURNSTILE_REQUIRED` is off, or A16/A17 remain undone.
