"use client";

import { useState } from "react";
import { api, ApiClientError } from "@/lib/api/client";
import type { DevAuthCredentials, PayoutRecord } from "@/lib/api/types";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { InlineNotice } from "@/components/ui/InlineNotice";

interface PayoutCardProps {
  payout: PayoutRecord;
  auth: DevAuthCredentials;
  onUpdated: () => void;
}

export function PayoutCard({ payout, auth, onUpdated }: PayoutCardProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRespond() {
    setLoading(true);
    setError(null);
    try {
      await api.respondToPayout(auth, payout.id);
      onUpdated();
    } catch (respondError) {
      if (respondError instanceof ApiClientError) {
        setError(respondError.message);
      } else {
        setError("Unable to respond.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleKycSubmitted() {
    setLoading(true);
    setError(null);
    try {
      await api.submitPayoutKyc(auth, payout.id);
      onUpdated();
    } catch (kycError) {
      if (kycError instanceof ApiClientError) {
        setError(kycError.message);
      } else {
        setError("Unable to mark KYC submitted.");
      }
    } finally {
      setLoading(false);
    }
  }

  const showRespond = payout.status === "pending_winner_response";
  const showKyc =
    payout.status === "pending_kyc" || payout.status === "winner_responded";

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-content-tertiary">
              Draw {payout.drawId.slice(0, 8)}…
            </p>
            <h3 className="font-display text-lg">Payout workflow</h3>
          </div>
          <Badge variant={payout.isPayable ? "warning" : "default"}>
            {payout.status}
          </Badge>
        </div>
        <p className="text-sm text-content-secondary">{payout.statusMessage}</p>
        {payout.grossAmount ? (
          <p className="font-mono text-sm text-content-primary">
            Gross: {payout.grossAmount} {payout.currency ?? ""}
            {payout.netAmount ? ` · Net: ${payout.netAmount}` : ""}
          </p>
        ) : null}
        {payout.winnerResponseDeadlineAt ? (
          <p className="font-mono text-xs text-content-tertiary">
            Response deadline: {payout.winnerResponseDeadlineAt}
          </p>
        ) : null}
        {payout.kycDeadlineAt ? (
          <p className="font-mono text-xs text-content-tertiary">
            KYC deadline: {payout.kycDeadlineAt}
          </p>
        ) : null}
        {error ? <InlineNotice variant="error">{error}</InlineNotice> : null}
        <div className="flex flex-wrap gap-3">
          {showRespond ? (
            <Button loading={loading} onClick={handleRespond}>
              Confirm prize claim
            </Button>
          ) : null}
          {showKyc ? (
            <Button variant="secondary" loading={loading} onClick={handleKycSubmitted}>
              Mark KYC submitted
            </Button>
          ) : null}
        </div>
      </CardBody>
    </Card>
  );
}
