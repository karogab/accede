import { describe, expect, it } from "vitest";
import { ERROR_CODES } from "@accede/shared";
import { handleRouteError, jsonError } from "./response";
import { forbiddenError } from "./errors";

describe("error envelope", () => {
  it("uses stable machine codes", async () => {
    const response = jsonError(forbiddenError(), "req-1");
    const json = (await response.json()) as {
      error: { code: string; message: string };
      meta: { requestId: string };
    };

    expect(json.error.code).toBe(ERROR_CODES.FORBIDDEN);
    expect(json.meta.requestId).toBe("req-1");
    expect(json.error.message).toBe("Forbidden");
  });

  it("never leaks stack traces or internal detail for unhandled errors", async () => {
    const secret = "super-secret-connection-string";
    const response = handleRouteError(
      new Error(`db failed: ${secret}`),
      "req-2",
    );
    const raw = await response.text();

    expect(response.status).toBe(500);
    expect(raw).not.toContain(secret);
    expect(raw).not.toContain("stack");

    const json = JSON.parse(raw) as { error: { code: string; message: string } };
    expect(json.error.code).toBe(ERROR_CODES.INTERNAL_ERROR);
    expect(json.error.message).toBe("Internal server error");
  });

  it("sets no-store and nosniff headers on error responses", () => {
    const response = jsonError(forbiddenError(), "req-3");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});
