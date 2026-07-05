import { prisma } from "../../db/prisma";
import type { Prisma } from "@prisma/client";

export async function recordAnalyticsEvent(input: {
  eventName: string;
  occurredAt: Date;
  userId?: string | null;
  campaignId?: string | null;
  drawId?: string | null;
  sessionId?: string | null;
  properties?: Prisma.InputJsonValue;
  ipHash?: string | null;
}): Promise<void> {
  await prisma.analyticsEvent.create({
    data: {
      eventName: input.eventName,
      occurredAt: input.occurredAt,
      userId: input.userId ?? null,
      campaignId: input.campaignId ?? null,
      drawId: input.drawId ?? null,
      sessionId: input.sessionId ?? null,
      properties: input.properties ?? undefined,
      ipHash: input.ipHash ?? null,
    },
  });
}
