import type { AdminRole } from "@accede/shared";

/**
 * Central catalogue of admin permissions. These are coarse-grained capabilities
 * mapped onto admin routes. Roles are granted sets of these permissions below.
 *
 * payouts.* are reserved for the Phase 8 payout workflow but declared here so the
 * RBAC model is complete and finance/superadmin can be granted them up front.
 */
export const ADMIN_PERMISSIONS = {
  ADMIN_READ: "admin.read",
  ADMIN_WRITE: "admin.write",
  DRAWS_READ: "draws.read",
  DRAWS_WRITE: "draws.write",
  DRAWS_LIFECYCLE: "draws.lifecycle",
  DRAWS_COMPUTE_WINNERS: "draws.compute_winners",
  DRAWS_RANKING: "draws.ranking",
  JURISDICTIONS_READ: "jurisdictions.read",
  JURISDICTIONS_WRITE: "jurisdictions.write",
  LEGAL_DOCUMENTS_READ: "legal_documents.read",
  LEGAL_DOCUMENTS_WRITE: "legal_documents.write",
  LEGAL_ACCEPTANCES_READ: "legal_acceptances.read",
  SPONSOR_CAMPAIGNS_READ: "sponsor_campaigns.read",
  SPONSOR_CAMPAIGNS_WRITE: "sponsor_campaigns.write",
  SPONSOR_CAMPAIGNS_PREPAYMENT: "sponsor_campaigns.prepayment",
  SPONSOR_CAMPAIGNS_STATUS: "sponsor_campaigns.status",
  AD_SESSIONS_READ: "ad_sessions.read",
  ATTEMPT_TOKENS_READ: "attempt_tokens.read",
  GUESSES_READ: "guesses.read",
  WINNERS_READ: "winners.read",
  WINNERS_REVIEW: "winners.review",
  AUDIT_LOGS_READ: "audit_logs.read",
  ANALYTICS_READ: "analytics.read",
  PAYOUTS_READ: "payouts.read",
  PAYOUTS_WRITE: "payouts.write",
} as const;

export type AdminPermission =
  (typeof ADMIN_PERMISSIONS)[keyof typeof ADMIN_PERMISSIONS];

const P = ADMIN_PERMISSIONS;

/**
 * Read-only operational surface shared by readonly/support and inherited by ops.
 * Deliberately excludes payouts.read (financial/sensitive) and any *.write.
 */
const READ_ONLY_OPERATIONAL: readonly AdminPermission[] = [
  P.ADMIN_READ,
  P.DRAWS_READ,
  P.DRAWS_RANKING,
  P.JURISDICTIONS_READ,
  P.LEGAL_DOCUMENTS_READ,
  P.LEGAL_ACCEPTANCES_READ,
  P.SPONSOR_CAMPAIGNS_READ,
  P.AD_SESSIONS_READ,
  P.ATTEMPT_TOKENS_READ,
  P.GUESSES_READ,
  P.WINNERS_READ,
  P.AUDIT_LOGS_READ,
  P.ANALYTICS_READ,
];

const ALL_PERMISSIONS = Object.values(ADMIN_PERMISSIONS);

/**
 * Role → permission grants. Deny-by-default: any permission not listed for a
 * role is denied. superadmin is the only role with the full set.
 */
export const ROLE_PERMISSIONS: Record<AdminRole, ReadonlySet<AdminPermission>> =
  {
    superadmin: new Set(ALL_PERMISSIONS),
    ops: new Set<AdminPermission>([
      ...READ_ONLY_OPERATIONAL,
      P.DRAWS_WRITE,
      P.DRAWS_LIFECYCLE,
      P.DRAWS_COMPUTE_WINNERS,
      P.SPONSOR_CAMPAIGNS_WRITE,
      P.SPONSOR_CAMPAIGNS_STATUS,
      P.WINNERS_REVIEW,
    ]),
    finance: new Set<AdminPermission>([
      P.ADMIN_READ,
      P.SPONSOR_CAMPAIGNS_READ,
      P.SPONSOR_CAMPAIGNS_PREPAYMENT,
      P.WINNERS_READ,
      P.WINNERS_REVIEW,
      P.AUDIT_LOGS_READ,
      P.ANALYTICS_READ,
      P.PAYOUTS_READ,
      P.PAYOUTS_WRITE,
    ]),
    support: new Set<AdminPermission>([
      ...READ_ONLY_OPERATIONAL,
      P.PAYOUTS_READ,
    ]),
    readonly: new Set<AdminPermission>(READ_ONLY_OPERATIONAL),
  };

export function roleHasPermission(
  role: AdminRole,
  permission: AdminPermission,
): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function permissionsForRole(role: AdminRole): AdminPermission[] {
  return Array.from(ROLE_PERMISSIONS[role] ?? []);
}
