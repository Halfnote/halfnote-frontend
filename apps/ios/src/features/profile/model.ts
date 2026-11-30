export interface SpreadBar {
  rating: number;
  count: number;
  /** The largest bar (all of them on a tie); none when every count is 0. */
  top: boolean;
}

/** `rating_counts` as ten bars, with the average rating, or null when nothing is rated. */
export function spread(counts: number[]): { bars: SpreadBar[]; average: number | null } {
  const max = Math.max(0, ...counts);
  const total = counts.reduce((a, n) => a + n, 0);
  const sum = counts.reduce((a, n, i) => a + n * (i + 1), 0);
  return {
    bars: counts.map((count, i) => ({ rating: i + 1, count, top: max > 0 && count === max })),
    average: total ? sum / total : null,
  };
}

/** "788", "1.2k" */
export const shortCount = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n));
