"use client";

import { useEffect, useState } from "react";
import { formatDuration, padTwo } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";

interface CountdownTimerProps {
  targetMs: number;
  serverTimeIso: string;
  label?: string;
  emphasizeFinalMinute?: boolean;
}

export function CountdownTimer({
  targetMs,
  serverTimeIso,
  label = "UTC reveal",
  emphasizeFinalMinute = true,
}: CountdownTimerProps) {
  const serverOffset = Date.now() - new Date(serverTimeIso).getTime();
  const [remainingMs, setRemainingMs] = useState(targetMs);

  useEffect(() => {
    const tick = () => {
      const now = Date.now() - serverOffset;
      const start = new Date(serverTimeIso).getTime();
      setRemainingMs(Math.max(0, targetMs - (now - start)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [targetMs, serverTimeIso, serverOffset]);

  const { hours, minutes, seconds } = formatDuration(remainingMs);
  const isFinalMinute = emphasizeFinalMinute && remainingMs <= 60_000 && remainingMs > 0;

  return (
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-widest text-content-tertiary">
        {label}
      </p>
      <div
        className={cn(
          "font-mono text-3xl tabular-nums tracking-tight md:text-4xl",
          isFinalMinute ? "text-accede" : "text-content-primary",
        )}
        aria-live="polite"
      >
        {padTwo(hours)}:{padTwo(minutes)}:{padTwo(seconds)}
      </div>
    </div>
  );
}
