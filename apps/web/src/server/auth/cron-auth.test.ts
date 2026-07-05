import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { authenticateCron, isCronConfigured } from "./cron-auth";

const VALID_SECRET = "test-cron-secret-minimum-32-characters-long";

function cronRequest(headers: Record<string, string> = {}): NextRequest {
  return new NextRequest("http://localhost/api/v1/internal/cron/close-draws", {
    method: "POST",
    headers,
  });
}

let originalSecret: string | undefined;

beforeEach(() => {
  originalSecret = process.env.CRON_SECRET;
  process.env.CRON_SECRET = VALID_SECRET;
});

afterEach(() => {
  if (originalSecret === undefined) {
    delete process.env.CRON_SECRET;
  } else {
    process.env.CRON_SECRET = originalSecret;
  }
});

describe("authenticateCron", () => {
  it("rejects requests with no credentials", () => {
    expect(() => authenticateCron(cronRequest())).toThrowError();
  });

  it("accepts a valid Bearer token", () => {
    expect(() =>
      authenticateCron(cronRequest({ authorization: `Bearer ${VALID_SECRET}` })),
    ).not.toThrow();
  });

  it("accepts a valid x-cron-secret header", () => {
    expect(() =>
      authenticateCron(cronRequest({ "x-cron-secret": VALID_SECRET })),
    ).not.toThrow();
  });

  it("rejects a wrong secret", () => {
    expect(() =>
      authenticateCron(cronRequest({ authorization: "Bearer nope" })),
    ).toThrowError();
  });

  it("denies by default when CRON_SECRET is missing or too short", () => {
    process.env.CRON_SECRET = "short";
    expect(() =>
      authenticateCron(cronRequest({ authorization: "Bearer short" })),
    ).toThrowError();
    expect(isCronConfigured()).toBe(false);
  });
});
