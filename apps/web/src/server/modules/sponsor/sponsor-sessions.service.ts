import type { CompleteSponsorSessionInput } from "@accede/shared";
import {
  AppError,
  SPONSOR_ANALYTICS_EVENTS,
  SPONSOR_SESSION_EXPIRY_MS,
} from "@accede/shared";
import { findActiveDraw, resolveDrawByDateParam } from "../attempts/attempts.service";
import {
  assertCanParticipate,
  assertSponsorAdAllowed,
} from "../eligibility/eligibility.service";
import { validateAdCompletion } from "./sponsor-completion";
import { recordAnalyticsEvent } from "./sponsor.analytics";
import {
  sponsorCompletionTooFastError,
  sponsorNoActiveDrawError,
  sponsorNoLiveCampaignError,
  sponsorSessionAlreadyCompletedError,
  sponsorSessionExpiredError,
  sponsorSessionInvalidStateError,
  sponsorSessionNotFoundError,
  sponsorSessionNotOwnedError,
  sponsorTokenAlreadyExistsError,
} from "./sponsor.errors";
import * as campaignsRepository from "./sponsor-campaigns.repository";
import * as sessionsRepository from "./sponsor-sessions.repository";
import {
  serializeAdViewSessionAdmin,
  serializeAdViewSessionUser,
  serializeSponsorCampaignUser,
  serializeSponsorTokenUser,
} from "./sponsor.serializer";

export interface SessionContext {
  ipHash?: string | null;
  deviceFingerprintHash?: string | null;
}

function isSessionExpired(startedAt: Date, now: Date): boolean {
  return now.getTime() - startedAt.getTime() > SPONSOR_SESSION_EXPIRY_MS;
}

async function assertSessionAccess(
  sessionId: string,
  userId: string,
) {
  const session = await sessionsRepository.findSessionById(sessionId);
  if (!session) {
    throw sponsorSessionNotFoundError();
  }
  if (session.userId !== userId) {
    throw sponsorSessionNotOwnedError();
  }
  return session;
}

export async function startSponsorSession(
  userId: string,
  context: SessionContext,
  now = new Date(),
) {
  const draw = await findActiveDraw(now);
  if (!draw) {
    throw sponsorNoActiveDrawError();
  }

  await assertCanParticipate(userId, now);
  await assertSponsorAdAllowed(userId, now);

  const existingToken = await sessionsRepository.findSponsorTokenForUserDraw(
    userId,
    draw.id,
  );
  if (existingToken) {
    throw sponsorTokenAlreadyExistsError();
  }

  const completedSession =
    await sessionsRepository.findCompletedSessionForUserDraw(userId, draw.id);
  if (completedSession) {
    throw sponsorSessionAlreadyCompletedError();
  }

  const startedSession = await sessionsRepository.findStartedSessionForUserDraw(
    userId,
    draw.id,
  );
  if (startedSession) {
    if (isSessionExpired(startedSession.startedAt, now)) {
      await sessionsRepository.markSessionInvalid(
        startedSession.id,
        "Session expired before completion",
        now.getTime() - startedSession.startedAt.getTime(),
        false,
        now,
      );
    } else {
      const campaign = await campaignsRepository.findCampaignById(
        startedSession.campaignId,
      );
      if (campaign) {
        return {
          session: serializeSponsorCampaignUser(startedSession, campaign),
        };
      }
    }
  }

  const campaign = await campaignsRepository.findLiveCampaign(now);
  if (!campaign) {
    throw sponsorNoLiveCampaignError();
  }

  const session = await sessionsRepository.createAdViewSession({
    user: { connect: { id: userId } },
    campaign: { connect: { id: campaign.id } },
    draw: { connect: { id: draw.id } },
    status: "started",
    startedAt: now,
    clientIpHash: context.ipHash ?? null,
    deviceFingerprintHash: context.deviceFingerprintHash ?? null,
  });

  await recordAnalyticsEvent({
    eventName: SPONSOR_ANALYTICS_EVENTS.SESSION_STARTED,
    occurredAt: now,
    userId,
    campaignId: campaign.id,
    drawId: draw.id,
    sessionId: session.id,
    ipHash: context.ipHash ?? null,
  });

  return {
    session: serializeSponsorCampaignUser(session, campaign),
  };
}

export async function heartbeatSponsorSession(
  sessionId: string,
  userId: string,
  context: SessionContext,
  now = new Date(),
) {
  const session = await assertSessionAccess(sessionId, userId);
  if (session.status !== "started") {
    throw sponsorSessionInvalidStateError();
  }
  if (isSessionExpired(session.startedAt, now)) {
    throw sponsorSessionExpiredError();
  }

  await recordAnalyticsEvent({
    eventName: SPONSOR_ANALYTICS_EVENTS.HEARTBEAT,
    occurredAt: now,
    userId,
    campaignId: session.campaignId,
    drawId: session.drawId,
    sessionId: session.id,
    ipHash: context.ipHash ?? null,
  });

  return { accepted: true };
}

export async function completeSponsorSession(
  sessionId: string,
  userId: string,
  input: CompleteSponsorSessionInput,
  context: SessionContext,
  now = new Date(),
) {
  const session = await assertSessionAccess(sessionId, userId);

  if (session.status === "completed") {
    const existingToken = await sessionsRepository.findSponsorTokenForUserDraw(
      userId,
      session.drawId,
    );
    if (existingToken) {
      return { token: serializeSponsorTokenUser(existingToken) };
    }
    throw sponsorSessionAlreadyCompletedError();
  }

  if (session.status !== "started") {
    throw sponsorSessionInvalidStateError();
  }

  if (isSessionExpired(session.startedAt, now)) {
    await sessionsRepository.markSessionInvalid(
      session.id,
      "Session expired before completion",
      now.getTime() - session.startedAt.getTime(),
      input.skipUsed,
      now,
    );
    throw sponsorSessionExpiredError();
  }

  const draw = await findActiveDraw(now);
  if (!draw || draw.id !== session.drawId) {
    throw sponsorNoActiveDrawError();
  }

  await assertCanParticipate(userId, now);
  await assertSponsorAdAllowed(userId, now);

  const elapsedMs = now.getTime() - session.startedAt.getTime();

  try {
    if (!validateAdCompletion(session.campaign, elapsedMs, input.skipUsed)) {
      throw sponsorCompletionTooFastError();
    }
  } catch (error) {
    if (error instanceof AppError) {
      await sessionsRepository.markSessionInvalid(
        session.id,
        "Completion requirements not met",
        elapsedMs,
        input.skipUsed,
        now,
      );
      await recordAnalyticsEvent({
        eventName: SPONSOR_ANALYTICS_EVENTS.INVALID,
        occurredAt: now,
        userId,
        campaignId: session.campaignId,
        drawId: session.drawId,
        sessionId: session.id,
        properties: { reason: "completion_too_fast" },
        ipHash: context.ipHash ?? null,
      });
    }
    throw error;
  }

  const existingToken = await sessionsRepository.findSponsorTokenForUserDraw(
    userId,
    session.drawId,
  );
  if (existingToken) {
    return { token: serializeSponsorTokenUser(existingToken) };
  }

  try {
    const result = await sessionsRepository.completeSessionAndMintToken({
      sessionId: session.id,
      userId,
      drawId: session.drawId,
      watchDurationMs: elapsedMs,
      skipUsed: input.skipUsed,
      now,
    });

    if (result.created) {
      await recordAnalyticsEvent({
        eventName: SPONSOR_ANALYTICS_EVENTS.COMPLETED,
        occurredAt: now,
        userId,
        campaignId: session.campaignId,
        drawId: session.drawId,
        sessionId: session.id,
        ipHash: context.ipHash ?? null,
      });
      await recordAnalyticsEvent({
        eventName: SPONSOR_ANALYTICS_EVENTS.TOKEN_MINTED,
        occurredAt: now,
        userId,
        campaignId: session.campaignId,
        drawId: session.drawId,
        sessionId: session.id,
        properties: { tokenId: result.token.id },
        ipHash: context.ipHash ?? null,
      });
    }

    return { token: serializeSponsorTokenUser(result.token) };
  } catch (error) {
    if (error instanceof Error && error.message === "SESSION_CLAIM_FAILED") {
      const token = await sessionsRepository.findSponsorTokenForUserDraw(
        userId,
        session.drawId,
      );
      if (token) {
        return { token: serializeSponsorTokenUser(token) };
      }
      throw sponsorSessionInvalidStateError();
    }
    throw error;
  }
}

export async function trackSponsorClick(
  sessionId: string,
  userId: string,
  context: SessionContext,
  now = new Date(),
) {
  const session = await assertSessionAccess(sessionId, userId);

  await recordAnalyticsEvent({
    eventName: SPONSOR_ANALYTICS_EVENTS.CLICK,
    occurredAt: now,
    userId,
    campaignId: session.campaignId,
    drawId: session.drawId,
    sessionId: session.id,
    ipHash: context.ipHash ?? null,
  });

  return { targetUrl: session.campaign.targetUrl };
}

export async function getMySponsorSession(
  userId: string,
  drawDateUtc: string | undefined,
  now = new Date(),
) {
  const draw = await resolveDrawByDateParam(drawDateUtc, now);
  if (!draw) {
    return { session: null };
  }

  const session = await sessionsRepository.findUserSessionForDraw(
    userId,
    draw.id,
  );
  if (!session) {
    return { session: null };
  }

  const token = session.attemptTokenId
    ? await sessionsRepository.findSponsorTokenForUserDraw(userId, draw.id)
    : null;

  return {
    session: serializeAdViewSessionUser(session, token),
  };
}

export async function listAdSessionsAdmin(options: {
  page: number;
  pageSize: number;
  status?: "started" | "completed" | "invalid" | "expired";
  drawId?: string;
  userId?: string;
  campaignId?: string;
}) {
  const skip = (options.page - 1) * options.pageSize;
  const { sessions, total } = await sessionsRepository.listSessionsAdmin({
    status: options.status,
    drawId: options.drawId,
    userId: options.userId,
    campaignId: options.campaignId,
    skip,
    take: options.pageSize,
  });

  return {
    sessions: sessions.map(serializeAdViewSessionAdmin),
    pagination: {
      page: options.page,
      pageSize: options.pageSize,
      total,
      totalPages: Math.ceil(total / options.pageSize),
    },
  };
}
