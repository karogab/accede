import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { HashDisplay } from "@/components/ui/HashDisplay";
import type { ResultVerification } from "@/lib/api/types";
import { formatNumber } from "@/lib/utils/format";

interface VerificationCardProps {
  verification: ResultVerification;
  secretNumber?: number;
  salt?: string;
}

export function VerificationCard({
  verification,
  secretNumber,
  salt,
}: VerificationCardProps) {
  return (
    <Card inset>
      <CardHeader>
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display text-lg">Verification</h3>
          <Badge variant={verification.valid ? "success" : "error"}>
            {verification.valid ? "Valid" : "Invalid"}
          </Badge>
        </div>
      </CardHeader>
      <CardBody className="space-y-4">
        {secretNumber !== undefined ? (
          <div>
            <p className="text-xs uppercase tracking-widest text-content-tertiary">
              Secret number
            </p>
            <p className="font-mono text-2xl tabular-nums text-accede">
              {formatNumber(secretNumber)}
            </p>
          </div>
        ) : null}
        {salt ? (
          <HashDisplay hash={salt} label="Salt" />
        ) : null}
        <HashDisplay hash={verification.commitHash} label="Published hash" />
        <HashDisplay hash={verification.recomputedHash} label="Recomputed hash" />
        <div>
          <p className="text-xs uppercase tracking-widest text-content-tertiary">
            Payload
          </p>
          <code className="mt-2 block break-all font-mono text-xs text-content-secondary">
            {verification.payload}
          </code>
        </div>
      </CardBody>
    </Card>
  );
}
