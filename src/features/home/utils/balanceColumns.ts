/**
 * Splits items into `count` columns of similar height: each item goes to the
 * column that is shortest so far, by `weight`. A masonry layout without CSS
 * `columns`, which WebKit and some Chromium builds paint wrong when the cards
 * carry filters or transforms.
 */
export function balanceColumns<T>(items: T[], count: number, weight: (item: T) => number): T[][] {
  const columns: T[][] = Array.from({ length: Math.max(1, count) }, () => []);
  const heights = columns.map(() => 0);
  for (const item of items) {
    const shortest = heights.indexOf(Math.min(...heights));
    columns[shortest].push(item);
    heights[shortest] += weight(item);
  }
  return columns;
}
