import { describe, expect, it } from "vitest";
import { ERROR_CODES } from "@accede/shared";
import { jsonError } from "./response";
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
});
