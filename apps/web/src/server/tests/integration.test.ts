import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as healthGet } from "../../../app/api/v1/health/route";
import { GET as adminHealthGet } from "../../../app/api/v1/admin/health/route";
import { healthResponseSchema } from "@accede/shared";
import { checkDatabaseConnection } from "@accede/database";
import { checkRedisConnection } from "../redis/redis";
import { createAuditLog } from "../audit/audit-log.service";
import { hashIpAddress } from "../security/ip-hash";
import { resetEnvCache } from "../config/env";
import { prisma } from "../db/prisma";

const integrationEnabled = process.env.RUN_INTEGRATION_TESTS === "true";

describe.runIf(integrationEnabled)("integration", () => {
  beforeAll(async () => {
    const [db, redis] = await Promise.all([
      checkDatabaseConnection(),
      checkRedisConnection(),
    ]);
    if (!db || !redis) {
      throw new Error(
        "Integration tests require Neon DATABASE_URL and Upstash Redis credentials in .env",
      );
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("GET /api/v1/health returns expected envelope", async () => {
    const request = new NextRequest("http://localhost/api/v1/health");
    const response = await healthGet(request);
    const body = await response.json();

    expect(response.headers.get("x-request-id")).toBeTruthy();
    expect(healthResponseSchema.parse(body).data.api).toBe("ok");
  });

  it("admin route denies when admin key is missing", async () => {
    const previous = process.env.ADMIN_API_KEY;
    delete process.env.ADMIN_API_KEY;
    resetEnvCache();

    const request = new NextRequest("http://localhost/api/v1/admin/health", {
      headers: { "x-admin-email": "admin@accede.local" },
    });
    const response = await adminHealthGet(request);
    const body = await response.json();

    expect(response.status).toBeGreaterThanOrEqual(401);
    expect(body.error.code).toBeDefined();
    expect(body.meta.requestId).toBeTruthy();

    process.env.ADMIN_API_KEY = previous;
    resetEnvCache();
  });

  it("audit log helper creates append-only record without raw IP", async () => {
    const ipHash = hashIpAddress(
      "203.0.113.55",
      process.env.IP_HASH_SECRET ??
        "test-ip-hash-secret-minimum-32-characters-long",
    );

    const record = await createAuditLog({
      actorType: "system",
      action: "test.audit",
      entityType: "health_check",
      requestId: "integration-test-request",
      ipHash,
    });

    expect(record.id).toBeTruthy();
    expect(record.ipHash).toBe(ipHash);
    expect(record.ipHash).not.toContain("203.0.113.55");
  });
});

describe.skipIf(integrationEnabled)("integration skipped", () => {
  it("set RUN_INTEGRATION_TESTS=true with Neon + Upstash env to run integration tests", () => {
    expect(true).toBe(true);
  });
});
