import type { ReactNode } from "react";
import { Card, CardBody } from "@/components/ui/Card";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <Card>
      <CardBody className="py-12 text-center">
        <h3 className="font-display text-lg text-content-primary">{title}</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-content-secondary">
          {description}
        </p>
        {action ? <div className="mt-6">{action}</div> : null}
      </CardBody>
    </Card>
  );
}
