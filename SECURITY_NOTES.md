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

## Secrets & logging

**Never log:**

- Draw secrets (`secret_number`, `salt`) — future phases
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

- Rate limiting via Redis (Phase 3+)
- Idempotency keys on write endpoints
- Distributed locks for cron/reveal jobs
- Turnstile on sensitive public writes

See also: `docs/PRODUCT_SPEC.md`, `docs/BACKEND_ARCHITECTURE_PLAN.md`.
