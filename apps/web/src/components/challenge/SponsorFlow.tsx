"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiClientError } from "@/lib/api/client";
import type {
  AdViewSession,
  AttemptToken,
  DevAuthCredentials,
  PublicDraw,
  SponsorCampaignSession,
} from "@/lib/api/types";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { Badge } from "@/components/ui/Badge";
import { BlockedState } from "@/components/ui/BlockedState";
import { getBlockedTitle } from "@/lib/utils/errors";

interface SponsorFlowProps {
  auth: DevAuthCredentials;
  draw: PublicDraw;
  onTokenMinted: () => void;
}

type SponsorUiState =
  | "loading"
  | "unavailable"
  | "already_used"
  | "ready"
  | "watching"
  | "complete";

export function SponsorFlow({ auth, draw, onTokenMinted }: SponsorFlowProps) {
  const [state, setState] = useState<SponsorUiState>("loading");
  const [session, setSession] = useState<SponsorCampaignSession | null>(null);
  const [adSession, setAdSession] = useState<AdViewSession | null>(null);
  const [token, setToken] = useState<AttemptToken | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [completing, setCompleting] = useState(false);

  const loadSession = useCallback(async () => {
    setError(null);
    try {
      const result = await api.getMySponsorSession(auth, draw.dateUtc);
      setAdSession(result.session);
      if (result.session?.token) {
        setToken(result.session.token);
        setState("already_used");
        return;
      }
      if (result.session?.status === "completed") {
        setState("already_used");
        return;
      }
      if (result.session?.status === "started") {
        const resumed = await api.startSponsorSession(auth);
        setSession(resumed.session);
        setState("watching");
        return;
      }
      setState("ready");
    } catch (loadError) {
      if (loadError instanceof ApiClientError) {
        setError(loadError.message);
        setState("unavailable");
      } else {
        setError("Unable to load sponsor session.");
        setState("unavailable");
      }
    }
  }, [auth, draw.dateUtc]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  useEffect(() => {
    if (state !== "watching" || !session) {
      return;
    }
    const startedAt = new Date(session.startedAt).getTime();
    const tick = () => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [state, session]);

  const requiredSeconds = session?.durationSeconds ?? 0;
  const canComplete = elapsedSeconds >= requiredSeconds;

  async function handleStart() {
    setError(null);
    try {
      const result = await api.startSponsorSession(auth);
      setSession(result.session);
      setState("watching");
    } catch (startError) {
      if (startError instanceof ApiClientError) {
        if (
          startError.code === "SPONSOR_TOKEN_ALREADY_EXISTS" ||
          startError.code === "SPONSOR_SESSION_ALREADY_COMPLETED"
        ) {
          setState("already_used");
          return;
        }
        if (startError.code === "SPONSOR_NO_LIVE_CAMPAIGN") {
          setState("unavailable");
        }
        setError(startError.message);
      } else {
        setError("Unable to start sponsor session.");
      }
    }
  }

  async function handleComplete() {
    if (!session) return;
    setCompleting(true);
    setError(null);
    try {
      const result = await api.completeSponsorSession(auth, session.sessionId);
      setToken(result.token);
      setState("complete");
      onTokenMinted();
    } catch (completeError) {
      if (completeError instanceof ApiClientError) {
        setError(completeError.message);
      } else {
        setError("Unable to complete sponsor session.");
      }
    } finally {
      setCompleting(false);
    }
  }

  const progressPercent = useMemo(() => {
    if (!requiredSeconds) return 0;
    return Math.min(100, (elapsedSeconds / requiredSeconds) * 100);
  }, [elapsedSeconds, requiredSeconds]);

  if (state === "loading") {
    return (
      <Card>
        <CardBody>
          <p className="text-sm text-content-secondary">Loading sponsor flow…</p>
        </CardBody>
      </Card>
    );
  }

  if (state === "unavailable") {
    return (
      <BlockedState
        title={getBlockedTitle("SPONSOR_NO_LIVE_CAMPAIGN")}
        message={
          error ??
          "No sponsor campaign is available right now, or sponsor attempts are not supported in your region."
        }
        code="SPONSOR_NO_LIVE_CAMPAIGN"
      />
    );
  }

  if (state === "already_used") {
    return (
      <Card>
        <CardBody className="space-y-3">
          <Badge variant="success">Sponsor attempt used</Badge>
          <p className="text-sm text-content-secondary">
            You already received your sponsor attempt for today.
          </p>
          {token ? (
            <p className="font-mono text-xs text-content-tertiary">
              Token: {token.id}
            </p>
          ) : null}
        </CardBody>
      </Card>
    );
  }

  if (state === "complete" && token) {
    return (
      <Card>
        <CardBody className="space-y-3">
          <Badge variant="success">Sponsor token received</Badge>
          <p className="text-sm text-content-secondary">
            Server validated your watch duration. Use this token to submit your
            second guess below.
          </p>
          <p className="font-mono text-xs text-content-tertiary">
            Token: {token.id}
          </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-content-tertiary">
              Optional second attempt
            </p>
            <h3 className="font-display text-lg">Unlock sponsor attempt</h3>
          </div>
          <Badge variant="info">Value-first unlock</Badge>
        </div>
      </CardHeader>
      <CardBody className="space-y-4">
        <p className="text-sm text-content-secondary">
          Watch the full required duration. Completion is validated server-side
          — the frontend timer is for guidance only.
        </p>

        {state === "ready" ? (
          <Button onClick={handleStart}>Start sponsor session</Button>
        ) : null}

        {state === "watching" && session ? (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-content-primary">
                {session.title}
              </p>
              <p className="text-xs text-content-tertiary">
                {session.sponsorName} · {session.durationSeconds}s required
              </p>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-elevated-2">
              <div
                className="h-full bg-accede transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="font-mono text-sm tabular-nums text-content-secondary">
              {elapsedSeconds}s / {requiredSeconds}s
            </p>
            {!canComplete ? (
              <InlineNotice variant="info">
                Complete early will be rejected by the server. Wait for the full
                duration.
              </InlineNotice>
            ) : null}
            <Button
              onClick={handleComplete}
              loading={completing}
              disabled={!canComplete}
            >
              Complete watch
            </Button>
          </div>
        ) : null}

        {error ? <InlineNotice variant="error">{error}</InlineNotice> : null}
        {adSession ? (
          <p className="font-mono text-xs text-content-tertiary">
            Session: {adSession.id}
          </p>
        ) : null}
      </CardBody>
    </Card>
  );
}
