# Accede — Operational Runbooks

**Audience:** on-call engineer / ops. **Assumptions:** production is Vercel + Neon (PostgreSQL) + Upstash (Redis). All timestamps are UTC.

General principles:

- Every mutating action is audited (`audit_logs`). Check there first when reconstructing what happened.
- Cron endpoints are idempotent and Redis-locked; re-running them is safe.
- Never read/write secrets (`secret_number`, `salt`) before a draw is revealed.

---

## 1. Reveal failure runbook

**Symptom:** a draw is `closed` past its reveal time but not `revealed`, or `reveal-draws` cron errors.

1. Check cron health: `POST /api/v1/internal/cron/reveal-draws` with `Authorization: Bearer $CRON_SECRET`. A `{ "skipped": true, "reason": "lock_not_acquired" }` means another run holds the lock — wait and retry.
2. Inspect the draw via `GET /api/v1/admin/draws` (needs `draws.read`). Confirm state is `closed` and the UTC window ended.
3. If the automated job keeps failing, run the admin reveal for the specific draw (`draws.lifecycle`). Verify the commit hash matches before/after (the service recomputes `SHA256("v1|draw_id|date_utc|min|max|secret|salt")`).
4. If `HASH_VERIFICATION_FAILED` appears during compute-winners, **stop** — do not force. Escalate to engineering; a mismatch means data integrity risk. Do not publish winners.
5. After reveal, run `POST /internal/cron/compute-winners` (idempotent).

**Never** expose `secret_number`/`salt` in tickets, logs, or chat.

---

## 2. Cron failure runbook

**Symptom:** scheduled job did not run, or returns non-200.

1. `401 CRON_UNAUTHORIZED` → `CRON_SECRET` missing/short/mismatched in Vercel env. Fix the env var (min 32 chars) and redeploy. Vercel Cron auto-sends `Authorization: Bearer $CRON_SECRET`.
2. `{ skipped: true, reason: "lock_not_acquired" }` → benign; another invocation is running. No action.
3. `503 SERVICE_NOT_CONFIGURED` on user endpoints → Redis outage with production fail-closed rate limiting. See runbook 6.
4. Manual re-run: all cron routes accept both `GET` (Vercel) and `POST` (manual). Example:
   `curl -X POST "$BASE/api/v1/internal/cron/close-draws" -H "Authorization: Bearer $CRON_SECRET"`.
5. Jobs are idempotent — re-running never double-processes.

Cron schedule source of truth: `apps/web/vercel.json`.

---

## 3. Payout dispute runbook

**Symptom:** winner disputes amount, status, or non-payment.

1. Find the payout: `GET /api/v1/admin/payouts?...` then `GET /api/v1/admin/payouts/:id` (`payouts.read`).
2. Review the audit trail for that payout entity in `GET /api/v1/admin/audit-logs?entityType=payout_request&entityId=...`.
3. Status meanings:
   - `zero_net` → net ≤ 0 or below `PAYOUT_MINIMUM_THRESHOLD`; winner receives nothing and prize does **not** cascade. This is a product rule — communicate clearly.
   - `forfeited`/`expired` → deadlines missed or ineligibility; next valid ranked participant was promoted.
   - `rejected` → manual finance/compliance decision; reason recorded.
4. Deduction math: `net = gross − tax − fees − conversion − other`. Re-verify via the `deductions` audit entry.
5. Corrections require finance/superadmin and must go through the documented endpoints (deductions → approve → mark-paid). Never edit the DB directly for money without an audit entry.
6. Sanctions/KYC failure → keep `rejected`/`forfeited`; do **not** pay. Escalate to compliance.

---

## 4. Jurisdiction emergency block runbook

**Symptom:** legal requires immediate block of a region.

1. `PATCH /api/v1/admin/jurisdictions/:id` (`jurisdictions.write`) to set the blocking flags (e.g. disable participation / sponsor ad / payout as required).
2. Eligibility is evaluated server-side on every play path (claim, guess, sponsor session), so the block takes effect immediately for new actions.
3. If an entire region must be removed, set it unsupported → users get `ELIGIBILITY_JURISDICTION_NOT_SUPPORTED`.
4. Verify with `POST /api/v1/eligibility/check` using a representative profile.
5. Record the legal instruction reference in the change (audit log captures the mutation).

---

## 5. Sponsor campaign pause runbook

**Symptom:** sponsor/legal requests a campaign stop.

1. `PATCH /api/v1/admin/sponsor-campaigns/:id/status` (`sponsor_campaigns.status`) → set `paused`.
2. Paused campaigns are not selected for new ad sessions; in-flight sessions expire naturally (30 min) or via `expire-ad-sessions` cron.
3. Confirm no new sponsor tokens mint: check `GET /api/v1/admin/analytics/campaigns/:id` `attemptsGenerated` stops increasing.
4. Billing/prepayment fields are visible only to finance/superadmin.

---

## 6. Redis / rate-limit outage runbook

**Symptom:** `503 SERVICE_NOT_CONFIGURED` on high-abuse endpoints in production.

1. This is the **intended fail-closed** behavior when the rate-limit backend (Upstash) is unreachable in production.
2. Verify Upstash status and `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`.
3. Temporary mitigation (only if abuse risk is acceptable): set `RATE_LIMIT_FAIL_OPEN=true` and redeploy. Revert once Redis recovers.
4. Cron locks also depend on Redis; without it, `withRedisLock` falls through and runs unlocked (idempotency still protects correctness).

---

## 7. Database backup / restore notes

- **Provider:** Neon. Use Neon's point-in-time restore (PITR) / branch-from-timestamp for recovery. Confirm retention window in the Neon console before launch.
- **Before risky migrations:** create a Neon branch as a restore point.
- **Migrations:** committed under `packages/database/prisma/migrations`. Deploy with `pnpm db:migrate:deploy` using `DIRECT_URL`.
- **Restore drill:** perform at least one restore rehearsal into a scratch branch before public beta and record RTO/RPO.
- **No secrets in backups exports** shared outside the secure environment.

---

## Escalation

| Area | Owner |
|------|-------|
| Reveal integrity / hash mismatch | Engineering (P1) |
| Payout / money correctness | Finance + Engineering |
| Sanctions / KYC | Compliance |
| Jurisdiction / legal block | Legal + Engineering |
| Infra (Neon/Upstash/Vercel) | DevOps |
