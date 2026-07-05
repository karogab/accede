import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { checkDatabaseConnection } from "@accede/database";
import { computeCommitHash } from "@accede/shared";
import { POST as claimFreeAttempt } from "../../../../app/api/v1/attempts/free/claim/route";
import { POST as submitGuessRoute } from "../../../../app/api/v1/guesses/route";
import { POST as createDrawRoute } from "../../../../app/api/v1/admin/draws/route";
import { POST as commitDrawRoute } from "../../../../app/api/v1/admin/draws/[id]/commit/route";
import { POST as activateDrawRoute } from "../../../../app/api/v1/admin/draws/[id]/activate/route";
import { POST as closeDrawRoute } from "../../../../app/api/v1/admin/draws/[id]/close/route";
import { POST as revealDrawRoute } from "../../../../app/api/v1/admin/draws/[id]/reveal/route";
import { POST as computeWinnersRoute } from "../../../../app/api/v1/admin/draws/[id]/compute-winners/route";
import { GET as publicResultRoute } from "../../../../app/api/v1/results/[dateUtc]/route";
import { GET as userResultRoute } from "../../../../app/api/v1/results/[dateUtc]/me/route";
import { GET as adminWinnersRoute } from "../../../../app/api/v1/admin/winners/route";
import { PATCH as updateProfileRoute } from "../../../../app/api/v1/account/profile/route";
import { GET as getLegalDocumentsRoute } from "../../../../app/api/v1/legal/documents/route";
import { POST as acceptLegalRoute } from "../../../../app/api/v1/legal/acceptances/route";
import { resetEnvCache } from "../../config/env";
import { prisma } from "../../db/prisma";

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

describe.runIf(integrationEnabled)("Phase 5 winner selection integration", () => {
  const testSubject = `phase5-user-${Date.now()}`;
  const testEmail = `${testSubject}@accede.test`;
  const dateUtc = `2019-${String((Date.now() % 12) + 1).padStart(2, "0")}-${String((Date.now() % 27) + 1).padStart(2, "0")}`;
  let drawId = "";
  let userId = "";
  let guessId = "";

  beforeAll(async () => {
    const dbOk = await checkDatabaseConnection();
    if (!dbOk) {
      throw new Error("Integration tests require DATABASE_URL");
    }

    process.env.AUTH_PROVIDER = "dev";
    process.env.DEV_AUTH_ENABLED = "true";
    resetEnvCache();

    await setupEligiblePlayer(testSubject, testEmail);

    const user = await prisma.user.findUnique({ where: { email: testEmail } });
    if (!user) {
      throw new Error("Expected test user record");
    }
    userId = user.id;

    const createResponse = await createDrawRoute(
      new NextRequest("http://localhost/api/v1/admin/draws", {
        method: "POST",
        headers: adminHeaders(),
        body: JSON.stringify({ dateUtc, grossPrizeAmount: "100.00", grossPrizeCurrency: "USD" }),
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

    const claimResponse = await claimFreeAttempt(
      new NextRequest("http://localhost/api/v1/attempts/free/claim", {
        method: "POST",
        headers: devAuthHeaders(testSubject, testEmail),
      }),
    );
    const claimBody = (await claimResponse.json()) as {
      data: { token: { id: string } };
    };

    const guessResponse = await submitGuessRoute(
      new NextRequest("http://localhost/api/v1/guesses", {
        method: "POST",
        headers: {
          ...devAuthHeaders(testSubject, testEmail),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          attemptTokenId: claimBody.data.token.id,
          guessNumber: 5000,
        }),
      }),
    );
    const guessBody = (await guessResponse.json()) as {
      data: { guess: { id: string } };
    };
    guessId = guessBody.data.guess.id;

    const invalidToken = await prisma.attemptToken.create({
      data: {
        drawId,
        userId,
        source: "free",
        status: "consumed",
      },
    });
    await prisma.guess.create({
      data: {
        drawId,
        userId,
        attemptTokenId: invalidToken.id,
        guessNumber: 1,
        submittedAt: new Date("2019-01-01T11:00:00.000Z"),
        isValid: false,
        invalidReason: "integration_test_invalid",
      },
    });

    const beforeCompute = await prisma.guess.findUnique({ where: { id: guessId } });
    expect(beforeCompute?.absoluteDelta).toBeNull();
    expect(beforeCompute?.rank).toBeNull();

    await closeDrawRoute(
      new NextRequest(`http://localhost/api/v1/admin/draws/${drawId}/close`, {
        method: "POST",
        headers: adminHeaders(),
      }),
      { params: Promise.resolve({ id: drawId }) },
    );

    await revealDrawRoute(
      new NextRequest(`http://localhost/api/v1/admin/draws/${drawId}/reveal`, {
        method: "POST",
        headers: adminHeaders(),
      }),
      { params: Promise.resolve({ id: drawId }) },
    );
  });

  afterAll(async () => {
    if (drawId) {
      await prisma.winner.deleteMany({ where: { drawId } });
      await prisma.guess.deleteMany({ where: { drawId } });
      await prisma.attemptToken.deleteMany({ where: { drawId } });
      await prisma.dailyDraw.deleteMany({ where: { id: drawId } });
    }
    await prisma.$disconnect();
    process.env.AUTH_PROVIDER = "none";
    process.env.DEV_AUTH_ENABLED = "false";
    resetEnvCache();
  });

  it("public result is unavailable before winner computation", async () => {
    const response = await publicResultRoute(
      new NextRequest(`http://localhost/api/v1/results/${dateUtc}`, {
        headers: devAuthHeaders(testSubject, testEmail),
      }),
      { params: Promise.resolve({ dateUtc }) },
    );
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("RESULT_NOT_COMPUTED");
    expect(JSON.stringify(body)).not.toContain("leaderboard");
  });

  it("compute-winners is idempotent and sets delta/rank", async () => {
    const computeOnce = () =>
      computeWinnersRoute(
        new NextRequest(
          `http://localhost/api/v1/admin/draws/${drawId}/compute-winners`,
          { method: "POST", headers: adminHeaders() },
        ),
        { params: Promise.resolve({ id: drawId }) },
      );

    const [first, second] = await Promise.all([computeOnce(), computeOnce()]);
    const firstBody = (await first.json()) as {
      data: { coWinnerCount: number; validGuessCount: number };
    };
    const secondBody = (await second.json()) as {
      data: { coWinnerCount: number; validGuessCount: number };
    };

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(firstBody.data.coWinnerCount).toBe(secondBody.data.coWinnerCount);

    const winnerCount = await prisma.winner.count({ where: { drawId } });
    expect(winnerCount).toBe(firstBody.data.coWinnerCount);

    const guess = await prisma.guess.findUnique({ where: { id: guessId } });
    expect(guess?.absoluteDelta).not.toBeNull();
    expect(guess?.rank).not.toBeNull();

    const draw = await prisma.dailyDraw.findUnique({ where: { id: drawId } });
    expect(draw?.winnerComputedAt).not.toBeNull();
    expect(draw?.secretNumber).not.toBeNull();

    if (
      draw &&
      draw.secretNumber !== null &&
      guess?.guessNumber !== undefined &&
      guess.absoluteDelta !== null
    ) {
      expect(guess.absoluteDelta).toBe(
        Math.abs(guess.guessNumber - draw.secretNumber),
      );
    }
  });

  it("public result includes verification and no full leaderboard", async () => {
    const draw = await prisma.dailyDraw.findUnique({ where: { id: drawId } });
    expect(draw).not.toBeNull();

    const response = await publicResultRoute(
      new NextRequest(`http://localhost/api/v1/results/${dateUtc}`, {
        headers: devAuthHeaders(testSubject, testEmail),
      }),
      { params: Promise.resolve({ dateUtc }) },
    );
    const body = (await response.json()) as {
      data: {
        verification: { valid: boolean; recomputedHash: string };
        winnerSummary: { hasWinner: boolean; coWinnerCount: number };
        currentUserResult: Array<{ rank: number | null; absoluteDelta: number | null }>;
        draw: { secretNumber: number; salt: string };
      };
    };

    expect(response.status).toBe(200);
    expect(body.data.verification.valid).toBe(true);
    expect(body.data.winnerSummary.hasWinner).toBe(true);
    expect(body.data.currentUserResult).toHaveLength(1);
    expect(JSON.stringify(body)).not.toContain("leaderboard");
    expect(JSON.stringify(body)).not.toContain(testEmail);

    if (draw?.commitHash && draw.secretNumber !== null && draw.salt !== null) {
      const recomputed = computeCommitHash({
        drawId: draw.id,
        dateUtc,
        minNumber: draw.minNumber,
        maxNumber: draw.maxNumber,
        secretNumber: draw.secretNumber,
        salt: draw.salt,
      });
      expect(body.data.verification.recomputedHash).toBe(recomputed);
      expect(body.data.draw.secretNumber).toBe(draw.secretNumber);
    }
  });

  it("user result endpoint returns only own guesses", async () => {
    const response = await userResultRoute(
      new NextRequest(`http://localhost/api/v1/results/${dateUtc}/me`, {
        headers: devAuthHeaders(testSubject, testEmail),
      }),
      { params: Promise.resolve({ dateUtc }) },
    );
    const body = (await response.json()) as {
      data: { guesses: Array<{ rank: number | null; absoluteDelta: number | null }> };
    };

    expect(response.status).toBe(200);
    expect(body.data.guesses.length).toBeGreaterThan(0);
    expect(body.data.guesses.every((guess) => guess.rank !== null)).toBe(true);
  });

  it("admin winners list is guarded and returns pending_review winners", async () => {
    const response = await adminWinnersRoute(
      new NextRequest(
        `http://localhost/api/v1/admin/winners?drawId=${drawId}`,
        { headers: adminHeaders() },
      ),
    );
    const body = (await response.json()) as {
      data: { winners: Array<{ status: string; drawId: string }> };
    };

    expect(response.status).toBe(200);
    expect(body.data.winners.length).toBeGreaterThan(0);
    expect(body.data.winners.every((winner) => winner.status === "pending_review")).toBe(
      true,
    );
    expect(body.data.winners.every((winner) => winner.drawId === drawId)).toBe(true);
  });

  it("invalid guesses are excluded from winner records", async () => {
    const invalidGuesses = await prisma.guess.findMany({
      where: { drawId, isValid: false },
    });
    const winners = await prisma.winner.findMany({ where: { drawId } });

    expect(invalidGuesses.length).toBeGreaterThan(0);
    for (const invalidGuess of invalidGuesses) {
      expect(invalidGuess.rank).toBeNull();
      expect(invalidGuess.absoluteDelta).toBeNull();
      expect(winners.some((winner) => winner.guessId === invalidGuess.id)).toBe(
        false,
      );
    }
  });
});

describe.skipIf(integrationEnabled)("Phase 5 integration skipped", () => {
  it("set RUN_INTEGRATION_TESTS=true with DATABASE_URL to run Phase 5 integration tests", () => {
    expect(true).toBe(true);
  });
});
