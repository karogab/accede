import type { AuthenticatedUser } from "@accede/shared";
import { authRequiredError } from "@accede/shared";
import type { NextRequest } from "next/server";
import { isDevAuthAllowed } from "../config/env";
import type { AuthAdapter } from "./auth-adapter";

class NoneAuthAdapter implements AuthAdapter {
  async getAuthenticatedUser(_request: NextRequest): Promise<AuthenticatedUser | null> {
    return null;
  }
}

class DevAuthAdapter implements AuthAdapter {
  async getAuthenticatedUser(request: NextRequest): Promise<AuthenticatedUser | null> {
    const subject = request.headers.get("x-dev-auth-subject");
    const email = request.headers.get("x-dev-auth-email");

    if (!subject || !email) {
      return null;
    }

    return {
      id: subject,
      email: email.toLowerCase(),
      emailVerified: true,
      authProvider: "dev",
      authSubject: subject,
    };
  }
}

let cachedAdapter: AuthAdapter | undefined;

export function getAuthAdapter(): AuthAdapter {
  if (cachedAdapter) {
    return cachedAdapter;
  }

  if (isDevAuthAllowed()) {
    cachedAdapter = new DevAuthAdapter();
    return cachedAdapter;
  }

  cachedAdapter = new NoneAuthAdapter();
  return cachedAdapter;
}

export async function getCurrentUser(
  request: NextRequest,
): Promise<AuthenticatedUser | null> {
  return getAuthAdapter().getAuthenticatedUser(request);
}

export async function requireAuthenticatedUser(
  request: NextRequest,
): Promise<AuthenticatedUser> {
  const user = await getCurrentUser(request);
  if (!user) {
    throw authRequiredError();
  }
  return user;
}
