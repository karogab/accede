import { prisma } from "../../db/prisma";
import type { AuthenticatedUser } from "@accede/shared";
import type { UpdateProfileInput } from "@accede/shared";
import { parseDateOfBirth } from "../eligibility/age";
import { resolveUserJurisdiction } from "../eligibility/eligibility.service";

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

export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput,
) {
  const existing = await prisma.userProfile.findUnique({ where: { userId } });
  const countryCode = input.countryCode ?? existing?.countryCode ?? null;
  const regionCode =
    input.regionCode !== undefined
      ? input.regionCode
      : (existing?.regionCode ?? null);
  const dateOfBirth = input.dateOfBirth
    ? parseDateOfBirth(input.dateOfBirth)
    : existing?.dateOfBirth ?? null;
  const residencyCountryCode =
    input.residencyCountryCode ??
    existing?.residencyCountryCode ??
    countryCode;

  let jurisdictionId: string | null = existing?.jurisdictionId ?? null;
  if (countryCode) {
    const jurisdiction = await resolveUserJurisdiction({
      countryCode,
      regionCode,
      dateOfBirth,
      residencyCountryCode,
      jurisdictionId: null,
    });
    jurisdictionId = jurisdiction?.id ?? null;
  }

  return prisma.userProfile.upsert({
    where: { userId },
    create: {
      userId,
      countryCode,
      regionCode,
      dateOfBirth,
      residencyCountryCode,
      residencyDeclaredAt: residencyCountryCode ? new Date() : null,
      jurisdictionId,
    },
    update: {
      ...(input.countryCode !== undefined
        ? { countryCode: input.countryCode }
        : {}),
      ...(input.regionCode !== undefined
        ? { regionCode: input.regionCode ?? null }
        : {}),
      ...(input.dateOfBirth !== undefined
        ? { dateOfBirth: parseDateOfBirth(input.dateOfBirth) }
        : {}),
      ...(input.residencyCountryCode !== undefined
        ? {
            residencyCountryCode: input.residencyCountryCode,
            residencyDeclaredAt: new Date(),
          }
        : {}),
      jurisdictionId,
    },
  });
}
