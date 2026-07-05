import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { cn } from "@/lib/utils/cn";

const navLinks = [
  { href: "/challenge", label: "Challenge" },
  { href: "/fairness", label: "Fairness" },
  { href: "/rules", label: "Rules" },
  { href: "/eligibility", label: "Eligibility" },
  { href: "/account", label: "Account" },
];

export function NavBar() {
  return (
    <header className="sticky top-0 z-50 border-b border-border-subtle/80 bg-surface-primary/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-content items-center justify-between gap-6 px-6 py-4 lg:px-10">
        <Logo />
        <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm text-content-secondary transition-colors hover:text-accede"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/challenge"
          className={cn(
            "rounded-button bg-accede px-4 py-2 text-sm font-medium text-[#05070A]",
            "transition-all hover:scale-[1.02] hover:shadow-glow",
          )}
        >
          Enter challenge
        </Link>
      </div>
    </header>
  );
}
