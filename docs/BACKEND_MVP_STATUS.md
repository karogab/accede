# Accede — Backend MVP Status Report

**Last updated:** 2026-07-06 (after Phase 10). **Scope:** backend/operations only. This report is intentionally honest about what is and is not ready.

> **Bottom line:** Backend MVP may be technically complete, but public real-money launch is **NOT approved yet.** Production auth is dev/none, the legal jurisdiction matrix and legal documents are placeholders, KYC/payout is manual and not legally approved, and no external security review has been performed.

---

## 1. Completed phases

| Phase | Area | Status |
|-------|------|--------|
| 1 | Foundation, schema, auth adapter, health, audit | ✅ |
| 2 | Daily draw + commit-reveal | ✅ |
| 3 | Free attempts + guesses | ✅ |
| 6 | Jurisdiction + legal eligibility | ✅ |
| 4 | Sponsor campaigns + ad sessions | ✅ |
| 5 | Winner selection | ✅ |
| 7A | Admin consolidation, RBAC, audit hardening | ✅ |
| 8 | Winner review, manual KYC/payout workflow | ✅ |
| 9 | Analytics & sponsor reporting | ✅ |
| 10 | Production security hardening | ⚠️ hardening done; fraud module, load test, external pen test open |
| 11 | This readiness report | ✅ |

---

## 2. Implemented endpoints by domain

**Health**
- `GET /api/v1/health`, `GET /api/v1/admin/health`

**Draws (public)**
- `GET /draws/current`, `GET /draws/:dateUtc`, `GET /draws/:dateUtc/verify`

**Attempts & guesses (user)**
- `POST /attempts/free/claim`, `GET /attempts/me`
- `POST /guesses`, `GET /guesses/me`

**Eligibility & legal (user)**
- `GET /eligibility`, `POST /eligibility/check`
- `GET /legal/documents`, `POST /legal/acceptances`
- `PATCH /account/profile`

**Sponsor sessions (user)**
- `POST /sponsor/sessions`, `GET /sponsor/sessions/me`
- `POST /sponsor/sessions/:id/heartbeat`, `/complete`, `/click`

**Results (public + user)**
- `GET /results/:dateUtc`, `GET /results/:dateUtc/me`

**Payouts (user)**
- `GET /account/payouts`, `POST /account/payouts/:id/respond`, `/kyc-submitted`

**Admin — draws** (`draws.*`)
- `GET /admin/draws`, `POST /admin/draws/:id/commit|activate|close|reveal|compute-winners`, `GET /admin/draws/:id/ranking`

**Admin — jurisdictions / legal** (`jurisdictions.*`, `legal_documents.*`, `legal_acceptances.read`)
- `GET/POST /admin/jurisdictions`, `.../:id`
- `GET/POST /admin/legal-documents`, `.../:id`
- `GET /admin/legal-acceptances`

**Admin — sponsor** (`sponsor_campaigns.*`)
- `GET/POST /admin/sponsor-campaigns`, `.../:id`, `.../:id/record-prepayment`, `.../:id/status`
- `GET /admin/ad-sessions`, `GET /admin/attempt-tokens`, `GET /admin/guesses`

**Admin — winners & payouts** (`winners.*`, `payouts.*`)
- `GET /admin/winners`, `.../:id`, `.../:id/notify|mark-responded|forfeit`
- `GET /admin/payouts`, `.../:id`, `.../:id/mark-kyc-submitted|deductions|approve|mark-paid|reject`

**Admin — audit & analytics** (`audit_logs.read`, `analytics.read`)
- `GET /admin/audit-logs`, `.../:id`
- `GET /admin/analytics/campaigns/:id`, `.../export.csv`, `GET /admin/analytics/summary`

**Internal cron** (`CRON_SECRET`)
- `activate-draws`, `close-draws`, `reveal-draws`, `compute-winners`, `expire-ad-sessions`, `expire-winner-responses`, `expire-kyc-deadlines`

---

## 3. Database models

Enums: `UserStatus`, `KycStatus`, `AdminRole`, `AdminStatus`, `AuditActorType`, `DrawStatus`, `AttemptTokenSource`, `AttemptTokenStatus`, `JurisdictionStatus`, `LegalDocumentStatus`, `SponsorCampaignMediaType`, `SponsorCampaignCompletionRule`, `SponsorCampaignStatus`, `AdViewSessionStatus`, `WinnerStatus`, `PayoutStatus`.

Models: `User`, `UserProfile`, `AdminUser`, `AuditLog`, `DailyDraw`, `AttemptToken`, `Guess`, `IdempotencyKey`, `Jurisdiction`, `LegalDocument`, `LegalAcceptance`, `SponsorCampaign`, `AdViewSession`, `AnalyticsEvent`, `Winner`, `PayoutRequest`.

**Migrations** (`packages/database/prisma/migrations`):
1. `20250705183000_init_foundation`
2. `20250705203000_add_daily_draws`
3. `20250705220000_add_attempt_tokens_and_guesses`
4. `20250705230000_add_jurisdiction_legal_eligibility`
5. `20250706000000_add_sponsor_campaigns_and_ad_sessions`
6. `20250706120000_add_winners`
7. `20250706130000_add_payout_requests`

---

## 4. Critical security properties

- Frontend is never authoritative; server decides all outcomes; server UTC only.
- No `secret_number`/`salt` leakage before reveal (serializers + no-secret-leak tests).
- Explicit serializers everywhere; no raw Prisma objects returned.
- Admin RBAC deny-by-default across every admin route; 5 roles.
- All money/admin mutations audited; audit logs redact payloads/IP/secrets.
- Raw IPs and device fingerprints are hashed; no plaintext secrets/passwords.
- Rate limiting on high-abuse endpoints; production fails closed on limiter outage.
- Turnstile abstraction (enable in prod); cron endpoints secret-gated, idempotent, Redis-locked.
- Generic error envelopes; no stack traces in production; requestId correlation.
- Zero-net payout does not cascade; manual payout only; no bank/KYC vendor.

---

## 5. Known launch blockers (technical)

1. Fraud/multi-account heuristics + ad replay nonce — not implemented (`fraudFilteredViews` = 0 placeholder).
2. Load testing of guess submit / reveal / compute — not done.
3. External penetration test — not done.
4. DB backup/PITR restore drill — must be rehearsed.

## 6. Legal / finance blockers

1. Jurisdiction allow/block matrix — placeholder, needs legal sign-off.
2. Legal documents — dev placeholders.
3. Payout process, tax withholding, company entity — not legally/financially approved.
4. `PAYOUT_MINIMUM_THRESHOLD` — no finance-approved value (null in prod when unset).

## 7. Production auth blocker

- `AUTH_PROVIDER` is `none`/`dev`. Dev auth is triple-gated and cannot run in production (tested), so **production currently has no working user auth**. A provider (Clerk / Auth0 / Better Auth) must be integrated before public launch.

---

## 8. Required environment variables

Required: `DATABASE_URL`, `DIRECT_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `IP_HASH_SECRET` (≥32), `ADMIN_API_KEY` (≥32), `CRON_SECRET` (≥32).

Configurable: `NODE_ENV`, `AUTH_PROVIDER`, `DEV_AUTH_ENABLED`, `TURNSTILE_REQUIRED`, `TURNSTILE_SECRET_KEY`, `PAYOUT_MINIMUM_THRESHOLD`, `RATE_LIMIT_ENABLED`, `RATE_LIMIT_FAIL_OPEN`, `SENTRY_DSN`.

All templated in `.env.example` (no secrets committed).

---

## 9. Vercel deployment checklist

1. Set Root Directory to `apps/web`; framework Next.js.
2. Configure all required env vars (section 8) in the Vercel project.
3. `vercel.json` cron schedules are in `apps/web/vercel.json` — confirm the Vercel plan supports the configured frequencies (Hobby is limited).
4. Vercel Cron auto-sends `Authorization: Bearer $CRON_SECRET` (cron routes accept GET).
5. Run `pnpm db:migrate:deploy` (uses `DIRECT_URL`) against production DB.
6. Ensure `AUTH_PROVIDER` ≠ `dev` and `DEV_AUTH_ENABLED=false`.
7. Set `TURNSTILE_REQUIRED=true` + secret; `RATE_LIMIT_FAIL_OPEN=false`.

---

## 10. Manual QA checklist

1. Admin auth: unauthenticated/invalid key denied; readonly cannot mutate; finance can record prepayment; ops can run draw lifecycle.
2. Draw cycle: create → commit → activate → close → reveal → compute-winners (no secret leak pre-reveal).
3. Play: claim free token, submit guess (idempotent), sponsor session start→complete mints one token.
4. Eligibility: blocked jurisdiction rejects claim/guess/sponsor.
5. Payout: notify → respond → KYC → deductions (zero-net path) → approve → mark-paid; forfeit cascades; zero-net does not.
6. Analytics: campaign report reconciles with sessions/tokens; CSV has no PII.
7. Rate limits: rapid repeats return 429; normal flow unaffected.
8. Cron: unauthorized rejected; authorized idempotent.

---

## 11. What is NOT implemented

- Production user/admin auth provider integration.
- Automated bank payments; KYC vendor; KYC document upload/storage.
- Fraud detection module; ad replay nonce.
- Admin UI, sponsor self-serve portal.
- External analytics (GA4/Cloudflare) pipelines and reconciliation.
- Analytics rollup table + aggregate-analytics cron (computed on read instead).
- Load/performance testing; external security review.

**Public frontend:** implemented under `apps/web/app` and `apps/web/src/components`. Production auth and legal placeholders remain launch blockers — see README § Public frontend.

---

## 12. What must be done before real-money launch

1. Integrate and test a production auth provider; keep dev auth disabled.
2. Legal: finalize jurisdiction matrix + real legal documents per locale.
3. Finance/compliance: approve payout process, tax withholding, minimum threshold, company entity.
4. Implement KYC operational process + secure document storage runbook (or vendor).
5. Build fraud module (multi-account, replay protection) and populate `fraudFilteredViews`.
6. Load test hot paths; run DB restore drill.
7. Commission an external penetration test and remediate findings.
8. Enable Turnstile in production with a real secret.

---

## 13. Recommended next phases

- Production auth integration
- Admin UI
- KYC provider integration
- Payment automation
- Sponsor self-serve portal
- External analytics reconciliation
- Penetration test + fraud module

---

## Related docs

- `SECURITY_NOTES.md` — per-phase security rules
- `docs/RUNBOOKS.md` — operational runbooks
- `docs/LAUNCH_CHECKLIST.md` — go/no-go
- `docs/SECURITY_REVIEW.md` — OWASP self-assessment
- `docs/BACKEND_PHASES.md` — phase-by-phase implementation notes
