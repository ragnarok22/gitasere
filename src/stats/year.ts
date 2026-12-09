export type WrappedPeriod = {
  year: number;
  from: string;
  to: string;
  isComplete: boolean;
};

/** During January the recap covers the previous year, which is what people want to see. */
export function wrappedPeriod(now: Date): WrappedPeriod {
  const currentYear = now.getUTCFullYear();
  const isJanuary = now.getUTCMonth() === 0;
  const year = isJanuary ? currentYear - 1 : currentYear;
  return {
    year,
    from: `${year}-01-01T00:00:00Z`,
    to: isJanuary ? `${year}-12-31T23:59:59Z` : now.toISOString(),
    isComplete: isJanuary,
  };
}

/** Monthly windows: at most 31 days, so a repository's daily list is never truncated. */
export function monthWindows(period: WrappedPeriod): { from: string; to: string }[] {
  const end = new Date(period.to).getTime();
  const windows: { from: string; to: string }[] = [];
  for (let month = 0; month < 12; month++) {
    const from = Date.UTC(period.year, month, 1);
    if (from > end) break;
    const to = Math.min(Date.UTC(period.year, month + 1, 1) - 1000, end);
    windows.push({ from: new Date(from).toISOString(), to: new Date(to).toISOString() });
  }
  return windows;
}
