import { describe, expect, it } from "vitest";
import {
  createErrorEnvelope,
  createSuccessEnvelope,
  healthResponseSchema,
} from "./api-envelope";
import { ERROR_CODES } from "./errors";

describe("api-envelope", () => {
  it("creates success envelope with requestId", () => {
    const envelope = createSuccessEnvelope({ ok: true }, "req-123");
    expect(envelope.meta.requestId).toBe("req-123");
    expect(envelope.data).toEqual({ ok: true });
  });

  it("creates error envelope with stable shape", () => {
    const envelope = createErrorEnvelope(
      {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: "Invalid input",
        details: { field: "email" },
      },
      "req-456",
    );

    expect(envelope.error.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(envelope.meta.requestId).toBe("req-456");
  });

  it("validates health response schema", () => {
    const response = {
      data: {
        status: "ok" as const,
        api: "ok" as const,
        database: "ok" as const,
        redis: "ok" as const,
        timestamp: new Date().toISOString(),
      },
      meta: { requestId: "req-health" },
    };

    expect(healthResponseSchema.parse(response)).toEqual(response);
  });
});
