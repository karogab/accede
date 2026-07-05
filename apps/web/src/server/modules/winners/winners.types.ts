import type { RankedGuess } from "./winners-ranking";

export interface ComputeWinnersResult {
  drawId: string;
  dateUtc: string;
  winnerComputedAt: string;
  hasWinner: boolean;
  coWinnerCount: number;
  winnerCount: number;
  validGuessCount: number;
}

export interface WinnerSummary {
  hasWinner: boolean;
  winningGuessNumber: number | null;
  absoluteDelta: number | null;
  submittedAt: string | null;
  coWinnerCount: number;
  maskedWinnerLabels: string[];
}

export interface UserGuessResult {
  id: string;
  guessNumber: number;
  submittedAt: string;
  absoluteDelta: number | null;
  rank: number | null;
  tokenSource: string;
  status: string;
}

export interface PublicResultPayload {
  draw: {
    id: string;
    dateUtc: string;
    minNumber: number;
    maxNumber: number;
    status: string;
    commitHash: string | null;
    secretNumber: number;
    salt: string;
    revealPublishedAt: string | null;
    winnerComputedAt: string | null;
    grossPrizeAmount: string | null;
    grossPrizeCurrency: string | null;
  };
  verification: {
    payload: string;
    commitHash: string;
    recomputedHash: string;
    valid: boolean;
    version: string;
  };
  winnerSummary: WinnerSummary;
  currentUserResult: UserGuessResult[] | null;
}

export type { RankedGuess };
