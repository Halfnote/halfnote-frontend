/** Offset-paged lists have no has_more: a page shorter than the size asked for is the last. */
export function nextOffset<T>(pages: T[][], size: number): number | undefined {
  const last = pages[pages.length - 1];
  if (!last || last.length < size) return undefined;
  return pages.reduce((n, page) => n + page.length, 0);
}
