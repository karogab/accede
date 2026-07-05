import { notFoundError } from "../../api/errors";
import {
  findCampaignBasics,
  getCampaignAttemptsGenerated,
  getCampaignClicks,
  getCampaignDailyBreakdown,
  getCampaignSessionMetrics,
  listCampaignsForSummary,
  type ReportWindow,
} from "./analytics.repository";
import {
  buildCampaignReport,
  type CampaignReport,
} from "./analytics.serializer";

const DEFAULT_WINDOW_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Resolves a bounded UTC window. When `to` is omitted it defaults to now; when
 * `from` is omitted it defaults to 30 days before `to`. Never trusts client time
 * for anything other than the report range itself.
 */
export function resolveReportWindow(query: {
  from?: Date;
  to?: Date;
}): ReportWindow {
  const to = query.to ?? new Date();
  const from = query.from ?? new Date(to.getTime() - DEFAULT_WINDOW_DAYS * MS_PER_DAY);
  return { from, to };
}

export async function getCampaignReport(
  campaignId: string,
  query: { from?: Date; to?: Date },
): Promise<CampaignReport> {
  const campaign = await findCampaignBasics(campaignId);
  if (!campaign) {
    throw notFoundError("Sponsor campaign not found.");
  }

  const window = resolveReportWindow(query);
  const [session, clicks, attemptsGenerated, daily] = await Promise.all([
    getCampaignSessionMetrics(campaignId, window),
    getCampaignClicks(campaignId, window),
    getCampaignAttemptsGenerated(campaignId, window),
    getCampaignDailyBreakdown(campaignId, window),
  ]);

  return buildCampaignReport({
    campaign,
    window,
    session,
    clicks,
    attemptsGenerated,
    daily,
  });
}

export interface AnalyticsSummary {
  period: { from: string; to: string };
  campaigns: Array<{
    id: string;
    title: string;
    sponsorName: string;
    sessionStarts: number;
    completedValidViews: number;
    attemptsGenerated: number;
  }>;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export async function getAnalyticsSummary(query: {
  from?: Date;
  to?: Date;
  page: number;
  pageSize: number;
}): Promise<AnalyticsSummary> {
  const window = resolveReportWindow(query);
  const skip = (query.page - 1) * query.pageSize;
  const { campaigns, total } = await listCampaignsForSummary(
    window,
    skip,
    query.pageSize,
  );

  const rows = await Promise.all(
    campaigns.map(async (campaign) => {
      const [session, attemptsGenerated] = await Promise.all([
        getCampaignSessionMetrics(campaign.id, window),
        getCampaignAttemptsGenerated(campaign.id, window),
      ]);
      return {
        id: campaign.id,
        title: campaign.title,
        sponsorName: campaign.sponsorName,
        sessionStarts: session.sessionStarts,
        completedValidViews: session.completedValidViews,
        attemptsGenerated,
      };
    }),
  );

  return {
    period: { from: window.from.toISOString(), to: window.to.toISOString() },
    campaigns: rows,
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}
