import { describe, expect, it } from "vitest";
import { buildCampaignReportCsv } from "./analytics.csv";
import type { CampaignReport } from "./analytics.serializer";

function report(overrides: Partial<CampaignReport> = {}): CampaignReport {
  return {
    campaign: {
      id: "11111111-1111-1111-1111-111111111111",
      title: "Summer Splash",
      sponsorName: "Acme Co",
      utmCampaign: "summer",
    },
    period: { from: "2026-06-01T00:00:00.000Z", to: "2026-06-30T23:59:59.000Z" },
    metrics: {
      sessionStarts: 100,
      completedValidViews: 80,
      invalidSessions: 10,
      expiredSessions: 10,
      clicks: 25,
      attemptsGenerated: 80,
      uniqueViewers: 60,
      skippedSessions: 5,
      skipRate: 0.05,
      averageWatchSeconds: 12.5,
      fraudFilteredViews: 0,
    },
    daily: [
      {
        date: "2026-06-01",
        sessionStarts: 50,
        completedValidViews: 40,
        clicks: 12,
        attemptsGenerated: 40,
      },
      {
        date: "2026-06-02",
        sessionStarts: 50,
        completedValidViews: 40,
        clicks: 13,
        attemptsGenerated: 40,
      },
    ],
    ...overrides,
  };
}

const PII_TOKENS = [
  "email",
  "phone",
  "ip_hash",
  "ip_address",
  "device",
  "fingerprint",
  "kyc",
  "payout",
  "user_id",
  "@",
];

describe("buildCampaignReportCsv", () => {
  it("emits aggregate metrics and a daily section", () => {
    const csv = buildCampaignReportCsv(report());
    expect(csv).toContain("session_starts,100");
    expect(csv).toContain("attempts_generated,80");
    expect(csv).toContain(
      "date,session_starts,completed_valid_views,clicks,attempts_generated",
    );
    expect(csv).toContain("2026-06-01,50,40,12,40");
    expect(csv.endsWith("\r\n")).toBe(true);
  });

  it("contains no PII field names or markers", () => {
    const csv = buildCampaignReportCsv(report()).toLowerCase();
    for (const token of PII_TOKENS) {
      expect(csv.includes(token)).toBe(false);
    }
  });

  it("neutralises spreadsheet formula injection in text fields", () => {
    const csv = buildCampaignReportCsv(
      report({
        campaign: {
          id: "11111111-1111-1111-1111-111111111111",
          title: "=HYPERLINK(evil)",
          sponsorName: "Acme Co",
          utmCampaign: null,
        },
      }),
    );
    expect(csv).toContain("'=HYPERLINK(evil)");
    expect(csv).not.toContain(",=HYPERLINK(evil)");
  });
});
