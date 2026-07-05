import { describe, expect, it } from "vitest";
import { AppError, DRAW_STATE_TRANSITIONS } from "@accede/shared";
import { assertTransitionAllowed } from "./draw.errors";

describe("draw state machine", () => {
  it("allows scheduled -> committed", () => {
    expect(() => assertTransitionAllowed("scheduled", "committed")).not.toThrow();
  });

  it("allows committed -> active", () => {
    expect(() => assertTransitionAllowed("committed", "active")).not.toThrow();
  });

  it("allows active -> closed", () => {
    expect(() => assertTransitionAllowed("active", "closed")).not.toThrow();
  });

  it("allows closed -> revealed", () => {
    expect(() => assertTransitionAllowed("closed", "revealed")).not.toThrow();
  });

  it("rejects invalid transitions", () => {
    expect(() => assertTransitionAllowed("scheduled", "active")).toThrow(AppError);
    expect(() => assertTransitionAllowed("scheduled", "revealed")).toThrow(AppError);
    expect(() => assertTransitionAllowed("committed", "revealed")).toThrow(AppError);
    expect(() => assertTransitionAllowed("active", "revealed")).toThrow(AppError);
    expect(() => assertTransitionAllowed("revealed", "closed")).toThrow(AppError);
  });

  it("documents full transition map", () => {
    expect(DRAW_STATE_TRANSITIONS.scheduled).toEqual(["committed"]);
    expect(DRAW_STATE_TRANSITIONS.revealed).toEqual([]);
  });
});
