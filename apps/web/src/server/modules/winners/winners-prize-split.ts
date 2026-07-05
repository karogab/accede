export interface CoWinnerShareInput {
  guessId: string;
  submittedAt: Date;
}

export interface GrossShareAssignment {
  guessId: string;
  grossShareAmount: string | null;
  grossShareCurrency: string | null;
}

function toCents(amount: string): number {
  return Math.round(Number(amount) * 100);
}

function fromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function splitGrossPrizeAmongCoWinners(
  grossAmount: string | null,
  grossCurrency: string | null,
  coWinners: CoWinnerShareInput[],
): GrossShareAssignment[] {
  if (coWinners.length === 0) {
    return [];
  }

  if (!grossAmount || !grossCurrency) {
    return coWinners.map((winner) => ({
      guessId: winner.guessId,
      grossShareAmount: null,
      grossShareCurrency: null,
    }));
  }

  const sorted = [...coWinners].sort(
    (a, b) =>
      a.submittedAt.getTime() - b.submittedAt.getTime() ||
      a.guessId.localeCompare(b.guessId),
  );

  const totalCents = toCents(grossAmount);
  const baseShare = Math.floor(totalCents / sorted.length);
  const remainder = totalCents - baseShare * sorted.length;

  return sorted.map((winner, index) => ({
    guessId: winner.guessId,
    grossShareAmount: fromCents(baseShare + (index === 0 ? remainder : 0)),
    grossShareCurrency: grossCurrency,
  }));
}
