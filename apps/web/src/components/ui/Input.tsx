import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Input({ label, hint, error, className, id, ...props }: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className="space-y-2">
      {label ? (
        <label htmlFor={inputId} className="block text-sm text-content-secondary">
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        className={cn(
          "w-full rounded-md border border-border-subtle bg-surface-elevated-2 px-4 py-3 text-content-primary outline-none transition-all duration-200 ease-premium placeholder:text-content-tertiary focus:border-accede focus:shadow-glow",
          error && "border-semantic-error",
          className,
        )}
        {...props}
      />
      {error ? (
        <p className="text-sm text-semantic-error">{error}</p>
      ) : hint ? (
        <p className="text-sm text-content-tertiary">{hint}</p>
      ) : null}
    </div>
  );
}
