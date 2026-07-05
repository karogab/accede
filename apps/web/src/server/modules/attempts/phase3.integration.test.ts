import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { checkDatabaseConnection } from "@accede/database";
import { POST as claimFreeAttempt } from "../../../../app/api/v1/attempts/free/claim/route";
import { POST as submitGuessRoute } from "../../../../app/api/v1/guesses/route";
import { GET as listMyAttempts } from "../../../../app/api/v1/attempts/me/route";
import { GET as listMyGuesses } from "../../../../app/api/v1/guesses/me/route";
import { POST as createDrawRoute } from "../../../../app/api/v1/admin/draws/route";
import { POST as commitDrawRoute } from "../../../../app/api/v1/admin/draws/[id]/commit/route";
import { POST as activateDrawRoute } from "../../../../app/api/v1/admin/draws/[id]/activate/route";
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

describe.runIf(integrationEnabled)("Phase 3 integration", () => {
  const testSubject = `phase3-user-${Date.now()}`;
  const testEmail = `${testSubject}@accede.test`;
  let drawId = "";
  let tokenId = "";

  beforeAll(async () => {
    const dbOk = await checkDatabaseConnection();
    if (!dbOk) {
      throw new Error("Integration tests require DATABASE_URL");
    }

    process.env.AUTH_PROVIDER = "dev";
    process.env.DEV_AUTH_ENABLED = "true";
    resetEnvCache();

    const dateUtc = getCurrentUtcDateString();

    const createResponse = await createDrawRoute(
      new NextRequest("http://localhost/api/v1/admin/draws", {
        method: "POST",
        headers: adminHeaders(),
        body: JSON.stringify({ dateUtc }),
      }),
    );
    const createBody = (await createResponse.json()) as {
      data: { id: string };
    };
    drawId = createBody.data.id;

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
  });

  afterAll(async () => {
    if (drawId) {
      await prisma.guess.deleteMany({ where: { drawId } });
      await prisma.attemptToken.deleteMany({ where: { drawId } });
      await prisma.dailyDraw.deleteMany({ where: { id: drawId } });
    }
    await prisma.$disconnect();
    process.env.AUTH_PROVIDER = "none";
    process.env.DEV_AUTH_ENABLED = "false";
    resetEnvCache();
  });

  it("authenticated user can claim one free token idempotently", async () => {
    const request = new NextRequest(
      "http://localhost/api/v1/attempts/free/claim",
      {
        method: "POST",
        headers: devAuthHeaders(testSubject, testEmail),
      },
    );

    const first = await claimFreeAttempt(request);
    const firstBody = (await first.json()) as {
      data: { token: { id: string; source: string; status: string } };
    };
    expect(first.status).toBe(201);
    expect(firstBody.data.token.source).toBe("free");
    expect(firstBody.data.token.status).toBe("issued");
    tokenId = firstBody.data.token.id;

    const second = await claimFreeAttempt(
      new NextRequest("http://localhost/api/v1/attempts/free/claim", {
        method: "POST",
        headers: devAuthHeaders(testSubject, testEmail),
      }),
    );
    const secondBody = (await second.json()) as {
      data: { token: { id: string } };
    };
    expect(secondBody.data.token.id).toBe(tokenId);

    const tokenCount = await prisma.attemptToken.count({
      where: { drawId, source: "free" },
    });
    expect(tokenCount).toBe(1);
  });

  it("valid guess submission consumes token atomically", async () => {
    const request = new NextRequest("http://localhost/api/v1/guesses", {
      method: "POST",
      headers: {
        ...devAuthHeaders(testSubject, testEmail),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ attemptTokenId: tokenId, guessNumber: 5000 }),
    });

    const response = await submitGuessRoute(request);
    const body = (await response.json()) as {
      data: { guess: { guessNumber: number; status: string } };
    };

    expect(response.status).toBe(201);
    expect(body.data.guess.guessNumber).toBe(5000);
    expect(body.data.guess.status).toBe("valid");

    const token = await prisma.attemptToken.findUnique({ where: { id: tokenId } });
    expect(token?.status).toBe("consumed");
    expect(token?.guessId).toBeTruthy();

    const guess = await prisma.guess.findUnique({
      where: { attemptTokenId: tokenId },
    });
    expect(guess?.absoluteDelta).toBeNull();
    expect(guess?.rank).toBeNull();
  });

  it("reusing consumed token is rejected", async () => {
    const request = new NextRequest("http://localhost/api/v1/guesses", {
      method: "POST",
      headers: {
        ...devAuthHeaders(testSubject, testEmail),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ attemptTokenId: tokenId, guessNumber: 5001 }),
    });

    const response = await submitGuessRoute(request);
    const body = (await response.json()) as { error: { code: string } };
    expect(response.status).toBeGreaterThanOrEqual(409);
    expect(["TOKEN_ALREADY_CONSUMED", "GUESS_ALREADY_SUBMITTED"]).toContain(
      body.error.code,
    );
  });

  it("concurrent submissions with same token create exactly one guess", async () => {
    const subject = `phase3-concurrency-${Date.now()}`;
    const email = `${subject}@accede.test`;
    await setupEligiblePlayer(subject, email);

    const claimResponse = await claimFreeAttempt(
      new NextRequest("http://localhost/api/v1/attempts/free/claim", {
        method: "POST",
        headers: devAuthHeaders(subject, email),
      }),
    );
    const claimBody = (await claimResponse.json()) as {
      data: { token: { id: string } };
    };
    const concurrentTokenId = claimBody.data.token.id;

    const makeGuessRequest = () =>
      submitGuessRoute(
        new NextRequest("http://localhost/api/v1/guesses", {
          method: "POST",
          headers: {
            ...devAuthHeaders(subject, email),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            attemptTokenId: concurrentTokenId,
            guessNumber: 1234,
          }),
        }),
      );

    const [first, second] = await Promise.all([
      makeGuessRequest(),
      makeGuessRequest(),
    ]);

    const statuses = [first.status, second.status];
    expect(statuses.every((status) => status === 201 || status === 409)).toBe(
      true,
    );

    const guessCount = await prisma.guess.count({
      where: { attemptTokenId: concurrentTokenId },
    });
    expect(guessCount).toBe(1);
  });

  it("GET /attempts/me and /guesses/me return only own data without secrets", async () => {
    const attemptsResponse = await listMyAttempts(
      new NextRequest("http://localhost/api/v1/attempts/me", {
        headers: devAuthHeaders(testSubject, testEmail),
      }),
    );
    const attemptsBody: unknown = await attemptsResponse.json();
    expect(JSON.stringify(attemptsBody)).not.toContain('"salt"');
    expect(JSON.stringify(attemptsBody)).not.toContain('"secretNumber"');

    const guessesResponse = await listMyGuesses(
      new NextRequest("http://localhost/api/v1/guesses/me", {
        headers: devAuthHeaders(testSubject, testEmail),
      }),
    );
    const guessesBody: unknown = await guessesResponse.json();
    expect(JSON.stringify(guessesBody)).not.toContain('"salt"');
    expect(JSON.stringify(guessesBody)).not.toContain('"absoluteDelta"');
  });
});

describe.skipIf(integrationEnabled)("Phase 3 integration skipped", () => {
  it("set RUN_INTEGRATION_TESTS=true with DATABASE_URL to run Phase 3 integration tests", () => {
    expect(true).toBe(true);
  });
});
