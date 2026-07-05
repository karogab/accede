export function formatDateUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function getTodayUtc(): string {
  return formatDateUtc(new Date());
}

export function parseUtcDate(dateUtc: string): Date {
  return new Date(`${dateUtc}T00:00:00.000Z`);
}

export function getMsUntilUtcMidnight(serverTimeIso: string): number {
  const serverTime = new Date(serverTimeIso);
  const nextMidnight = new Date(serverTime);
  nextMidnight.setUTCHours(24, 0, 0, 0);
  return Math.max(0, nextMidnight.getTime() - serverTime.getTime());
}

export function formatDuration(ms: number): {
  hours: number;
  minutes: number;
  seconds: number;
} {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { hours, minutes, seconds };
}

export function padTwo(value: number): string {
  return value.toString().padStart(2, "0");
}
