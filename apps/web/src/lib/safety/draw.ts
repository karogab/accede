import type { PublicDraw } from "@/lib/api/types";

const REVEALED_STATUS = "revealed";

export function isDrawRevealed(draw: Pick<PublicDraw, "status">): boolean {
  return draw.status === REVEALED_STATUS;
}

export function stripUnrevealedSecrets(draw: PublicDraw): PublicDraw {
  if (isDrawRevealed(draw)) {
    return draw;
  }

  const { secretNumber: _s, salt: _salt, verificationPayload: _v, ...safe } =
    draw;
  return safe;
}

export function hasSecretFields(draw: PublicDraw): boolean {
  return (
    draw.secretNumber !== undefined ||
    draw.salt !== undefined ||
    draw.verificationPayload !== undefined
  );
}

export function assertNoSecretLeak(draw: PublicDraw): void {
  if (!isDrawRevealed(draw) && hasSecretFields(draw)) {
    throw new Error("Draw secret fields must not be exposed before reveal");
  }
}
