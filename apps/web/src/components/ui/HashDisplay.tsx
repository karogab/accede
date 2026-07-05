"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/Button";

interface HashDisplayProps {
  hash: string;
  label?: string;
  className?: string;
}

export function HashDisplay({ hash, label = "Commit hash", className }: HashDisplayProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-widest text-content-tertiary">
          {label}
        </p>
        <Button variant="ghost" size="sm" onClick={handleCopy}>
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <code className="block break-all rounded-md border border-border-subtle bg-surface-elevated-2 p-3 font-mono text-xs leading-relaxed text-content-secondary">
        {hash}
      </code>
    </div>
  );
}
