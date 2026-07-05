# Accede — Security Review (self-assessment)

This is an internal engineering self-review against the OWASP API Security Top 10. It is **not** a substitute for an external penetration test (still an open launch blocker). Last updated at Phase 10.

---

## OWASP API Top 10 (2023) self-assessment

| # | Risk | State | Notes |
|---|------|-------|-------|
| API1 | Broken object level authorization | ✅ | User endpoints scope by authenticated user id (own payouts/guesses/results only). Admin reads via RBAC permissions. |
| API2 | Broken authentication | ⚠️ | Admin = API key + active `admin_users` row; cron = `CRON_SECRET`. **Production user auth provider undecided** (dev auth blocked in prod). |
| API3 | Broken object property level authorization | ✅ | Explicit serializers everywhere; no raw Prisma objects. Sponsor billing only for finance/superadmin. No secret/salt pre-reveal. |
| API4 | Unrestricted resource consumption | ✅ | Fixed-window rate limits on high-abuse endpoints; admin lists paginated (max 100); prod fail-closed on limiter outage. |
| API5 | Broken function level authorization | ✅ | Deny-by-default RBAC on all `/admin/*`; `payouts.write` limited to finance/superadmin. |
| API6 | Unrestricted access to sensitive business flows | ⚠️ | Turnstile available on guess + sponsor start (enable in prod). Fraud/multi-account heuristics not yet implemented. |
| API7 | Server-side request forgery | ✅ | No user-controlled outbound URLs except Cloudflare siteverify (fixed host). |
| API8 | Security misconfiguration | ✅ | Security headers (no-store, nosniff, frame-deny, referrer); no stack traces in prod JSON; env validated via zod at boot. |
| API9 | Improper inventory management | ✅ | Single versioned API surface (`/api/v1`); endpoints documented in README/BACKEND_PHASES. |
| API10 | Unsafe consumption of 3rd-party APIs | ✅ | Turnstile response validated; no vendor payment/KYC integration in MVP. |

---

## Data protection

- **No raw IPs** stored — hashed with `IP_HASH_SECRET` before persistence.
- **No raw device fingerprints** — hashed only.
- **No plaintext secrets/passwords** — no custom password auth exists.
- **Draw secrets** (`secret_number`, `salt`) never serialized or logged before reveal; audit uses `serializeAuditDrawState()`.
- **No raw KYC documents** in the database — manual/off-platform per runbook.
- **CSV exports** are aggregate-only, PII-free, and formula-injection guarded.
- **Logs** are structured and must never contain secrets/PII (enforced by convention; error responses are generic).

---

## Authentication & authorization

- Player and admin auth are separate namespaces.
- Dev auth requires a triple gate (`NODE_ENV=development` + `DEV_AUTH_ENABLED=true` + `AUTH_PROVIDER=dev`) and **cannot** activate in production (tested).
- Admin RBAC: `superadmin`, `ops`, `finance`, `support`, `readonly`; deny-by-default.
- Cron: `CRON_SECRET` (≥32) via Bearer/header; denies by default if missing/short in all environments.

---

## Known gaps / open items (must not be hidden)

1. **Production user/admin auth provider** not chosen — hard launch blocker.
2. **No external penetration test** performed.
3. **Fraud module** (multi-account, replay nonce, device heuristics) is placeholder; `fraudFilteredViews` is 0.
4. **No load testing** of hot paths (guess submit, reveal, compute).
5. **Turnstile** off by default — must be enabled with a real secret in production.
6. **KYC/payout** are manual and not legally approved for real money.
7. **Legal jurisdiction matrix and documents** are placeholders.

See `docs/LAUNCH_CHECKLIST.md` for the full go/no-go and `SECURITY_NOTES.md` for per-phase security rules.
