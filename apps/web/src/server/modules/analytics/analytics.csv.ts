import type { CampaignReport } from "./analytics.serializer";

/**
 * Escapes a CSV field per RFC 4180 and neutralises spreadsheet formula
 * injection by prefixing risky leading characters.
 */
function csvField(value: string | number): string {
  const raw = String(value);
  const guarded = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(guarded)) {
    return `"${guarded.replace(/"/g, '""')}"`;
  }
  return guarded;
}

const DAILY_HEADER = [
  "date",
  "session_starts",
  "completed_valid_views",
  "clicks",
  "attempts_generated",
] as const;

/**
 * Aggregate-only CSV. Contains NO PII: no email/phone/IP/device/user ids,
 * no KYC or payout data — only per-day campaign counters.
 */
export function buildCampaignReportCsv(report: CampaignReport): string {
  const lines: string[] = [];
  lines.push(["metric", "value"].map(csvField).join(","));
  lines.push(csvRow("campaign_id", report.campaign.id));
  lines.push(csvRow("campaign_title", report.campaign.title));
  lines.push(csvRow("sponsor_name", report.campaign.sponsorName));
  lines.push(csvRow("period_from", report.period.from));
  lines.push(csvRow("period_to", report.period.to));
  lines.push(csvRow("session_starts", report.metrics.sessionStarts));
  lines.push(csvRow("completed_valid_views", report.metrics.completedValidViews));
  lines.push(csvRow("invalid_sessions", report.metrics.invalidSessions));
  lines.push(csvRow("expired_sessions", report.metrics.expiredSessions));
  lines.push(csvRow("clicks", report.metrics.clicks));
  lines.push(csvRow("attempts_generated", report.metrics.attemptsGenerated));
  lines.push(csvRow("unique_viewers", report.metrics.uniqueViewers));
  lines.push(csvRow("skipped_sessions", report.metrics.skippedSessions));
  lines.push(csvRow("skip_rate", report.metrics.skipRate));
  lines.push(
    csvRow("average_watch_seconds", report.metrics.averageWatchSeconds ?? ""),
  );
  lines.push(csvRow("fraud_filtered_views", report.metrics.fraudFilteredViews));

  lines.push("");
  lines.push(DAILY_HEADER.map(csvField).join(","));
  for (const row of report.daily) {
    lines.push(
      [
        row.date,
        row.sessionStarts,
        row.completedValidViews,
        row.clicks,
        row.attemptsGenerated,
      ]
        .map(csvField)
        .join(","),
    );
  }

  return `${lines.join("\r\n")}\r\n`;
}

function csvRow(key: string, value: string | number): string {
  return [key, value].map(csvField).join(",");
}
