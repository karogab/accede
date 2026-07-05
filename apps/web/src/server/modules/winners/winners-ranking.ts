import type { AttemptTokenSource } from "@accede/shared";

export interface GuessForRanking {
  id: string;
  userId: string;
  guessNumber: number;
  submittedAt: Date;
  tokenSource: AttemptTokenSource;
}

export interface RankedGuess extends GuessForRanking {
  absoluteDelta: number;
  rank: number;
}

function compareGuesses(a: GuessForRanking, b: GuessForRanking): number {
  return (
    a.submittedAt.getTime() - b.submittedAt.getTime() ||
    a.id.localeCompare(b.id)
  );
}

export function computeAbsoluteDelta(
  guessNumber: number,
  secretNumber: number,
): number {
  return Math.abs(guessNumber - secretNumber);
}

export function rankValidGuesses(
  guesses: GuessForRanking[],
  secretNumber: number,
): RankedGuess[] {
  if (guesses.length === 0) {
    return [];
  }

  const withDelta = guesses.map((guess) => ({
    ...guess,
    absoluteDelta: computeAbsoluteDelta(guess.guessNumber, secretNumber),
  }));

  withDelta.sort((a, b) => {
    if (a.absoluteDelta !== b.absoluteDelta) {
      return a.absoluteDelta - b.absoluteDelta;
    }
    return compareGuesses(a, b);
  });

  const ranked: RankedGuess[] = [];
  let currentRank = 0;
  let previousKey: string | null = null;

  for (const guess of withDelta) {
    const key = `${guess.absoluteDelta}:${guess.submittedAt.getTime()}`;
    if (key !== previousKey) {
      currentRank += 1;
      previousKey = key;
    }
    ranked.push({ ...guess, rank: currentRank });
  }

  return ranked;
}

export function getCoWinners(ranked: RankedGuess[]): RankedGuess[] {
  return ranked.filter((guess) => guess.rank === 1);
}

export function getPrimaryWinnerSummary(ranked: RankedGuess[]) {
  const coWinners = getCoWinners(ranked);
  if (coWinners.length === 0) {
    return null;
  }
  const primary = coWinners[0];
  if (!primary) {
    return null;
  }
  return {
    winningGuessNumber: primary.guessNumber,
    absoluteDelta: primary.absoluteDelta,
    submittedAt: primary.submittedAt,
    coWinnerCount: coWinners.length,
  };
}
