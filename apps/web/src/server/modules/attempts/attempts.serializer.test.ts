import { describe, expect, it } from "vitest";
import {
  serializeAttemptTokenUser,
  serializeGuessSummaryUser,
} from "./attempts.serializer";

describe("attempts.serializer", () => {
  const baseToken = {
    id: "550e8400-e29b-41d4-a716-446655440001",
    userId: "550e8400-e29b-41d4-a716-446655440002",
    drawId: "550e8400-e29b-41d4-a716-446655440003",
    source: "free" as const,
    status: "issued" as const,
    issuedAt: new Date("2026-07-05T10:00:00.000Z"),
    consumedAt: null,
    adViewSessionId: null,
    guessId: null,
    createdAt: new Date("2026-07-05T10:00:00.000Z"),
    updatedAt: new Date("2026-07-05T10:00:00.000Z"),
  };

  it("serializeAttemptTokenUser excludes secrets and nested draw", () => {
    const serialized = serializeAttemptTokenUser(baseToken);
    expect(serialized).toEqual({
      id: baseToken.id,
      drawId: baseToken.drawId,
      source: "free",
      status: "issued",
      issuedAt: "2026-07-05T10:00:00.000Z",
      consumedAt: null,
    });
    expect(serialized).not.toHaveProperty("secretNumber");
    expect(serialized).not.toHaveProperty("salt");
    expect(serialized).not.toHaveProperty("draw");
  });

  it("serializeGuessSummaryUser excludes delta and rank", () => {
    const summary = serializeGuessSummaryUser({
      id: "550e8400-e29b-41d4-a716-446655440004",
      guessNumber: 1234,
      submittedAt: new Date("2026-07-05T11:00:00.000Z"),
      isValid: true,
    });
    expect(summary).toEqual({
      id: "550e8400-e29b-41d4-a716-446655440004",
      guessNumber: 1234,
      submittedAt: "2026-07-05T11:00:00.000Z",
      status: "valid",
    });
    expect(summary).not.toHaveProperty("absoluteDelta");
    expect(summary).not.toHaveProperty("rank");
  });
});
