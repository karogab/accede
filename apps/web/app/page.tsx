import Link from "next/link";
import { PageShell, SectionContainer, PageHeader } from "@/components/layout/PageShell";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { TrustStrip } from "@/components/challenge/DrawStatusCard";
import { Stepper } from "@/components/ui/Stepper";
import { Card, CardBody } from "@/components/ui/Card";
import { CountdownTimer } from "@/components/ui/CountdownTimer";
import { HashDisplay } from "@/components/ui/HashDisplay";
import { apiRequest } from "@/lib/api/client";
import type { PublicDraw } from "@/lib/api/types";
import { stripUnrevealedSecrets } from "@/lib/safety/draw";
import { getMsUntilUtcMidnight } from "@/lib/utils/date";

async function getCurrentDraw(): Promise<PublicDraw | null> {
  try {
    const result = await apiRequest<{ draw: PublicDraw | null }>(
      "/draws/current",
    );
    return result.draw ? stripUnrevealedSecrets(result.draw) : null;
  } catch {
    return null;
  }
}

const howItWorksSteps = [
  {
    title: "Check eligibility",
    description:
      "Confirm country, age, and legal acceptance. Access is deliberate — not impulsive.",
  },
  {
    title: "Claim & submit",
    description:
      "One free attempt daily, plus an optional sponsor unlock where supported.",
  },
  {
    title: "Reveal & verify",
    description:
      "After UTC day ends, secret number and salt publish. Anyone can verify the hash.",
  },
];

export default async function HomePage() {
  const draw = await getCurrentDraw();

  return (
    <PageShell>
      <section className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <div>
          <Logo size="hero" />
          <p className="mt-6 max-w-xl text-balance text-lg leading-relaxed text-content-secondary">
            One number. Total transparency. Accede is a daily precision challenge
            where proof — not hype — is the product.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/challenge">
              <Button size="lg">Accede to today&apos;s challenge</Button>
            </Link>
            <Link href="/fairness">
              <Button variant="secondary" size="lg">
                How fairness works
              </Button>
            </Link>
          </div>
        </div>
        <Card className="overflow-hidden">
          <CardBody className="space-y-6 p-8">
            {draw ? (
              <>
                <CountdownTimer
                  targetMs={getMsUntilUtcMidnight(draw.serverTime)}
                  serverTimeIso={draw.serverTime}
                  label="UTC day ends in"
                />
                <div>
                  <p className="text-xs uppercase tracking-widest text-content-tertiary">
                    Today&apos;s range
                  </p>
                  <p className="font-mono text-3xl tabular-nums">
                    {draw.minNumber.toLocaleString()} –{" "}
                    {draw.maxNumber.toLocaleString()}
                  </p>
                </div>
                {draw.commitHash ? (
                  <HashDisplay hash={draw.commitHash} />
                ) : null}
              </>
            ) : (
              <p className="text-sm text-content-secondary">
                No active draw scheduled. API health available at{" "}
                <code className="font-mono">/api/v1/health</code>.
              </p>
            )}
          </CardBody>
        </Card>
      </section>

      <SectionContainer>
        <TrustStrip commitHash={draw?.commitHash ?? null} />
      </SectionContainer>

      <SectionContainer>
        <PageHeader
          eyebrow="How it works"
          title="Engineered, not gambled"
          description="Check eligibility → claim attempt → submit guess → reveal → winner review."
        />
        <Stepper steps={howItWorksSteps} />
      </SectionContainer>

      <SectionContainer>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardBody className="space-y-3">
              <h2 className="font-display text-xl">Commit-reveal fairness</h2>
              <p className="text-sm leading-relaxed text-content-secondary">
                Before play begins, Accede publishes a cryptographic hash of
                today&apos;s secret number. After the UTC day ends, the number and
                salt are revealed so anyone can verify the hash independently.
              </p>
              <Link href="/fairness" className="text-sm text-accede hover:underline">
                Learn the verification formula →
              </Link>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="space-y-3">
              <h2 className="font-display text-xl">No live leaderboard</h2>
              <p className="text-sm leading-relaxed text-content-secondary">
                Your guesses stay private during play. Delta and rank appear only
                after reveal and compute — never as a public ranking spectacle.
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="space-y-3">
              <h2 className="font-display text-xl">One free + one sponsor</h2>
              <p className="text-sm leading-relaxed text-content-secondary">
                Each day: one free attempt, plus an optional second attempt after
                a validated sponsor watch where your region supports it.
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="space-y-3">
              <h2 className="font-display text-xl">Compliance-first</h2>
              <p className="text-sm leading-relaxed text-content-secondary">
                Eligibility, legal acceptance, and manual payout review before
                any payment. Official documents control — not marketing copy.
              </p>
              <Link href="/rules" className="text-sm text-accede hover:underline">
                Read the rules →
              </Link>
            </CardBody>
          </Card>
        </div>
      </SectionContainer>

      <SectionContainer className="pb-4">
        <Card>
          <CardBody className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-2xl">Ready to enter?</h2>
              <p className="mt-2 text-content-secondary">
                Access earned, not chanced. Start with today&apos;s challenge.
              </p>
            </div>
            <Link href="/challenge">
              <Button size="lg">Enter today&apos;s challenge</Button>
            </Link>
          </CardBody>
        </Card>
      </SectionContainer>
    </PageShell>
  );
}
