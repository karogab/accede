import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { checkDatabaseConnection } from "@accede/database";
import { POST as claimFreeAttempt } from "../../../../app/api/v1/attempts/free/claim/route";
import { POST as submitGuessRoute } from "../../../../app/api/v1/guesses/route";
import { POST as createDrawRoute } from "../../../../app/api/v1/admin/draws/route";
import { POST as commitDrawRoute } from "../../../../app/api/v1/admin/draws/[id]/commit/route";
import { POST as activateDrawRoute } from "../../../../app/api/v1/admin/draws/[id]/activate/route";
import { POST as createCampaignRoute } from "../../../../app/api/v1/admin/sponsor-campaigns/route";
import { POST as recordPrepaymentRoute } from "../../../../app/api/v1/admin/sponsor-campaigns/[id]/record-prepayment/route";
import { POST as setCampaignStatusRoute } from "../../../../app/api/v1/admin/sponsor-campaigns/[id]/status/route";
import { POST as startSessionRoute } from "../../../../app/api/v1/sponsor/sessions/route";
import { POST as completeSessionRoute } from "../../../../app/api/v1/sponsor/sessions/[id]/complete/route";
import { PATCH as updateProfileRoute } from "../../../../app/api/v1/account/profile/route";
import { GET as getLegalDocumentsRoute } from "../../../../app/api/v1/legal/documents/route";
import { POST as acceptLegalRoute } from "../../../../app/api/v1/legal/acceptances/route";
import { resetEnvCache } from "../../config/env";
import { prisma } from "../../db/prisma";
import { getCurrentUtcDateString } from "../draws/draw-time";

const integrationEnabled = process.env.RUN_INTEGRATION_TESTS === "true";

function devAuthHeaders(subject: string, email: string): HeadersInit {
  return {
    "x-dev-auth-subject": subject,
    "x-dev-auth-email": email,
  };
}

function adminHeaders(): HeadersInit {
  return {
    "x-admin-api-key": process.env.ADMIN_API_KEY ?? "",
    "x-admin-email": "admin@accede.local",
    "Content-Type": "application/json",
  };
}

async function setupEligiblePlayer(subject: string, email: string) {
  await updateProfileRoute(
    new NextRequest("http://localhost/api/v1/account/profile", {
      method: "PATCH",
      headers: {
        ...devAuthHeaders(subject, email),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        countryCode: "AM",
        dateOfBirth: "1990-01-01",
        residencyCountryCode: "AM",
      }),
    }),
  );

  const docsResponse = await getLegalDocumentsRoute(
    new NextRequest(
      "http://localhost/api/v1/legal/documents?countryCode=AM&locale=en",
      { headers: devAuthHeaders(subject, email) },
    ),
  );
  const docsBody = (await docsResponse.json()) as {
    data: { documents: Array<{ id: string }> };
  };

  if (docsBody.data.documents.length > 0) {
    await acceptLegalRoute(
      new NextRequest("http://localhost/api/v1/legal/acceptances", {
        method: "POST",
        headers: {
          ...devAuthHeaders(subject, email),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentIds: docsBody.data.documents.map((doc) => doc.id),
        }),
      }),
    );
  }
}

describe.runIf(integrationEnabled)("Phase 4 sponsor integration", () => {
  const testSubject = `phase4-user-${Date.now()}`;
  const testEmail = `${testSubject}@accede.test`;
  let drawId = "";
  let campaignId = "";
  let sessionId = "";

  beforeAll(async () => {
    const dbOk = await checkDatabaseConnection();
    if (!dbOk) {
      throw new Error("Integration tests require DATABASE_URL");
    }

    process.env.AUTH_PROVIDER = "dev";
    process.env.DEV_AUTH_ENABLED = "true";
    resetEnvCache();

    const dateUtc = getCurrentUtcDateString();
    const createDraw = await createDrawRoute(
      new NextRequest("http://localhost/api/v1/admin/draws", {
        method: "POST",
        headers: adminHeaders(),
        body: JSON.stringify({ dateUtc }),
      }),
    );
    const drawBody = (await createDraw.json()) as { data: { id: string } };
    drawId = drawBody.data.id;

    await commitDrawRoute(
      new NextRequest(`http://localhost/api/v1/admin/draws/${drawId}/commit`, {
        method: "POST",
        headers: adminHeaders(),
      }),
      { params: Promise.resolve({ id: drawId }) },
    );

    await activateDrawRoute(
      new NextRequest(`http://localhost/api/v1/admin/draws/${drawId}/activate`, {
        method: "POST",
        headers: adminHeaders(),
      }),
      { params: Promise.resolve({ id: drawId }) },
    );

    await setupEligiblePlayer(testSubject, testEmail);

    const now = new Date();
    const createCampaign = await createCampaignRoute(
      new NextRequest("http://localhost/api/v1/admin/sponsor-campaigns", {
        method: "POST",
        headers: adminHeaders(),
        body: JSON.stringify({
          title: "Phase 4 Test Campaign",
          sponsorName: "Test Sponsor",
          mediaType: "video",
          mediaUrl: "https://cdn.example.com/phase4-ad.mp4",
          targetUrl: "https://example.com/sponsor",
          startAt: new Date(now.getTime() - 60_000).toISOString(),
          endAt: new Date(now.getTime() + 86_400_000).toISOString(),
          durationSeconds: 5,
          skippable: false,
          completionRule: "full_duration",
        }),
      }),
    );
    const campaignBody = (await createCampaign.json()) as {
      data: { id: string };
    };
    campaignId = campaignBody.data.id;

    await recordPrepaymentRoute(
      new NextRequest(
        `http://localhost/api/v1/admin/sponsor-campaigns/${campaignId}/record-prepayment`,
        {
          method: "POST",
          headers: adminHeaders(),
          body: JSON.stringify({
            prepaymentAmount: "100.00",
            prepaymentCurrency: "USD",
            prepaymentReceivedAt: now.toISOString(),
            prepaymentReference: "phase4-test-ref",
          }),
        },
      ),
      { params: Promise.resolve({ id: campaignId }) },
    );

    await setCampaignStatusRoute(
      new NextRequest(
        `http://localhost/api/v1/admin/sponsor-campaigns/${campaignId}/status`,
        {
          method: "POST",
          headers: adminHeaders(),
          body: JSON.stringify({ status: "live" }),
        },
      ),
      { params: Promise.resolve({ id: campaignId }) },
    );
  });

  afterAll(async () => {
    if (drawId) {
      await prisma.analyticsEvent.deleteMany({ where: { drawId } });
      await prisma.guess.deleteMany({ where: { drawId } });
      await prisma.attemptToken.deleteMany({ where: { drawId } });
      await prisma.adViewSession.deleteMany({ where: { drawId } });
      await prisma.dailyDraw.deleteMany({ where: { id: drawId } });
    }
    if (campaignId) {
      await prisma.sponsorCampaign.deleteMany({ where: { id: campaignId } });
    }
    await prisma.$disconnect();
    process.env.AUTH_PROVIDER = "none";
    process.env.DEV_AUTH_ENABLED = "false";
    resetEnvCache();
  });

  it("rejects unauthenticated session start", async () => {
    const response = await startSessionRoute(
      new NextRequest("http://localhost/api/v1/sponsor/sessions", {
        method: "POST",
      }),
    );
    const body = (await response.json()) as { error: { code: string } };
    expect(response.status).toBe(401);
    expect(body.error.code).toBe("AUTH_REQUIRED");
  });

  it("starts session without minting token", async () => {
    const response = await startSessionRoute(
      new NextRequest("http://localhost/api/v1/sponsor/sessions", {
        method: "POST",
        headers: devAuthHeaders(testSubject, testEmail),
      }),
    );
    const body = (await response.json()) as {
      data: { session: { sessionId: string; durationSeconds: number } };
    };

    expect(response.status).toBe(201);
    expect(body.data.session.durationSeconds).toBe(5);
    sessionId = body.data.session.sessionId;

    const tokenCount = await prisma.attemptToken.count({
      where: { drawId, source: "sponsor_ad" },
    });
    expect(tokenCount).toBe(0);

    const json = JSON.stringify(body);
    expect(json).not.toContain("secretNumber");
    expect(json).not.toContain("prepayment");
  });

  it("rejects too-fast completion", async () => {
    const response = await completeSessionRoute(
      new NextRequest(
        `http://localhost/api/v1/sponsor/sessions/${sessionId}/complete`,
        {
          method: "POST",
          headers: {
            ...devAuthHeaders(testSubject, testEmail),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ skipUsed: false }),
        },
      ),
      { params: Promise.resolve({ id: sessionId }) },
    );
    const body = (await response.json()) as { error: { code: string } };
    expect(response.status).toBe(422);
    expect(body.error.code).toBe("SPONSOR_COMPLETION_TOO_FAST");
  });

  it("completes after required elapsed time and mints sponsor token", async () => {
    await prisma.adViewSession.update({
      where: { id: sessionId },
      data: {
        startedAt: new Date(Date.now() - 6_000),
        status: "started",
      },
    });

    const response = await completeSessionRoute(
      new NextRequest(
        `http://localhost/api/v1/sponsor/sessions/${sessionId}/complete`,
        {
          method: "POST",
          headers: {
            ...devAuthHeaders(testSubject, testEmail),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ skipUsed: false }),
        },
      ),
      { params: Promise.resolve({ id: sessionId }) },
    );
    const body = (await response.json()) as {
      data: { token: { id: string; source: string } };
    };

    expect(response.status).toBe(201);
    expect(body.data.token.source).toBe("sponsor_ad");

    const tokenCount = await prisma.attemptToken.count({
      where: { drawId, source: "sponsor_ad" },
    });
    expect(tokenCount).toBe(1);
  });

  it("double completion does not mint duplicate token", async () => {
    const response = await completeSessionRoute(
      new NextRequest(
        `http://localhost/api/v1/sponsor/sessions/${sessionId}/complete`,
        {
          method: "POST",
          headers: {
            ...devAuthHeaders(testSubject, testEmail),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ skipUsed: false }),
        },
      ),
      { params: Promise.resolve({ id: sessionId }) },
    );

    expect([200, 201, 409]).toContain(response.status);
    const tokenCount = await prisma.attemptToken.count({
      where: { drawId, source: "sponsor_ad" },
    });
    expect(tokenCount).toBe(1);
  });

  it("concurrent completion creates exactly one sponsor token", async () => {
    const subject = `phase4-concurrency-${Date.now()}`;
    const email = `${subject}@accede.test`;
    await setupEligiblePlayer(subject, email);

    const start = await startSessionRoute(
      new NextRequest("http://localhost/api/v1/sponsor/sessions", {
        method: "POST",
        headers: devAuthHeaders(subject, email),
      }),
    );
    const startBody = (await start.json()) as {
      data: { session: { sessionId: string } };
    };
    const concurrentSessionId = startBody.data.session.sessionId;

    await prisma.adViewSession.update({
      where: { id: concurrentSessionId },
      data: { startedAt: new Date(Date.now() - 6_000) },
    });

    const complete = () =>
      completeSessionRoute(
        new NextRequest(
          `http://localhost/api/v1/sponsor/sessions/${concurrentSessionId}/complete`,
          {
            method: "POST",
            headers: {
              ...devAuthHeaders(subject, email),
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ skipUsed: false }),
          },
        ),
        { params: Promise.resolve({ id: concurrentSessionId }) },
      );

    await Promise.all([complete(), complete()]);

    const user = await prisma.user.findUnique({ where: { email } });
    const tokenCount = await prisma.attemptToken.count({
      where: { drawId, source: "sponsor_ad", userId: user!.id },
    });
    expect(tokenCount).toBe(1);
  });

  it("sponsor token works with guess submission alongside free token", async () => {
    const freeClaim = await claimFreeAttempt(
      new NextRequest("http://localhost/api/v1/attempts/free/claim", {
        method: "POST",
        headers: devAuthHeaders(testSubject, testEmail),
      }),
    );
    expect(freeClaim.status).toBe(201);

    const sponsorToken = await prisma.attemptToken.findFirst({
      where: { drawId, source: "sponsor_ad" },
    });
    expect(sponsorToken).toBeTruthy();

    const guessResponse = await submitGuessRoute(
      new NextRequest("http://localhost/api/v1/guesses", {
        method: "POST",
        headers: {
          ...devAuthHeaders(testSubject, testEmail),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          attemptTokenId: sponsorToken!.id,
          guessNumber: 4242,
        }),
      }),
    );
    expect(guessResponse.status).toBe(201);

    const freeCount = await prisma.attemptToken.count({
      where: { drawId, source: "free" },
    });
    const sponsorCount = await prisma.attemptToken.count({
      where: { drawId, source: "sponsor_ad" },
    });
    expect(freeCount).toBe(1);
    expect(sponsorCount).toBe(1);
  });

  it("user cannot complete another users session", async () => {
    const otherSubject = `phase4-other-${Date.now()}`;
    const otherEmail = `${otherSubject}@accede.test`;
    await setupEligiblePlayer(otherSubject, otherEmail);

    const start = await startSessionRoute(
      new NextRequest("http://localhost/api/v1/sponsor/sessions", {
        method: "POST",
        headers: devAuthHeaders(otherSubject, otherEmail),
      }),
    );
    const startBody = (await start.json()) as {
      data: { session: { sessionId: string } };
    };

    await prisma.adViewSession.update({
      where: { id: startBody.data.session.sessionId },
      data: { startedAt: new Date(Date.now() - 6_000) },
    });

    const response = await completeSessionRoute(
      new NextRequest(
        `http://localhost/api/v1/sponsor/sessions/${startBody.data.session.sessionId}/complete`,
        {
          method: "POST",
          headers: {
            ...devAuthHeaders(testSubject, testEmail),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ skipUsed: false }),
        },
      ),
      { params: Promise.resolve({ id: startBody.data.session.sessionId }) },
    );
    const body = (await response.json()) as { error: { code: string } };
    expect(response.status).toBe(403);
    expect(body.error.code).toBe("SPONSOR_SESSION_NOT_OWNED");
  });
});

describe.skipIf(integrationEnabled)("Phase 4 integration skipped", () => {
  it("set RUN_INTEGRATION_TESTS=true with DATABASE_URL to run Phase 4 integration tests", () => {
    expect(true).toBe(true);
  });
});
