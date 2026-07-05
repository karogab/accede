"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { Card, CardBody } from "@/components/ui/Card";
import type { PublicDraw } from "@/lib/api/types";
import { formatNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

interface GuessFormProps {
  draw: PublicDraw;
  attemptTokenId: string;
  onSubmit: (guessNumber: number) => Promise<void>;
  label?: string;
}

export function GuessForm({
  draw,
  attemptTokenId,
  onSubmit,
  label = "Submit guess",
}: GuessFormProps) {
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const parsed = Number(value);
  const inRange =
    Number.isInteger(parsed) &&
    parsed >= draw.minNumber &&
    parsed <= draw.maxNumber;
  const rangePercent = useMemo(() => {
    if (!inRange) return 50;
    return (
      ((parsed - draw.minNumber) / (draw.maxNumber - draw.minNumber)) * 100
    );
  }, [parsed, inRange, draw.minNumber, draw.maxNumber]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!inRange) {
      setError(
        `Enter a whole number between ${draw.minNumber} and ${draw.maxNumber}.`,
      );
      return;
    }

    setLoading(true);
    try {
      await onSubmit(parsed);
      setSuccess("Guess recorded. Your submission timestamp is server-authoritative.");
      setValue("");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to submit guess.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardBody>
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Your guess"
            type="number"
            inputMode="numeric"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={`${draw.minNumber} – ${draw.maxNumber}`}
            hint="Closest valid guess wins. Ties break by earliest server timestamp."
          />
          <div>
            <div className="mb-2 flex justify-between text-xs text-content-tertiary">
              <span>{formatNumber(draw.minNumber)}</span>
              <span>{formatNumber(draw.maxNumber)}</span>
            </div>
            <div className="relative h-2 rounded-full bg-surface-elevated-2">
              <div
                className={cn(
                  "absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-2 border-accede bg-accede/20 transition-all",
                )}
                style={{ left: `calc(${rangePercent}% - 8px)` }}
              />
            </div>
          </div>
          {error ? <InlineNotice variant="error">{error}</InlineNotice> : null}
          {success ? (
            <InlineNotice variant="success">{success}</InlineNotice>
          ) : null}
          <Button
            type="submit"
            loading={loading}
            disabled={!attemptTokenId}
            className="w-full md:w-auto"
          >
            {label}
          </Button>
          <p className="font-mono text-xs text-content-tertiary">
            Token: {attemptTokenId}
          </p>
        </form>
      </CardBody>
    </Card>
  );
}
