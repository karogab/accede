import { describe, expect, it } from "vitest";
import {
  ApiClientError,
  parseApiEnvelope,
  parseApiError,
} from "@/lib/api/client";

describe("api client envelope parsing", () => {
  it("parses success envelope", () => {
    const envelope = parseApiEnvelope<{ draw: null }>({
      data: { draw: null },
      meta: { requestId: "req-1" },
    });
    expect(envelope.data.draw).toBeNull();
    expect(envelope.meta.requestId).toBe("req-1");
  });

  it("parses error envelope", () => {
    const envelope = parseApiError({
      error: { code: "AUTH_REQUIRED", message: "Authentication required" },
      meta: { requestId: "req-2" },
    });
    expect(envelope.error.code).toBe("AUTH_REQUIRED");
  });

  it("ApiClientError exposes stable code", () => {
    const error = new ApiClientError(
      { code: "ELIGIBILITY_BLOCKED", message: "Blocked" },
      403,
      "req-3",
    );
    expect(error.code).toBe("ELIGIBILITY_BLOCKED");
    expect(error.message).toBe("Blocked");
    expect(error.requestId).toBe("req-3");
  });
});
