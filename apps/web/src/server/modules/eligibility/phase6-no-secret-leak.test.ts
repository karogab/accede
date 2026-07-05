import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as getEligibility } from "../../../../app/api/v1/eligibility/route";
import { POST as checkEligibility } from "../../../../app/api/v1/eligibility/check/route";
import { GET as getLegalDocuments } from "../../../../app/api/v1/legal/documents/route";
import { POST as claimFreeAttempt } from "../../../../app/api/v1/attempts/free/claim/route";
import { POST as submitGuessRoute } from "../../../../app/api/v1/guesses/route";

function assertNoSecretLeak(value: unknown): void {
  const json = JSON.stringify(value);
  expect(json).not.toContain('"secretNumber"');
  expect(json).not.toContain('"secret_number"');
  expect(json).not.toContain('"salt"');
}

describe("Phase 6 API no-secret-leak responses", () => {
  it("GET /eligibility unauthenticated error does not leak secrets", async () => {
    const response = await getEligibility(
      new NextRequest("http://localhost/api/v1/eligibility"),
    );
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
  });

  it("POST /eligibility/check preview does not leak secrets or admin notes", async () => {
    const response = await checkEligibility(
      new NextRequest("http://localhost/api/v1/eligibility/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          countryCode: "AM",
          dateOfBirth: "1990-01-01",
        }),
      }),
    );
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
    expect(JSON.stringify(body)).not.toContain('"notes"');
  });

  it("blocked claim path does not leak secrets", async () => {
    const response = await claimFreeAttempt(
      new NextRequest("http://localhost/api/v1/attempts/free/claim", {
        method: "POST",
      }),
    );
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
  });

  it("blocked guess path does not leak secrets", async () => {
    const response = await submitGuessRoute(
      new NextRequest("http://localhost/api/v1/guesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptTokenId: "550e8400-e29b-41d4-a716-446655440000",
          guessNumber: 100,
        }),
      }),
    );
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
  });

  it("GET /legal/documents without auth/country returns auth error safely", async () => {
    const response = await getLegalDocuments(
      new NextRequest("http://localhost/api/v1/legal/documents"),
    );
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
  });
});
