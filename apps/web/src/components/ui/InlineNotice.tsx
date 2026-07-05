import { cn } from "@/lib/utils/cn";

type NoticeVariant = "info" | "success" | "warning" | "error";

interface InlineNoticeProps {
  variant?: NoticeVariant;
  title?: string;
  children: string;
  className?: string;
}

const variants: Record<NoticeVariant, string> = {
  info: "border-semantic-info/30 bg-semantic-info/10 text-semantic-info",
  success: "border-semantic-success/30 bg-semantic-success/10 text-semantic-success",
  warning: "border-semantic-warning/30 bg-semantic-warning/10 text-semantic-warning",
  error: "border-semantic-error/30 bg-semantic-error/10 text-semantic-error",
};

export function InlineNotice({
  variant = "info",
  title,
  children,
  className,
}: InlineNoticeProps) {
  return (
    <div
      className={cn(
        "rounded-md border px-4 py-3 text-sm",
        variants[variant],
        className,
      )}
      role="status"
    >
      {title ? <p className="mb-1 font-medium">{title}</p> : null}
      <p className="text-content-secondary">{children}</p>
    </div>
  );
}
