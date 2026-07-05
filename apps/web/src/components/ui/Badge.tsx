import { cn } from "@/lib/utils/cn";

type BadgeVariant = "default" | "success" | "warning" | "error" | "info" | "accede";

interface BadgeProps {
  children: string;
  variant?: BadgeVariant;
  className?: string;
}

const variants: Record<BadgeVariant, string> = {
  default: "border-border-strong bg-surface-elevated-2 text-content-secondary",
  success: "border-semantic-success/30 bg-semantic-success/10 text-semantic-success",
  warning: "border-semantic-warning/30 bg-semantic-warning/10 text-semantic-warning",
  error: "border-semantic-error/30 bg-semantic-error/10 text-semantic-error",
  info: "border-semantic-info/30 bg-semantic-info/10 text-semantic-info",
  accede: "border-accede/30 bg-accede/10 text-accede",
};

export function Badge({ children, variant = "default", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border px-2.5 py-0.5 text-xs font-medium tracking-wide",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  if (normalized.includes("active") || normalized === "allowed" || normalized === "available") {
    return <Badge variant="accede">{status}</Badge>;
  }
  if (normalized.includes("blocked") || normalized.includes("invalid") || normalized.includes("rejected")) {
    return <Badge variant="error">{status}</Badge>;
  }
  if (normalized.includes("pending") || normalized.includes("started")) {
    return <Badge variant="warning">{status}</Badge>;
  }
  if (normalized.includes("revealed") || normalized.includes("paid") || normalized.includes("completed")) {
    return <Badge variant="success">{status}</Badge>;
  }
  return <Badge>{status}</Badge>;
}
