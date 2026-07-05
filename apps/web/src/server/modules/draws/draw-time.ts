import type { DailyDraw } from "@prisma/client";

const DATE_UTC_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function formatDateUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function parseDateUtc(value: string): Date {
  if (!DATE_UTC_PATTERN.test(value)) {
    throw new Error("dateUtc must be YYYY-MM-DD");
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || formatDateUtc(parsed) !== value) {
    throw new Error("dateUtc is not a valid calendar date");
  }

  return parsed;
}

export function getCurrentUtcDateString(now = new Date()): string {
  return formatDateUtc(now);
}

export function getDrawWindowStart(dateUtc: string): Date {
  return new Date(`${dateUtc}T00:00:00.000Z`);
}

export function getDrawWindowEnd(dateUtc: string): Date {
  return new Date(`${dateUtc}T23:59:59.999Z`);
}

export function hasDrawWindowStarted(dateUtc: string, now = new Date()): boolean {
  return now.getTime() >= getDrawWindowStart(dateUtc).getTime();
}

export function hasDrawWindowEnded(dateUtc: string, now = new Date()): boolean {
  return now.getTime() > getDrawWindowEnd(dateUtc).getTime();
}

export function dateUtcFromDraw(draw: DailyDraw): string {
  return formatDateUtc(draw.dateUtc);
}
