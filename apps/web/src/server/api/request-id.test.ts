import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { generateRequestId, getOrCreateRequestId } from "./request-id";
import { REQUEST_ID_HEADER } from "@accede/shared";

describe("request-id", () => {
  it("generates UUID request IDs", () => {
    const id = generateRequestId();
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });

  it("reuses incoming request ID header when valid", () => {
    const request = new NextRequest("http://localhost/api/v1/health", {
      headers: { [REQUEST_ID_HEADER]: "existing-request-id" },
    });

    expect(getOrCreateRequestId(request)).toBe("existing-request-id");
  });
});
