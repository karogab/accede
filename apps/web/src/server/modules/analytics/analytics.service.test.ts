import { beforeEach, describe, expect, it, vi } from "vitest";
import * as repo from "./analytics.repository";
import {
  getAnalyticsSummary,
  getCampaignReport,
  resolveReportWindow,
} from "./analytics.service";

vi.mock("./analytics.repository", () => ({
  findCampaignBasics: vi.fn(),
  getCampaignSessionMetrics: vi.fn(),
  getCampaignClicks: vi.fn(),
  getCampaignAttemptsGenerated: vi.fn(),
  getCampaignDailyBreakdown: vi.fn(),
  listCampaignsForSummary: vi.fn(),
}));

const CAMPAIGN_ID = "11111111-1111-1111-1111-111111111111";

const sessionMetrics: repo.CampaignSessionMetrics = {
  sessionStarts: 100,
  completedValidViews: 80,
  invalidSessions: 12,
  expiredSessions: 8,
  uniqueViewers: 60,
  skippedSessions: 5,
  averageWatchMs: 12_500,
};

const dailyRows: repo.CampaignDailyRow[] = [
  {
    date: "2026-06-01",
    sessionStarts: 60,
    completedValidViews: 48,
    clicks: 12,
    attemptsGenerated: 48,
  },
  {
    date: "2026-06-02",
    sessionStarts: 40,
    completedValidViews: 32,
    clicks: 13,
    attemptsGenerated: 32,
  },
];

beforeEach(() => {
  vi.clearAllMocks();
});

describe("resolveReportWindow", () => {
  it("defaults from to 30 days before to", () => {
    const to = new Date("2026-06-30T00:00:00.000Z");
    const window = resolveReportWindow({ to });
    expect(window.to).toEqual(to);
    expect(window.from).toEqual(new Date("2026-05-31T00:00:00.000Z"));
  });
});

describe("getCampaignReport", () => {
  it("throws when campaign does not exist", async () => {
    vi.mocked(repo.findCampaignBasics).mockResolvedValue(null);
    await expect(getCampaignReport(CAMPAIGN_ID, {})).rejects.toThrow(
      /not found/i,
    );
  });

  it("reconciles metrics with session, click and token sources", async () => {
    vi.mocked(repo.findCampaignBasics).mockResolvedValue({
      id: CAMPAIGN_ID,
      title: "Summer Splash",
      sponsorName: "Acme Co",
      utmCampaign: "summer",
    });
    vi.mocked(repo.getCampaignSessionMetrics).mockResolvedValue(sessionMetrics);
    vi.mocked(repo.getCampaignClicks).mockResolvedValue(25);
    vi.mocked(repo.getCampaignAttemptsGenerated).mockResolvedValue(80);
    vi.mocked(repo.getCampaignDailyBreakdown).mockResolvedValue(dailyRows);

    const report = await getCampaignReport(CAMPAIGN_ID, {
      from: new Date("2026-06-01T00:00:00.000Z"),
      to: new Date("2026-06-30T00:00:00.000Z"),
    });

    expect(report.metrics.sessionStarts).toBe(100);
    expect(report.metrics.completedValidViews).toBe(80);
    expect(report.metrics.clicks).toBe(25);
    expect(report.metrics.attemptsGenerated).toBe(80);
    expect(report.metrics.uniqueViewers).toBe(60);
  });

  it("excludes invalid/expired from valid views", async () => {
    setupHappyReport();
    const report = await getCampaignReport(CAMPAIGN_ID, {});
    expect(report.metrics.completedValidViews).toBe(80);
    expect(
      report.metrics.completedValidViews +
        report.metrics.invalidSessions +
        report.metrics.expiredSessions,
    ).toBe(report.metrics.sessionStarts);
  });

  it("attempts generated equals sponsor tokens minted", async () => {
    setupHappyReport();
    const report = await getCampaignReport(CAMPAIGN_ID, {});
    expect(report.metrics.attemptsGenerated).toBe(80);
  });

  it("computes skip rate and average watch seconds", async () => {
    setupHappyReport();
    const report = await getCampaignReport(CAMPAIGN_ID, {});
    expect(report.metrics.skipRate).toBe(0.05);
    expect(report.metrics.averageWatchSeconds).toBe(12.5);
  });

  it("daily breakdown reconciles with totals", async () => {
    setupHappyReport();
    const report = await getCampaignReport(CAMPAIGN_ID, {});
    const dailyStarts = report.daily.reduce((s, r) => s + r.sessionStarts, 0);
    const dailyAttempts = report.daily.reduce(
      (s, r) => s + r.attemptsGenerated,
      0,
    );
    const dailyClicks = report.daily.reduce((s, r) => s + r.clicks, 0);
    expect(dailyStarts).toBe(report.metrics.sessionStarts);
    expect(dailyAttempts).toBe(report.metrics.attemptsGenerated);
    expect(dailyClicks).toBe(report.metrics.clicks);
  });

  it("exposes fraud-filtered as a zero placeholder", async () => {
    setupHappyReport();
    const report = await getCampaignReport(CAMPAIGN_ID, {});
    expect(report.metrics.fraudFilteredViews).toBe(0);
  });
});

describe("getAnalyticsSummary", () => {
  it("returns paginated per-campaign rows", async () => {
    vi.mocked(repo.listCampaignsForSummary).mockResolvedValue({
      campaigns: [
        {
          id: CAMPAIGN_ID,
          title: "Summer Splash",
          sponsorName: "Acme Co",
          utmCampaign: "summer",
        },
      ],
      total: 1,
    });
    vi.mocked(repo.getCampaignSessionMetrics).mockResolvedValue(sessionMetrics);
    vi.mocked(repo.getCampaignAttemptsGenerated).mockResolvedValue(80);

    const summary = await getAnalyticsSummary({ page: 1, pageSize: 25 });

    expect(summary.campaigns).toHaveLength(1);
    expect(summary.campaigns[0]).toMatchObject({
      id: CAMPAIGN_ID,
      sessionStarts: 100,
      completedValidViews: 80,
      attemptsGenerated: 80,
    });
    expect(summary.pagination).toMatchObject({
      page: 1,
      pageSize: 25,
      total: 1,
      totalPages: 1,
    });
  });
});

function setupHappyReport(): void {
  vi.mocked(repo.findCampaignBasics).mockResolvedValue({
    id: CAMPAIGN_ID,
    title: "Summer Splash",
    sponsorName: "Acme Co",
    utmCampaign: "summer",
  });
  vi.mocked(repo.getCampaignSessionMetrics).mockResolvedValue(sessionMetrics);
  vi.mocked(repo.getCampaignClicks).mockResolvedValue(25);
  vi.mocked(repo.getCampaignAttemptsGenerated).mockResolvedValue(80);
  vi.mocked(repo.getCampaignDailyBreakdown).mockResolvedValue(dailyRows);
}
