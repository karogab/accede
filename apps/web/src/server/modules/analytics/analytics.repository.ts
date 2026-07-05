import { Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma";

export interface ReportWindow {
  from: Date;
  to: Date;
}

export interface CampaignSessionMetrics {
  sessionStarts: number;
  completedValidViews: number;
  invalidSessions: number;
  expiredSessions: number;
  uniqueViewers: number;
  skippedSessions: number;
  averageWatchMs: number | null;
}

export interface CampaignDailyRow {
  date: string;
  sessionStarts: number;
  completedValidViews: number;
  clicks: number;
  attemptsGenerated: number;
}

export interface CampaignBasics {
  id: string;
  title: string;
  sponsorName: string;
  utmCampaign: string | null;
}

export async function findCampaignBasics(
  id: string,
): Promise<CampaignBasics | null> {
  const campaign = await prisma.sponsorCampaign.findUnique({
    where: { id },
    select: { id: true, title: true, sponsorName: true, utmCampaign: true },
  });
  return campaign;
}

/**
 * Session-derived metrics for a campaign. `ad_view_sessions` is the billing
 * source of truth for impressions and valid views (never client beacons).
 */
export async function getCampaignSessionMetrics(
  campaignId: string,
  window: ReportWindow,
): Promise<CampaignSessionMetrics> {
  const startedWhere: Prisma.AdViewSessionWhereInput = {
    campaignId,
    startedAt: { gte: window.from, lte: window.to },
  };

  const [
    sessionStarts,
    completedValidViews,
    invalidSessions,
    expiredSessions,
    skippedSessions,
    uniqueViewerGroups,
    watch,
  ] = await Promise.all([
    prisma.adViewSession.count({ where: startedWhere }),
    prisma.adViewSession.count({
      where: { ...startedWhere, status: "completed" },
    }),
    prisma.adViewSession.count({
      where: { ...startedWhere, status: "invalid" },
    }),
    prisma.adViewSession.count({
      where: { ...startedWhere, status: "expired" },
    }),
    prisma.adViewSession.count({
      where: { ...startedWhere, skipUsed: true },
    }),
    prisma.adViewSession.groupBy({
      by: ["userId"],
      where: startedWhere,
    }),
    prisma.adViewSession.aggregate({
      where: { ...startedWhere, status: "completed" },
      _avg: { watchDurationMs: true },
    }),
  ]);

  return {
    sessionStarts,
    completedValidViews,
    invalidSessions,
    expiredSessions,
    skippedSessions,
    uniqueViewers: uniqueViewerGroups.length,
    averageWatchMs: watch._avg.watchDurationMs ?? null,
  };
}

/** Clicks are analytics-only and NEVER mint tokens. */
export async function getCampaignClicks(
  campaignId: string,
  window: ReportWindow,
): Promise<number> {
  return prisma.analyticsEvent.count({
    where: {
      campaignId,
      eventName: "sponsor.click",
      occurredAt: { gte: window.from, lte: window.to },
    },
  });
}

/**
 * Attempts generated = sponsor_ad tokens minted, joined through the ad session
 * that produced them. Reconciles with `attempt_tokens` source of truth.
 */
export async function getCampaignAttemptsGenerated(
  campaignId: string,
  window: ReportWindow,
): Promise<number> {
  return prisma.attemptToken.count({
    where: {
      source: "sponsor_ad",
      issuedAt: { gte: window.from, lte: window.to },
      adViewSession: { campaignId },
    },
  });
}

export async function getCampaignDailyBreakdown(
  campaignId: string,
  window: ReportWindow,
): Promise<CampaignDailyRow[]> {
  const rows = await prisma.$queryRaw<
    Array<{
      date: string;
      session_starts: bigint;
      completed_valid_views: bigint;
      clicks: bigint;
      attempts_generated: bigint;
    }>
  >`
    WITH days AS (
      SELECT
        to_char(date_trunc('day', s.started_at), 'YYYY-MM-DD') AS date,
        count(*) AS session_starts,
        count(*) FILTER (WHERE s.status = 'completed') AS completed_valid_views
      FROM ad_view_sessions s
      WHERE s.campaign_id = ${campaignId}::uuid
        AND s.started_at >= ${window.from}
        AND s.started_at <= ${window.to}
      GROUP BY 1
    ),
    clicks AS (
      SELECT
        to_char(date_trunc('day', e.occurred_at), 'YYYY-MM-DD') AS date,
        count(*) AS clicks
      FROM analytics_events e
      WHERE e.campaign_id = ${campaignId}::uuid
        AND e.event_name = 'sponsor.click'
        AND e.occurred_at >= ${window.from}
        AND e.occurred_at <= ${window.to}
      GROUP BY 1
    ),
    attempts AS (
      SELECT
        to_char(date_trunc('day', t.issued_at), 'YYYY-MM-DD') AS date,
        count(*) AS attempts_generated
      FROM attempt_tokens t
      JOIN ad_view_sessions s2 ON s2.id = t.ad_view_session_id
      WHERE t.source = 'sponsor_ad'
        AND s2.campaign_id = ${campaignId}::uuid
        AND t.issued_at >= ${window.from}
        AND t.issued_at <= ${window.to}
      GROUP BY 1
    )
    SELECT
      COALESCE(d.date, c.date, a.date) AS date,
      COALESCE(d.session_starts, 0) AS session_starts,
      COALESCE(d.completed_valid_views, 0) AS completed_valid_views,
      COALESCE(c.clicks, 0) AS clicks,
      COALESCE(a.attempts_generated, 0) AS attempts_generated
    FROM days d
    FULL OUTER JOIN clicks c ON c.date = d.date
    FULL OUTER JOIN attempts a ON a.date = COALESCE(d.date, c.date)
    ORDER BY 1 ASC
  `;

  return rows.map((row) => ({
    date: row.date,
    sessionStarts: Number(row.session_starts),
    completedValidViews: Number(row.completed_valid_views),
    clicks: Number(row.clicks),
    attemptsGenerated: Number(row.attempts_generated),
  }));
}

export async function listCampaignsForSummary(
  window: ReportWindow,
  skip: number,
  take: number,
): Promise<{ campaigns: CampaignBasics[]; total: number }> {
  const [campaigns, total] = await Promise.all([
    prisma.sponsorCampaign.findMany({
      orderBy: { createdAt: "desc" },
      skip,
      take,
      select: { id: true, title: true, sponsorName: true, utmCampaign: true },
    }),
    prisma.sponsorCampaign.count(),
  ]);
  return { campaigns, total };
}
