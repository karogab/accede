import type { ReactNode } from "react";
import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { HashDisplay } from "@/components/ui/HashDisplay";
import { CountdownTimer } from "@/components/ui/CountdownTimer";
import type { PublicDraw } from "@/lib/api/types";
import { stripUnrevealedSecrets } from "@/lib/safety/draw";
import { getMsUntilUtcMidnight } from "@/lib/utils/date";
import { formatNumber } from "@/lib/utils/format";

interface DrawStatusCardProps {
  draw: PublicDraw;
}

export function DrawStatusCard({ draw }: DrawStatusCardProps) {
  const safeDraw = stripUnrevealedSecrets(draw);
  const countdownMs = getMsUntilUtcMidnight(safeDraw.serverTime);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-content-tertiary">
              Today&apos;s draw
            </p>
            <h2 className="font-display text-xl">{safeDraw.dateUtc} UTC</h2>
          </div>
          <StatusBadge status={safeDraw.status} />
        </div>
      </CardHeader>
      <CardBody className="grid gap-6 md:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-widest text-content-tertiary">
            Valid range
          </p>
          <p className="mt-1 font-mono text-2xl tabular-nums">
            {formatNumber(safeDraw.minNumber)} –{" "}
            {formatNumber(safeDraw.maxNumber)}
          </p>
        </div>
        <CountdownTimer
          targetMs={countdownMs}
          serverTimeIso={safeDraw.serverTime}
          label="Time until UTC day ends"
        />
        {safeDraw.commitHash ? (
          <div className="md:col-span-2">
            <HashDisplay hash={safeDraw.commitHash} />
          </div>
        ) : (
          <p className="md:col-span-2 text-sm text-content-secondary">
            Commit hash not yet published for this draw.
          </p>
        )}
      </CardBody>
    </Card>
  );
}

export function TrustStrip({
  commitHash,
  children,
}: {
  commitHash: string | null;
  children?: ReactNode;
}) {
  return (
    <div className="grid gap-4 rounded-card border border-border-subtle bg-surface-elevated p-6 md:grid-cols-3">
      <div>
        <p className="text-xs uppercase tracking-widest text-content-tertiary">
          Commit-reveal
        </p>
        <p className="mt-1 text-sm text-content-secondary">
          {commitHash
            ? "Today's hash is published before play begins."
            : "Hash pending publication."}
        </p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-widest text-content-tertiary">
          No live leaderboard
        </p>
        <p className="mt-1 text-sm text-content-secondary">
          Rankings appear only after reveal and compute — never during play.
        </p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-widest text-content-tertiary">
          Compliance-first
        </p>
        <p className="mt-1 text-sm text-content-secondary">
          Eligibility, legal acceptance, and manual payout review before payment.
        </p>
      </div>
      {children}
    </div>
  );
}

export function AuthRequiredNotice() {
  return (
    <Card>
      <CardBody className="space-y-4 py-8 text-center">
        <h3 className="font-display text-lg">Sign in required</h3>
        <p className="text-sm text-content-secondary">
          Configure dev auth in the banner above for local demo. Production auth
          provider integration is required before launch.
        </p>
        <Link href="/eligibility" className="text-sm text-accede hover:underline">
          Set up eligibility first →
        </Link>
      </CardBody>
    </Card>
  );
}
