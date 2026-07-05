export type ActorType = "admin" | "system" | "user";

export type UserStatus = "active" | "suspended" | "closed";

export type AdminRole =
  | "superadmin"
  | "ops"
  | "finance"
  | "support"
  | "readonly";

export type AdminStatus = "active" | "suspended";

export type KycStatus = "none" | "pending" | "approved" | "rejected";

export interface AuthenticatedUser {
  id: string;
  email: string;
  emailVerified: boolean;
  authProvider: string;
  authSubject: string;
}

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  role: AdminRole;
  mfaEnabled: boolean;
}
