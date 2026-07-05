import { describe, expect, it } from "vitest";
import { hashIpAddress } from "./ip-hash";

describe("hashIpAddress", () => {
  it("returns deterministic sha256 hex hash", () => {
    const secret = "test-ip-hash-secret-minimum-32-characters-long";
    const hash1 = hashIpAddress("203.0.113.10", secret);
    const hash2 = hashIpAddress("203.0.113.10", secret);

    expect(hash1).toBe(hash2);
    expect(hash1).toMatch(/^[a-f0-9]{64}$/);
  });

  it("does not contain the raw IP in the hash output", () => {
    const ip = "203.0.113.10";
    const hash = hashIpAddress(ip, "test-ip-hash-secret-minimum-32-characters-long");

    expect(hash).not.toContain(ip);
    expect(hash).not.toContain("203");
  });
});
