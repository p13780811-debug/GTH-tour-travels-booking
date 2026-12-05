export const destinationDirectoryPageSize = 18;

type DirectoryPage<T> = {
  rows: T[];
  page: number;
  hasNext: boolean;
  // A number is reported only when we observed the end of this exact scope.
  total: number | null;
};

/** Read the requested page plus one lookahead. Never put an exact count on
 * the normal browse path. Deep links beyond the end still clamp to the last
 * page using an exact count, without re-reading the same page.
 */
export async function loadDirectoryWindow<T>(
  requestedPage: number,
  read: (page: number) => Promise<T[]>,
  count: () => Promise<number>,
): Promise<DirectoryPage<T>> {
  const size = destinationDirectoryPageSize;
  let page = requestedPage;
  let rows = await read(page);
  if (page > 1 && !rows.length) {
    const exactCount = await count();
    if (exactCount === 0) return { rows: [], page: 1, total: 0, hasNext: false };
    const lastPage = Math.ceil(exactCount / size);
    if (lastPage >= page) throw new Error("Destination page and exact count disagree");
    page = lastPage;
    rows = await read(page);
    if (!rows.length) throw new Error("Destination page changed while resolving bounds");
  }
  const hasNext = rows.length > size;
  return {
    rows: rows.slice(0, size), page, hasNext,
    total: hasNext ? null : (page - 1) * size + rows.length,
  };
}
