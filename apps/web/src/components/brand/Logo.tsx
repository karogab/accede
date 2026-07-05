import Link from "next/link";
import { cn } from "@/lib/utils/cn";

interface LogoProps {
  size?: "nav" | "hero";
  className?: string;
}

export function Logo({ size = "nav", className }: LogoProps) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-block font-display font-semibold tracking-[0.08em] text-accede transition-opacity hover:opacity-90",
        size === "hero" ? "text-4xl md:text-6xl" : "text-xl",
        className,
      )}
      aria-label="Accede home"
    >
      accede
    </Link>
  );
}
