import { PageShell, PageHeader } from "@/components/layout/PageShell";
import { ChallengeView } from "@/components/challenge/ChallengeView";
import { apiRequest } from "@/lib/api/client";
import type { PublicDraw } from "@/lib/api/types";
import { stripUnrevealedSecrets } from "@/lib/safety/draw";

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

export default async function ChallengePage() {
  const draw = await getCurrentDraw();

  return (
    <PageShell narrow>
      <PageHeader
        eyebrow="Daily challenge"
        title="Submit your guess"
        description="Focused, deliberate, verifiable. No leaderboard. No hints. Server UTC is authoritative."
      />
      <ChallengeView initialDraw={draw} />
    </PageShell>
  );
}
