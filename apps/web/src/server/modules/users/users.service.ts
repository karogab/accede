import { prisma } from "../../db/prisma";
import type { AuthenticatedUser } from "@accede/shared";

export async function findUserByAuth(
  authProvider: string,
  authSubject: string,
) {
  return prisma.user.findUnique({
    where: {
      authProvider_authSubject: {
        authProvider,
        authSubject,
      },
    },
    include: { profile: true },
  });
}

export async function upsertUserFromAuth(input: {
  email: string;
  authProvider: string;
  authSubject: string;
  emailVerified?: boolean;
  displayName?: string;
}) {
  return prisma.user.upsert({
    where: {
      authProvider_authSubject: {
        authProvider: input.authProvider,
        authSubject: input.authSubject,
      },
    },
    create: {
      email: input.email,
      authProvider: input.authProvider,
      authSubject: input.authSubject,
      emailVerifiedAt: input.emailVerified ? new Date() : null,
      profile: input.displayName
        ? { create: { displayName: input.displayName } }
        : { create: {} },
    },
    update: {
      email: input.email,
      emailVerifiedAt: input.emailVerified ? new Date() : undefined,
    },
    include: { profile: true },
  });
}

export async function getUserProfile(userId: string) {
  return prisma.userProfile.findUnique({ where: { userId } });
}

export async function ensureUserRecord(user: AuthenticatedUser) {
  return upsertUserFromAuth({
    email: user.email,
    authProvider: user.authProvider,
    authSubject: user.authSubject,
    emailVerified: user.emailVerified,
  });
}
