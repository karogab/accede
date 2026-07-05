# Accede — Security Notes

**Phase 1 foundation.** These rules apply to all current and future backend work.

---

## Authority model

| Source | Trusted for |
|--------|-------------|
| Server UTC clock | Ordering, tie-breaks, draw windows, audit timestamps |
| Backend services | Token issuance, ad completion, guess validity, winner selection |
| PostgreSQL | Source of truth for persisted state |
| Frontend / client | **Never** authoritative for play, ads, tokens, or secrets |

The frontend may **request** actions; the backend **decides** outcomes.

---

## Time

- All business timestamps are **UTC** (`timestamptz` in PostgreSQL).
- Never trust client-supplied timestamps for ordering or validation.
- Scheduled jobs (later phases) will use **Vercel Cron** with idempotent handlers and distributed locks in Redis.

---

## Draw secrets (Phase 2+)

- Secret generation, storage, and commit/reveal logic live in `apps/web/src/server/modules/draws/` only.
- Route handlers must use explicit serializers — never return raw Prisma `DailyDraw` objects.
- Pre-reveal public and admin-safe responses must never include `secretNumber` or `salt`.
- Audit logs for draw actions must use `serializeAuditDrawState()` — no secrets before reveal.
- Internal cron endpoints require `CRON_SECRET` (min 32 chars) and must not return secrets.
- Commit hash formula is fixed: `SHA256("v1|draw_id|date_utc|min|max|secret|salt")` with hex salt.

---

## Secrets & logging

**Never log:**

- Draw secrets (`secret_number`, `salt`)
- Commit payloads before public reveal
- Attempt tokens, session secrets, API keys
- Raw IP addresses (hash before storage)
- Passwords or auth credentials
- Government ID / KYC document content

**Never expose in API responses (pre-reveal):**

- `secret_number`
- `salt`
- Unpublished commit inputs

---

## Future draw / commit-reveal isolation

Phase 1 does **not** implement draws. When Phase 2 adds commit-reveal:

- Secret generation and storage live **only** in `src/server/modules/draws/` (e.g. `DrawService`).
- Route handlers call the service; they do not handle secrets directly.
- Add automated **no-secret-leak** tests on all public draw endpoints.
- Reveal is a controlled state transition with audit log entry.

---

## Authentication

- **Player auth** and **admin auth** are separate namespaces.
- Admin routes: `/api/v1/admin/*`
- No custom password storage in this project.
- Dev auth (`x-dev-auth-*` headers) is **development-only** and disabled by default.
- Production auth provider: **TODO** — Clerk, Auth0, or Better Auth.

---

## Admin access

- Admin API requires `ADMIN_API_KEY` (min 32 chars) + active `admin_users` row.
- If admin auth is not configured, **production denies all admin routes**.
- MFA for admin accounts is planned; not enforced in Phase 1.

---

## Audit logs

- `audit_logs` is **append-only** — no update/delete helpers in application code.
- Store `ip_hash`, not raw IP.
- Include `request_id` on every audit entry.

---

## Serverless / Vercel

- No in-memory state for security-sensitive data.
- Prisma uses Neon pooled `DATABASE_URL` at runtime; migrations use `DIRECT_URL`.
- Upstash Redis uses HTTP REST (`@upstash/redis`) — no persistent TCP connections.
- Route handlers stay thin; business logic lives in `src/server/`.

---

## Anti-fraud preparation (later phases)

- Rate limiting via Redis (Phase 4+ hardening)
- Idempotency keys on write endpoints — **guess submit uses DB `idempotency_keys` (Phase 3)**
- Distributed locks for cron/reveal jobs
- Turnstile on sensitive public writes — **optional via `TURNSTILE_REQUIRED` (Phase 3)**

---

## Attempt tokens & guesses (Phase 3)

- Tokens are minted **only** by backend services (`attempts.service.ts`), never by the client.
- One free token per `(user_id, draw_id, source=free)` enforced by DB unique constraint.
- Guess submit atomically consumes token (`UPDATE … WHERE status=issued`) and inserts guess in one transaction.
- `attempt_token_id` is unique on `guesses` — prevents double consume under concurrency.
- User endpoints return **only** the authenticated user's tokens/guesses via explicit serializers.
- Never include `secretNumber`, `salt`, `absolute_delta`, or `rank` in user-facing responses before Phase 5 result APIs.
- Never log guess request bodies or raw attempt token IDs in production logs.
- Dev auth (`x-dev-auth-*`) remains development-only; production denies unauthenticated user routes.
- Optional Turnstile: set `TURNSTILE_REQUIRED=true` and `TURNSTILE_SECRET_KEY` in production; local/tests default to disabled.

---

## Eligibility & legal (Phase 6)

- Central authority: `apps/web/src/server/modules/eligibility/eligibility.service.ts`.
- **Every play path** must call eligibility assertions — not only at login.
- Enforced today on `POST /attempts/free/claim` and `POST /guesses` (before token mint/consume).
- Server evaluates jurisdiction rules from DB; frontend declarations are inputs only, never truth.
- Unknown/unsupported jurisdiction → block (`ELIGIBILITY_JURISDICTION_NOT_SUPPORTED` / `PROFILE_INCOMPLETE`).
- MVP: regions with `sponsor_ad_allowed=false` block **all** prize participation (free claim, guess submit, sponsor sessions).
- Legal acceptance stored append-only with document version + jurisdiction snapshots; IP/user-agent hashed.
- Admin jurisdiction/legal mutations require audit logs (id/version/status snapshots only).

---

## Sponsor ad validation (Phase 4)

- **Never trust client watch duration or start time.** Elapsed time is computed from server `started_at` to server `now`.
- **Heartbeats are analytics only** — they do not prove completion.
- **Tokens are minted only on valid `/complete`** after server-side rule checks.
- **One completed session → one `sponsor_ad` token** per user per draw (DB unique + transactional claim).
- **Concurrent complete requests** use atomic session status transition + unique token constraint.
- **Started sessions expire after 30 minutes**; expired sessions cannot complete (`POST /api/v1/internal/cron/expire-ad-sessions`).
- **Prepayment required** before campaign status can become `live` or `scheduled`.
- **User-facing serializers** must not expose prepayment fields, fraud hashes, or draw secrets.
- **IP and device fingerprint** stored as hashes only.
- **Google/passive ads** have no token mint path in this phase.

---

## Winner selection (Phase 5)

- Winners computed **only after reveal** with verified commit hash (`HASH_VERIFICATION_FAILED` aborts compute).
- Ranking is server-side only: `absolute_delta = abs(guess - secret)`, then `submitted_at`, co-winners on exact ms match.
- `winner_computed_at` + transactional `FOR UPDATE` lock prevent duplicate winner rows under concurrent admin/cron compute.
- Public `GET /results/:dateUtc` exposes anonymized winner summary and **only the authenticated user's own guesses** — no full leaderboard.
- Before reveal: no `secretNumber`/`salt`/delta/rank in public result responses (`DRAW_NOT_REVEALED` / `RESULT_NOT_COMPUTED`).
- Winner records start as `pending_review`; no payout, KYC, or notification in this phase.
- Admin ranking endpoint requires revealed + computed draw; never exposes secrets pre-reveal.

See also: `docs/PRODUCT_SPEC.md`, `docs/BACKEND_ARCHITECTURE_PLAN.md`.
