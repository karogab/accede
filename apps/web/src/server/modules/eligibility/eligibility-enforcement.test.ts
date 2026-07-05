import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST as claimFreeAttempt } from "../../../../app/api/v1/attempts/free/claim/route";
import { resetEnvCache } from "../../config/env";

describe("eligibility play path enforcement (unit)", () => {
  it("unauthenticated claim returns AUTH_REQUIRED before draw/eligibility logic", async () => {
    process.env.AUTH_PROVIDER = "dev";
    process.env.DEV_AUTH_ENABLED = "true";
    resetEnvCache();

    const response = await claimFreeAttempt(
      new NextRequest("http://localhost/api/v1/attempts/free/claim", {
        method: "POST",
      }),
    );
    const body = (await response.json()) as { error: { code: string } };
    expect(response.status).toBe(401);
    expect(body.error.code).toBe("AUTH_REQUIRED");

    process.env.AUTH_PROVIDER = "none";
    process.env.DEV_AUTH_ENABLED = "false";
    resetEnvCache();
  });
});
