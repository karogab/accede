import type { AuthenticatedUser } from "@accede/shared";
import type { NextRequest } from "next/server";

export interface AuthAdapter {
  getAuthenticatedUser(request: NextRequest): Promise<AuthenticatedUser | null>;
}

export const AUTH_PROVIDER_TODO =
  "TODO: Integrate production auth provider (Clerk, Auth0, or Better Auth). Do not use dev auth in production.";
