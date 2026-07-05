"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiClientError } from "@/lib/api/client";
import type {
  AttemptToken,
  EligibilityResult,
  GuessRecord,
  PayoutRecord,
  PublicDraw,
} from "@/lib/api/types";
import { useDevAuth } from "@/lib/auth/dev-auth-context";
import { AuthRequiredNotice } from "@/components/challenge/DrawStatusCard";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { LoadingSkeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { formatNumber } from "@/lib/utils/format";

export function AccountDashboard() {
  const { credentials } = useDevAuth();
  const [draw, setDraw] = useState<PublicDraw | null>(null);
  const [eligibility, setEligibility] = useState<EligibilityResult | null>(
    null,
  );
  const [tokens, setTokens] = useState<AttemptToken[]>([]);
  const [guesses, setGuesses] = useState<GuessRecord[]>([]);
  const [payouts, setPayouts] = useState<PayoutRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!credentials) return;
    setLoading(true);
    setError(null);
    try {
      const drawResult = await api.getCurrentDraw();
      setDraw(drawResult);
      const dateUtc = drawResult.dateUtc;
      const [eligibilityResult, attemptsResult, guessesResult, payoutsResult] =
        await Promise.all([
          api.getEligibility(credentials),
          api.getMyAttempts(credentials, dateUtc),
          api.getMyGuesses(credentials, dateUtc),
          api.getPayouts(credentials),
        ]);
      setEligibility(eligibilityResult.eligibility);
      setTokens(attemptsResult.tokens);
      setGuesses(guessesResult.guesses);
      setPayouts(payoutsResult.payouts);
    } catch (loadError) {
      if (loadError instanceof ApiClientError) {
        setError(loadError.message);
      } else {
        setError("Unable to load account data.");
      }
    } finally {
      setLoading(false);
    }
  }, [credentials]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!credentials) return <AuthRequiredNotice />;
  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardBody className="space-y-2">
            <h2 className="font-display text-lg">Eligibility</h2>
            <Badge variant={eligibility?.allowed ? "success" : "warning"}>
              {eligibility?.status ?? "unknown"}
            </Badge>
            <p className="text-sm text-content-secondary">
              {eligibility?.message}
            </p>
            <Link href="/eligibility">
              <Button variant="ghost" size="sm">
                Manage eligibility →
              </Button>
            </Link>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="space-y-2">
            <h2 className="font-display text-lg">Today&apos;s draw</h2>
            <p className="font-mono text-sm">
              {draw?.dateUtc ?? "No active draw"} · {draw?.status ?? "—"}
            </p>
            <Link href="/challenge">
              <Button variant="ghost" size="sm">
                Open challenge →
              </Button>
            </Link>
          </CardBody>
        </Card>
      </div>

      <Card inset>
        <CardBody className="space-y-3">
          <h2 className="font-display text-lg">Your attempts</h2>
          {tokens.length === 0 ? (
            <p className="text-sm text-content-secondary">No attempts yet.</p>
          ) : (
            tokens.map((token) => (
              <p key={token.id} className="font-mono text-xs text-content-secondary">
                {token.source} · {token.status}
                {token.guess
                  ? ` · guess ${token.guess.guessNumber}`
                  : ""}
              </p>
            ))
          )}
        </CardBody>
      </Card>

      <Card inset>
        <CardBody className="space-y-3">
          <h2 className="font-display text-lg">Your guesses</h2>
          {guesses.length === 0 ? (
            <p className="text-sm text-content-secondary">No guesses submitted.</p>
          ) : (
            guesses.map((guess) => (
              <p key={guess.id} className="font-mono text-sm">
                {formatNumber(guess.guessNumber)} · {guess.submittedAt}
              </p>
            ))
          )}
        </CardBody>
      </Card>

      <Card inset>
        <CardBody className="space-y-3">
          <h2 className="font-display text-lg">Payouts</h2>
          {payouts.length === 0 ? (
            <p className="text-sm text-content-secondary">No payout requests.</p>
          ) : (
            payouts.map((payout) => (
              <p key={payout.id} className="text-sm text-content-secondary">
                {payout.status} · {payout.statusMessage}
              </p>
            ))
          )}
          <Link href="/account/payouts">
            <Button variant="ghost" size="sm">
              View payouts →
            </Button>
          </Link>
        </CardBody>
      </Card>
    </div>
  );
}
