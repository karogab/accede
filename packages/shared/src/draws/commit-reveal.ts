import { createHash, randomBytes, randomInt } from "node:crypto";
import { COMMIT_REVEAL_VERSION } from "./constants";

export interface CommitRevealInput {
  drawId: string;
  dateUtc: string;
  minNumber: number;
  maxNumber: number;
  secretNumber: number;
  salt: string;
}

export function buildCommitPayload(input: CommitRevealInput): string {
  return [
    COMMIT_REVEAL_VERSION,
    input.drawId,
    input.dateUtc,
    String(input.minNumber),
    String(input.maxNumber),
    String(input.secretNumber),
    input.salt,
  ].join("|");
}

export function computeCommitHash(input: CommitRevealInput): string {
  return createHash("sha256").update(buildCommitPayload(input)).digest("hex");
}

export function verifyCommitHash(
  input: CommitRevealInput,
  commitHash: string,
): boolean {
  return computeCommitHash(input) === commitHash;
}

export function generateSaltHex(): string {
  return randomBytes(32).toString("hex");
}

export function generateSecretNumber(minNumber: number, maxNumber: number): number {
  return randomInt(minNumber, maxNumber + 1);
}

export function recomputeCommitHash(
  input: CommitRevealInput,
): string {
  return computeCommitHash(input);
}
