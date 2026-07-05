"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiClientError } from "@/lib/api/client";
import type { PublicResult, UserGuessResult } from "@/lib/api/types";
import { useDevAuth } from "@/lib/auth/dev-auth-context";
import { VerificationCard } from "@/components/ui/VerificationCard";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { LoadingSkeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatNumber } from "@/lib/utils/format";

interface ResultViewProps {
  dateUtc: string;
}

export function ResultView({ dateUtc }: ResultViewProps) {
  const { credentials } = useDevAuth();
  const [result, setResult] = useState<PublicResult | null>(null);
  const [myGuesses, setMyGuesses] = useState<UserGuessResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadResult = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const publicResult = await api.getResult(dateUtc);
      setResult(publicResult);
      if (credentials) {
        const mine = await api.getMyResult(credentials, dateUtc);
        setMyGuesses(mine.guesses);
      }
    } catch (loadError) {
      if (loadError instanceof ApiClientError) {
        setError(loadError.message);
      } else {
        setError("Unable to load results.");
      }
    } finally {
      setLoading(false);
    }
  }, [credentials, dateUtc]);

  useEffect(() => {
    void loadResult();
  }, [loadResult]);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) {
    return (
      <EmptyState
        title="Results not available"
        description={error}
        action={
          <Link href="/challenge">
            <Button variant="secondary">Go to challenge</Button>
          </Link>
        }
      />
    );
  }
  if (!result) return <ErrorState message="No result data." onRetry={loadResult} />;

  const { draw, verification, winnerSummary } = result;

  return (
    <div className="space-y-8">
      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-2xl">{draw.dateUtc} UTC</h2>
            <Badge variant="success">{draw.status}</Badge>
          </div>
          <p className="font-mono text-4xl tabular-nums text-accede">
            {formatNumber(draw.secretNumber)}
          </p>
          <p className="text-sm text-content-secondary">
            Winning number revealed after commit-reveal. Verify independently below.
          </p>
        </CardBody>
      </Card>

      <VerificationCard
        verification={verification}
        secretNumber={draw.secretNumber}
        salt={draw.salt}
      />

      <Card>
        <CardBody className="space-y-3">
          <h3 className="font-display text-lg">Winner summary</h3>
          {winnerSummary.hasWinner ? (
            <>
              <p className="text-sm text-content-secondary">
                Closest guess:{" "}
                <span className="font-mono text-content-primary">
                  {winnerSummary.winningGuessNumber !== null
                    ? formatNumber(winnerSummary.winningGuessNumber)
                    : "—"}
                </span>{" "}
                — {winnerSummary.absoluteDelta} away
              </p>
              {winnerSummary.coWinnerCount > 1 ? (
                <p className="text-sm text-content-secondary">
                  Co-winners: {winnerSummary.coWinnerCount}
                </p>
              ) : null}
              <p className="text-xs text-content-tertiary">
                {winnerSummary.maskedWinnerLabels.join(", ")}
              </p>
            </>
          ) : (
            <p className="text-sm text-content-secondary">
              No valid winner recorded for this draw.
            </p>
          )}
        </CardBody>
      </Card>

      {credentials && myGuesses.length > 0 ? (
        <Card inset>
          <CardBody className="space-y-4">
            <h3 className="font-display text-lg">Your results</h3>
            {myGuesses.map((guess) => (
              <div
                key={guess.id}
                className="rounded-md border border-border-subtle p-4"
              >
                <p className="font-mono text-2xl tabular-nums">
                  {formatNumber(guess.guessNumber)}
                </p>
                <p className="mt-2 text-sm text-content-secondary">
                  Delta: {guess.absoluteDelta ?? "—"} · Rank:{" "}
                  {guess.rank ?? "—"} · {guess.tokenSource}
                </p>
              </div>
            ))}
          </CardBody>
        </Card>
      ) : null}

      <div className="flex gap-3">
        <Link href="/challenge">
          <Button>Next challenge</Button>
        </Link>
        <Link href="/fairness">
          <Button variant="secondary">How fairness works</Button>
        </Link>
      </div>
    </div>
  );
}
