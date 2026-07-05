import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST as claimFreeAttempt } from "../../../../app/api/v1/attempts/free/claim/route";
import { GET as listMyAttempts } from "../../../../app/api/v1/attempts/me/route";
import { POST as submitGuessRoute } from "../../../../app/api/v1/guesses/route";
import { GET as listMyGuesses } from "../../../../app/api/v1/guesses/me/route";
import { GET as adminAttemptTokens } from "../../../../app/api/v1/admin/attempt-tokens/route";
import { GET as adminGuesses } from "../../../../app/api/v1/admin/guesses/route";

function assertNoSecretLeak(value: unknown): void {
  const json = JSON.stringify(value);
  expect(json).not.toContain('"secretNumber"');
  expect(json).not.toContain('"secret_number"');
  expect(json).not.toContain('"salt"');
  expect(json).not.toContain('"absoluteDelta"');
  expect(json).not.toContain('"absolute_delta"');
  expect(json).not.toContain('"rank"');
}

describe("Phase 3 API no-secret-leak responses", () => {
  it("POST /attempts/free/claim unauthenticated error does not leak secrets", async () => {
    const request = new NextRequest(
      "http://localhost/api/v1/attempts/free/claim",
      { method: "POST" },
    );
    const response = await claimFreeAttempt(request);
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
    expect(response.status).toBe(401);
  });

  it("GET /attempts/me unauthenticated error does not leak secrets", async () => {
    const request = new NextRequest("http://localhost/api/v1/attempts/me");
    const response = await listMyAttempts(request);
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
  });

  it("POST /guesses unauthenticated error does not leak secrets", async () => {
    const request = new NextRequest("http://localhost/api/v1/guesses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        attemptTokenId: "550e8400-e29b-41d4-a716-446655440000",
        guessNumber: 100,
      }),
    });
    const response = await submitGuessRoute(request);
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
  });

  it("GET /guesses/me unauthenticated error does not leak secrets", async () => {
    const request = new NextRequest("http://localhost/api/v1/guesses/me");
    const response = await listMyGuesses(request);
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
  });

  it("admin attempt-tokens unauthorized response does not leak secrets", async () => {
    const request = new NextRequest(
      "http://localhost/api/v1/admin/attempt-tokens",
    );
    const response = await adminAttemptTokens(request);
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
  });

  it("admin guesses unauthorized response does not leak secrets", async () => {
    const request = new NextRequest("http://localhost/api/v1/admin/guesses");
    const response = await adminGuesses(request);
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
  });
});
