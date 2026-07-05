import type {
  CampaignBasics,
  CampaignDailyRow,
  CampaignSessionMetrics,
} from "./analytics.repository";

export interface CampaignReport {
  campaign: {
    id: string;
    title: string;
    sponsorName: string;
    utmCampaign: string | null;
  };
  period: { from: string; to: string };
  metrics: {
    sessionStarts: number;
    completedValidViews: number;
    invalidSessions: number;
    expiredSessions: number;
    clicks: number;
    attemptsGenerated: number;
    uniqueViewers: number;
    skippedSessions: number;
    skipRate: number;
    averageWatchSeconds: number | null;
    /**
     * Placeholder until the fraud module lands. Currently always 0; do not
     * present as a validated fraud figure to sponsors.
     */
    fraudFilteredViews: number;
  };
  daily: CampaignDailyRow[];
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function buildCampaignReport(input: {
  campaign: CampaignBasics;
  window: { from: Date; to: Date };
  session: CampaignSessionMetrics;
  clicks: number;
  attemptsGenerated: number;
  daily: CampaignDailyRow[];
}): CampaignReport {
  const { session } = input;
  const skipRate =
    session.sessionStarts > 0
      ? round(session.skippedSessions / session.sessionStarts, 4)
      : 0;
  const averageWatchSeconds =
    session.averageWatchMs === null
      ? null
      : round(session.averageWatchMs / 1000, 2);

  return {
    campaign: {
      id: input.campaign.id,
      title: input.campaign.title,
      sponsorName: input.campaign.sponsorName,
      utmCampaign: input.campaign.utmCampaign,
    },
    period: {
      from: input.window.from.toISOString(),
      to: input.window.to.toISOString(),
    },
    metrics: {
      sessionStarts: session.sessionStarts,
      completedValidViews: session.completedValidViews,
      invalidSessions: session.invalidSessions,
      expiredSessions: session.expiredSessions,
      clicks: input.clicks,
      attemptsGenerated: input.attemptsGenerated,
      uniqueViewers: session.uniqueViewers,
      skippedSessions: session.skippedSessions,
      skipRate,
      averageWatchSeconds,
      fraudFilteredViews: 0,
    },
    daily: input.daily,
  };
}
