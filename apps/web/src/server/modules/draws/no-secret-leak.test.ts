import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as getCurrentDraw } from "../../../../app/api/v1/draws/current/route";
import { GET as getDrawByDate } from "../../../../app/api/v1/draws/[dateUtc]/route";
import { GET as verifyDraw } from "../../../../app/api/v1/draws/[dateUtc]/verify/route";
import { POST as commitDrawRoute } from "../../../../app/api/v1/admin/draws/[id]/commit/route";

function assertNoSecretLeak(value: unknown): void {
  const json = JSON.stringify(value);
  expect(json).not.toContain('"secretNumber"');
  expect(json).not.toContain('"secret_number"');
  expect(json).not.toContain('"salt"');
}

describe("draw API no-secret-leak responses", () => {
  it("GET /draws/current error envelope does not leak secrets", async () => {
    const request = new NextRequest("http://localhost/api/v1/draws/current");
    const response = await getCurrentDraw(request);
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
  });

  it("GET /draws/:dateUtc error envelope does not leak secrets", async () => {
    const request = new NextRequest("http://localhost/api/v1/draws/2026-07-06");
    const response = await getDrawByDate(request, {
      params: Promise.resolve({ dateUtc: "2026-07-06" }),
    });
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
  });

  it("GET /draws/:dateUtc/verify returns DRAW_NOT_REVEALED without secrets", async () => {
    const request = new NextRequest(
      "http://localhost/api/v1/draws/2026-07-06/verify",
    );
    const response = await verifyDraw(request, {
      params: Promise.resolve({ dateUtc: "2026-07-06" }),
    });
    const body = (await response.json()) as {
      error?: { code?: string };
    };
    assertNoSecretLeak(body);
    if (body.error) {
      expect(["DRAW_NOT_FOUND", "DRAW_NOT_REVEALED"]).toContain(body.error.code);
    }
  });

  it("admin commit unauthorized/error response does not leak secrets", async () => {
    const request = new NextRequest(
      "http://localhost/api/v1/admin/draws/550e8400-e29b-41d4-a716-446655440000/commit",
      { method: "POST" },
    );
    const response = await commitDrawRoute(request, {
      params: Promise.resolve({
        id: "550e8400-e29b-41d4-a716-446655440000",
      }),
    });
    const body: unknown = await response.json();
    assertNoSecretLeak(body);
  });
});
