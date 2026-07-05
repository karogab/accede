import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DailyDraw, Winner } from "@prisma/client";
import { ERROR_CODES } from "@accede/shared";
import * as drawRepository from "../draws/draw.repository";
import * as winnersRepository from "./winners.repository";
import {
  computeWinnersForDraw,
  getPublicResult,
  getUserResultForDraw,
} from "./winners.service";

vi.mock("../draws/draw.repository", () => ({
  findDrawById: vi.fn(),
  findDrawByDateUtc: vi.fn(),
}));

vi.mock("./winners.repository", () => ({
  findWinnersByDrawId: vi.fn(),
  findWinnersWithDetailsByDrawId: vi.fn(),
  listValidGuessesForDraw: vi.fn(),
  listUserGuessesForDraw: vi.fn(),
  persistWinnerComputation: vi.fn(),
}));

function baseDraw(overrides: Partial<DailyDraw> = {}): DailyDraw {
  return {
    id: "draw-1",
    dateUtc: new Date("2020-01-01T00:00:00.000Z"),
    minNumber: 1,
    maxNumber: 10000,
    status: "revealed",
    commitHash: "hash",
    secretNumber: 5000,
    salt: "salt",
    grossPrizeAmount: null,
    grossPrizeCurrency: null,
    commitPublishedAt: new Date(),
    revealPublishedAt: new Date(),
    winnerComputedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe("winners service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("getPublicResult rejects unrevealed draws without exposing secrets", async () => {
    vi.mocked(drawRepository.findDrawByDateUtc).mockResolvedValue(
      baseDraw({ status: "closed", secretNumber: null, salt: null }),
    );

    await expect(getPublicResult("2020-01-01")).rejects.toMatchObject({
      code: ERROR_CODES.DRAW_NOT_REVEALED,
    });
  });

  it("getPublicResult rejects revealed draws before winner computation", async () => {
    vi.mocked(drawRepository.findDrawByDateUtc).mockResolvedValue(
      baseDraw({ winnerComputedAt: null }),
    );

    await expect(getPublicResult("2020-01-01")).rejects.toMatchObject({
      code: ERROR_CODES.RESULT_NOT_COMPUTED,
    });
  });

  it("getUserResultForDraw rejects before winner computation", async () => {
    vi.mocked(drawRepository.findDrawByDateUtc).mockResolvedValue(
      baseDraw({ winnerComputedAt: null }),
    );

    await expect(getUserResultForDraw("user-1", "2020-01-01")).rejects.toMatchObject(
      {
        code: ERROR_CODES.RESULT_NOT_COMPUTED,
      },
    );
  });

  it("computeWinnersForDraw is idempotent when winner_computed_at is set", async () => {
    const computedAt = new Date("2020-01-02T00:00:00.000Z");
    const draw = baseDraw({ winnerComputedAt: computedAt });
    const winners: Winner[] = [
      {
        id: "winner-1",
        drawId: draw.id,
        guessId: "guess-1",
        userId: "user-1",
        rank: 1,
        absoluteDelta: 0,
        grossShareAmount: null,
        grossShareCurrency: null,
        status: "pending_review",
        notifiedAt: null,
        responseDeadlineAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    vi.mocked(drawRepository.findDrawById).mockResolvedValue(draw);
    vi.mocked(winnersRepository.findWinnersByDrawId).mockResolvedValue(winners);
    vi.mocked(winnersRepository.listValidGuessesForDraw).mockResolvedValue([]);

    const first = await computeWinnersForDraw(draw.id);
    const second = await computeWinnersForDraw(draw.id);

    expect(first).toEqual(second);
    expect(winnersRepository.persistWinnerComputation).not.toHaveBeenCalled();
  });
});
