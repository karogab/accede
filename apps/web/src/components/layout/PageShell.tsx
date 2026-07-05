import type { ReactNode } from "react";
import { NavBar } from "@/components/layout/NavBar";
import { Footer } from "@/components/layout/Footer";
import { DevAuthBanner } from "@/components/layout/DevAuthBanner";
import { cn } from "@/lib/utils/cn";

interface PageShellProps {
  children: ReactNode;
  className?: string;
  narrow?: boolean;
}

export function PageShell({ children, className, narrow = false }: PageShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <DevAuthBanner />
      <NavBar />
      <main
        className={cn(
          "mx-auto w-full flex-1 px-6 py-12 lg:px-10 lg:py-16",
          narrow ? "max-w-3xl" : "max-w-content",
          className,
        )}
      >
        {children}
      </main>
      <Footer />
    </div>
  );
}

export function SectionContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("py-12 md:py-16", className)}>{children}</section>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-10 max-w-3xl">
      {eyebrow ? (
        <p className="mb-3 text-xs uppercase tracking-[0.2em] text-content-tertiary">
          {eyebrow}
        </p>
      ) : null}
      <h1 className="font-display text-3xl tracking-tight text-content-primary md:text-5xl">
        {title}
      </h1>
      {description ? (
        <p className="mt-4 text-lg leading-relaxed text-content-secondary">
          {description}
        </p>
      ) : null}
    </div>
  );
}
