"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiClientError } from "@/lib/api/client";
import type {
  AttemptToken,
  EligibilityResult,
  PublicDraw,
} from "@/lib/api/types";
import { useDevAuth } from "@/lib/auth/dev-auth-context";
import { DrawStatusCard, AuthRequiredNotice } from "@/components/challenge/DrawStatusCard";
import { AttemptCard } from "@/components/challenge/AttemptCard";
import { GuessForm } from "@/components/challenge/GuessForm";
import { SponsorFlow } from "@/components/challenge/SponsorFlow";
import { BlockedState } from "@/components/ui/BlockedState";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { Button } from "@/components/ui/Button";
import { LoadingSkeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { getBlockedTitle } from "@/lib/utils/errors";
import { isAttemptTokenSubmittable } from "@/lib/utils/attempts";
import Link from "next/link";

interface ChallengeViewProps {
  initialDraw: PublicDraw | null;
}

export function ChallengeView({ initialDraw }: ChallengeViewProps) {
  const { credentials } = useDevAuth();
  const [draw] = useState(initialDraw);
  const [eligibility, setEligibility] = useState<EligibilityResult | null>(null);
  const [tokens, setTokens] = useState<AttemptToken[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  const refreshUserData = useCallback(async () => {
    if (!credentials || !draw) return;
    setLoading(true);
    setError(null);
    try {
      const [eligibilityResult, attemptsResult] = await Promise.all([
        api.getEligibility(credentials),
        api.getMyAttempts(credentials, draw.dateUtc),
      ]);
      setEligibility(eligibilityResult.eligibility);
      setTokens(attemptsResult.tokens);
    } catch (refreshError) {
      if (refreshError instanceof ApiClientError) {
        setError(refreshError.message);
      } else {
        setError("Unable to load your challenge data.");
      }
    } finally {
      setLoading(false);
    }
  }, [credentials, draw]);

  useEffect(() => {
    void refreshUserData();
  }, [refreshUserData]);

  const freeToken = useMemo(
    () => tokens.find((token) => token.source === "free"),
    [tokens],
  );
  const sponsorToken = useMemo(
    () => tokens.find((token) => token.source === "sponsor_ad"),
    [tokens],
  );
  const submittableFreeToken = useMemo(
    () => (freeToken && isAttemptTokenSubmittable(freeToken) ? freeToken : null),
    [freeToken],
  );
  const submittableSponsorToken = useMemo(
    () =>
      sponsorToken && isAttemptTokenSubmittable(sponsorToken)
        ? sponsorToken
        : null,
    [sponsorToken],
  );

  async function handleClaimFree() {
    if (!credentials) return;
    setClaiming(true);
    setError(null);
    try {
      await api.claimFreeAttempt(credentials);
      await refreshUserData();
    } catch (claimError) {
      if (claimError instanceof ApiClientError) {
        setError(claimError.message);
      } else {
        setError("Unable to claim free attempt.");
      }
    } finally {
      setClaiming(false);
    }
  }

  async function handleSubmitGuess(
    attemptTokenId: string,
    guessNumber: number,
  ) {
    if (!credentials) return;
    const idempotencyKey = `guess-${attemptTokenId}-${guessNumber}-${Date.now()}`;
    await api.submitGuess(
      credentials,
      { attemptTokenId, guessNumber },
      idempotencyKey,
    );
    await refreshUserData();
  }

  if (!draw) {
    return (
      <EmptyState
        title="No active draw"
        description="There is no active daily draw right now. Check back when today's challenge is scheduled."
        action={
          <Link href="/">
            <Button variant="secondary">Back to home</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <DrawStatusCard draw={draw} />

      {!credentials ? <AuthRequiredNotice /> : null}

      {credentials && loading && tokens.length === 0 ? <LoadingSkeleton /> : null}

      {credentials && eligibility && !eligibility.allowed ? (
        <BlockedState
          title={getBlockedTitle(eligibility.code)}
          message={eligibility.message}
          code={eligibility.code}
          links={[
            { href: "/eligibility", label: "Update eligibility" },
            { href: "/rules", label: "View rules" },
          ]}
        />
      ) : null}

      {error ? <ErrorState message={error} onRetry={refreshUserData} /> : null}

      {credentials && eligibility?.allowed ? (
        <>
          <section className="space-y-4">
            <h2 className="font-display text-xl">Your attempts</h2>
            {!freeToken ? (
              <CardClaimFree claiming={claiming} onClaim={handleClaimFree} />
            ) : (
              <AttemptCard token={freeToken} />
            )}
            {tokens
              .filter((token) => token.source !== "free")
              .map((token) => (
                <AttemptCard key={token.id} token={token} />
              ))}
          </section>

          {submittableFreeToken ? (
            <GuessForm
              draw={draw}
              attemptTokenId={submittableFreeToken.id}
              onSubmit={(guessNumber) =>
                handleSubmitGuess(submittableFreeToken.id, guessNumber)
              }
              label="Submit free guess"
            />
          ) : null}

          {eligibility.sponsorAdAllowed ? (
            <SponsorFlow
              auth={credentials}
              draw={draw}
              onTokenMinted={refreshUserData}
            />
          ) : (
            <InlineNotice variant="info">
              Sponsor attempts are not available in your region for this MVP.
            </InlineNotice>
          )}

          {submittableSponsorToken ? (
            <GuessForm
              draw={draw}
              attemptTokenId={submittableSponsorToken.id}
              onSubmit={(guessNumber) =>
                handleSubmitGuess(submittableSponsorToken.id, guessNumber)
              }
              label="Submit sponsor guess"
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function CardClaimFree({
  claiming,
  onClaim,
}: {
  claiming: boolean;
  onClaim: () => void;
}) {
  return (
    <div className="rounded-card border border-border-subtle bg-surface-elevated p-6">
      <p className="text-sm text-content-secondary">
        Claim your one free attempt for today&apos;s draw.
      </p>
      <Button className="mt-4" loading={claiming} onClick={onClaim}>
        Claim free attempt
      </Button>
    </div>
  );
}
