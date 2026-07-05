import { describe, expect, it } from "vitest";
import type { AuditLog } from "@prisma/client";
import {
  serializeAuditLogDetail,
  serializeAuditLogSummary,
} from "./audit-log.serializer";

const log: AuditLog = {
  id: "audit-1",
  actorType: "admin",
  actorId: "admin-1",
  action: "draw.reveal",
  entityType: "daily_draw",
  entityId: "draw-1",
  beforeState: { status: "closed" },
  afterState: { status: "revealed" },
  ipHash: "deadbeefhash",
  requestId: "req-1",
  createdAt: new Date("2026-07-05T00:00:00.000Z"),
};

describe("audit log serializers", () => {
  it("summary omits payloads and ip hash", () => {
    const summary = serializeAuditLogSummary(log);
    expect(summary.hasBeforeState).toBe(true);
    expect(summary.hasAfterState).toBe(true);
    const json = JSON.stringify(summary);
    expect(json).not.toContain("deadbeefhash");
    expect(json).not.toContain("ipHash");
    expect(json).not.toContain("beforeState");
    expect(json).not.toContain("closed");
  });

  it("detail includes states but never the ip hash", () => {
    const detail = serializeAuditLogDetail(log);
    expect(detail.beforeState).toEqual({ status: "closed" });
    expect(detail.afterState).toEqual({ status: "revealed" });
    const json = JSON.stringify(detail);
    expect(json).not.toContain("deadbeefhash");
    expect(json).not.toContain("ipHash");
  });

  it("handles null payloads", () => {
    const summary = serializeAuditLogSummary({
      ...log,
      beforeState: null,
      afterState: null,
    });
    expect(summary.hasBeforeState).toBe(false);
    expect(summary.hasAfterState).toBe(false);
  });
});
