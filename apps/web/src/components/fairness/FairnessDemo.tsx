"use client";

import { useState } from "react";
import { Card, CardBody } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { HashDisplay } from "@/components/ui/HashDisplay";
import { Badge } from "@/components/ui/Badge";

function buildCommitPayload(input: {
  drawId: string;
  dateUtc: string;
  minNumber: number;
  maxNumber: number;
  secretNumber: number;
  salt: string;
}): string {
  return [
    "v1",
    input.drawId,
    input.dateUtc,
    String(input.minNumber),
    String(input.maxNumber),
    String(input.secretNumber),
    input.salt,
  ].join("|");
}

async function computeCommitHash(payload: string): Promise<string> {
  const encoded = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function FairnessDemo() {
  const [drawId, setDrawId] = useState("00000000-0000-4000-8000-000000000001");
  const [dateUtc, setDateUtc] = useState("2026-07-05");
  const [minNumber, setMinNumber] = useState("1");
  const [maxNumber, setMaxNumber] = useState("10000");
  const [secretNumber, setSecretNumber] = useState("4812");
  const [salt, setSalt] = useState(
    "abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789",
  );
  const [commitHash, setCommitHash] = useState("");
  const [recomputed, setRecomputed] = useState("");
  const [payload, setPayload] = useState("");

  async function handleVerify() {
    const input = {
      drawId,
      dateUtc,
      minNumber: Number(minNumber),
      maxNumber: Number(maxNumber),
      secretNumber: Number(secretNumber),
      salt,
    };
    const nextPayload = buildCommitPayload(input);
    const nextHash = await computeCommitHash(nextPayload);
    setPayload(nextPayload);
    setRecomputed(nextHash);
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <h2 className="font-display text-xl">Verify it yourself</h2>
        <p className="text-sm text-content-secondary">
          Paste revealed values from a result page and recompute the hash in your
          browser. No backend call required.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Draw ID" value={drawId} onChange={(e) => setDrawId(e.target.value)} />
          <Input label="Date UTC" value={dateUtc} onChange={(e) => setDateUtc(e.target.value)} />
          <Input label="Min" value={minNumber} onChange={(e) => setMinNumber(e.target.value)} />
          <Input label="Max" value={maxNumber} onChange={(e) => setMaxNumber(e.target.value)} />
          <Input
            label="Secret number"
            value={secretNumber}
            onChange={(e) => setSecretNumber(e.target.value)}
          />
          <Input label="Salt (hex)" value={salt} onChange={(e) => setSalt(e.target.value)} />
          <Input
            label="Published commit hash (optional)"
            value={commitHash}
            onChange={(e) => setCommitHash(e.target.value)}
          />
        </div>
        <Button onClick={() => void handleVerify()}>Recompute hash</Button>
        {payload ? (
          <>
            <code className="block break-all font-mono text-xs text-content-secondary">
              {payload}
            </code>
            <HashDisplay hash={recomputed} label="Recomputed hash" />
            {commitHash ? (
              <Badge variant={recomputed === commitHash ? "success" : "error"}>
                {recomputed === commitHash ? "Matches published hash" : "Does not match"}
              </Badge>
            ) : null}
          </>
        ) : null}
      </CardBody>
    </Card>
  );
}
