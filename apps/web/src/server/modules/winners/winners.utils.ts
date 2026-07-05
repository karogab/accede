export function maskPublicUserLabel(
  userId: string,
  displayName: string | null,
): string {
  if (displayName && displayName.trim().length > 0) {
    const trimmed = displayName.trim();
    if (trimmed.length <= 2) {
      return `${trimmed[0]}*`;
    }
    return `${trimmed.slice(0, 1)}${"*".repeat(Math.min(trimmed.length - 1, 6))}`;
  }

  const suffix = userId.replace(/-/g, "").slice(-4);
  return `player-${suffix}`;
}
