import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

const footerLinks = [
  { href: "/fairness", label: "Fairness" },
  { href: "/rules", label: "Rules" },
  { href: "/eligibility", label: "Eligibility" },
  { href: "/account/payouts", label: "Payouts" },
];

export function Footer() {
  return (
    <footer className="border-t border-border-subtle bg-surface-elevated/50">
      <div className="mx-auto max-w-content px-6 py-12 lg:px-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-sm text-content-secondary">
              One number. Total transparency. Daily precision challenge with
              verifiable commit-reveal fairness.
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Footer">
            {footerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm text-content-secondary hover:text-accede"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mt-10 text-xs text-content-tertiary">
          Accede is not yet approved for real-money public launch. Official legal
          documents control participation and payouts.
        </p>
      </div>
    </footer>
  );
}
