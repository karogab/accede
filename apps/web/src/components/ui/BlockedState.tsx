import type { ReactNode } from "react";
import Link from "next/link";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface BlockedStateProps {
  title: string;
  message: string;
  code?: string;
  action?: ReactNode;
  links?: Array<{ href: string; label: string }>;
}

export function BlockedState({
  title,
  message,
  code,
  action,
  links,
}: BlockedStateProps) {
  return (
    <Card>
      <CardBody className="py-12 text-center">
        <p className="text-xs uppercase tracking-widest text-content-tertiary">
          Access check
        </p>
        <h2 className="mt-2 font-display text-2xl text-content-primary">
          {title}
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-content-secondary">
          {message}
        </p>
        {code ? (
          <p className="mt-4 font-mono text-xs text-content-tertiary">{code}</p>
        ) : null}
        {action ? <div className="mt-6">{action}</div> : null}
        {links && links.length > 0 ? (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {links.map((link) => (
              <Link key={link.href} href={link.href}>
                <Button variant="secondary" size="sm">
                  {link.label}
                </Button>
              </Link>
            ))}
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
