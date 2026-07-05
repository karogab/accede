import { describe, expect, it } from "vitest";
import {
  buildCommitPayload,
  computeCommitHash,
  generateSaltHex,
  generateSecretNumber,
  verifyCommitHash,
} from "./commit-reveal";

describe("commit-reveal", () => {
  const baseInput = {
    drawId: "550e8400-e29b-41d4-a716-446655440000",
    dateUtc: "2026-07-06",
    minNumber: 1,
    maxNumber: 1000,
    secretNumber: 42,
    salt: "abc123",
  };

  it("buildCommitPayload returns exact expected string", () => {
    expect(buildCommitPayload(baseInput)).toBe(
      "v1|550e8400-e29b-41d4-a716-446655440000|2026-07-06|1|1000|42|abc123",
    );
  });

  it("sha256 produces deterministic hex", () => {
    const hash1 = computeCommitHash(baseInput);
    const hash2 = computeCommitHash(baseInput);
    expect(hash1).toBe(hash2);
    expect(hash1).toMatch(/^[a-f0-9]{64}$/);
  });

  it("recomputed hash equals stored commit hash", () => {
    const commitHash = computeCommitHash(baseInput);
    expect(verifyCommitHash(baseInput, commitHash)).toBe(true);
  });

  it("changing any field changes hash", () => {
    const original = computeCommitHash(baseInput);
    expect(computeCommitHash({ ...baseInput, secretNumber: 43 })).not.toBe(
      original,
    );
    expect(computeCommitHash({ ...baseInput, salt: "def456" })).not.toBe(
      original,
    );
    expect(computeCommitHash({ ...baseInput, minNumber: 2 })).not.toBe(original);
  });

  it("salt encoding is hex", () => {
    const salt = generateSaltHex();
    expect(salt).toMatch(/^[a-f0-9]{64}$/);
  });

  it("secret number is within range", () => {
    for (let i = 0; i < 20; i += 1) {
      const secret = generateSecretNumber(10, 20);
      expect(secret).toBeGreaterThanOrEqual(10);
      expect(secret).toBeLessThanOrEqual(20);
    }
  });

  it("generated salts are unique in normal generation tests", () => {
    const salts = new Set(Array.from({ length: 20 }, () => generateSaltHex()));
    expect(salts.size).toBe(20);
  });
});
