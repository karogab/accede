"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiClientError } from "@/lib/api/client";
import type { PayoutRecord } from "@/lib/api/types";
import { useDevAuth } from "@/lib/auth/dev-auth-context";
import { AuthRequiredNotice } from "@/components/challenge/DrawStatusCard";
import { PayoutCard } from "@/components/payouts/PayoutCard";
import { LoadingSkeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";

export function PayoutListView() {
  const { credentials } = useDevAuth();
  const [payouts, setPayouts] = useState<PayoutRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPayouts = useCallback(async () => {
    if (!credentials) return;
    setLoading(true);
    setError(null);
    try {
      const result = await api.getPayouts(credentials);
      setPayouts(result.payouts);
    } catch (loadError) {
      if (loadError instanceof ApiClientError) {
        setError(loadError.message);
      } else {
        setError("Unable to load payouts.");
      }
    } finally {
      setLoading(false);
    }
  }, [credentials]);

  useEffect(() => {
    void loadPayouts();
  }, [loadPayouts]);

  if (!credentials) return <AuthRequiredNotice />;
  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={loadPayouts} />;

  if (payouts.length === 0) {
    return (
      <EmptyState
        title="No payout requests"
        description="If you win a draw, payout status will appear here after winner review."
      />
    );
  }

  return (
    <div className="space-y-4">
      {payouts.map((payout) => (
        <PayoutCard
          key={payout.id}
          payout={payout}
          auth={credentials}
          onUpdated={loadPayouts}
        />
      ))}
    </div>
  );
}
