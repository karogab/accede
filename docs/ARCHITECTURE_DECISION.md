# Accede — MVP Architecture Decision

**Status:** Accepted (Phase 1)  
**Date:** 2026-07-05  
**Updated:** 2026-07-05 — Neon + Upstash (no Docker)

---

## Decision

For MVP, Accede will use a **Next.js App Router full-stack** architecture deployed on **Vercel**, instead of a separate NestJS `apps/api` service.

| Aspect | Choice |
|--------|--------|
| HTTP API | Next.js Route Handlers under `apps/web/app/api/v1` |
| Business logic | `apps/web/src/server/` modules (not in route files) |
| Database | **Neon PostgreSQL** via Prisma (`packages/database`) |
| Cache / locks | **Upstash Redis** (HTTP REST; rate limits, locks — later phases) |
| Deployment | **Vercel** (primary MVP target) |
| Scheduled jobs | **Vercel Cron** (Phase 2+) |
| Shared code | `packages/shared`, `packages/config` |
| Monorepo | **pnpm workspaces** (no Turborepo in Phase 1) |
| Local dev | **Cloud Neon + Upstash** — Docker not required |

---

## Rationale

- Single deployable unit reduces MVP operational complexity.
- Shared TypeScript types between frontend and backend.
- Vercel-native deployment path for a global consumer product.
- Neon + Upstash are serverless-friendly and match Vercel production.
- Route handlers stay thin; domain logic remains extractable.

---

## Boundaries

1. **Route handlers** parse requests, call services, return envelopes — no business logic dumps.
2. **`src/server/modules/`** owns domain rules (draws, attempts, etc. in future phases).
3. **Future extraction:** If admin/fraud/cron complexity outgrows serverless limits, `src/server` can move to a standalone `apps/api` without changing domain modules.

---

## Infrastructure assumptions

- **Neon PostgreSQL** is the source of truth (`DATABASE_URL` pooled, `DIRECT_URL` for migrations).
- **Upstash Redis** (REST) is used for cache, rate limits, and distributed locks (later phases).
- **Docker is not required** for local development or production.
- **UTC everywhere**; server timestamps only.
- **Frontend is never authoritative** for tokens, ads, guesses, or secrets.

---

## Auth (Phase 1)

- Player auth: `AuthAdapter` interface; production provider **TBD** (Clerk / Auth0 / Better Auth).
- Admin auth: separate `/api/v1/admin/*` namespace; API key + `admin_users` table.
- No custom password storage.

---

## Related documents

- `docs/BACKEND_ARCHITECTURE_PLAN.md` — schema, APIs, phases
- `docs/BACKEND_PHASES.md` — implementation phases
- `SECURITY_NOTES.md` — security rules including future draw secret isolation
