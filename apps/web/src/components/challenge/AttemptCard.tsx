import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { AttemptToken } from "@/lib/api/types";
import { formatNumber } from "@/lib/utils/format";
import { isAttemptTokenSubmittable } from "@/lib/utils/attempts";

interface AttemptCardProps {
  token: AttemptToken;
}

export function AttemptCard({ token }: AttemptCardProps) {
  const hasGuess = Boolean(token.guess);
  const variant = isAttemptTokenSubmittable(token)
    ? "accede"
    : token.status === "consumed"
      ? "success"
      : "default";

  return (
    <Card inset>
      <CardBody className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-content-tertiary">
              {token.source === "free" ? "Free attempt" : "Sponsor attempt"}
            </p>
            <p className="font-mono text-xs text-content-tertiary">{token.id}</p>
          </div>
          <Badge variant={variant}>{token.status}</Badge>
        </div>
        {hasGuess && token.guess ? (
          <div>
            <p className="text-sm text-content-secondary">Submitted guess</p>
            <p className="font-mono text-2xl tabular-nums text-content-primary">
              {formatNumber(token.guess.guessNumber)}
            </p>
            <p className="mt-1 font-mono text-xs text-content-tertiary">
              {new Date(token.guess.submittedAt).toISOString()}
            </p>
          </div>
        ) : (
          <p className="text-sm text-content-secondary">
            Token ready — submit your guess below.
          </p>
        )}
      </CardBody>
    </Card>
  );
}
