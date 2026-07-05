import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <Card>
      <CardBody className="py-10 text-center">
        <h3 className="font-display text-lg text-semantic-error">{title}</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-content-secondary">
          {message}
        </p>
        {onRetry ? (
          <div className="mt-6">
            <Button variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
