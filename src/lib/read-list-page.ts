// PostgREST returns PGRST103/416 for a page beyond the last row. Treat it as
// an empty page while preserving the filtered total, not a service outage.
export async function readListPage<T, E extends { code?: string }>(
  fetchPage: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: E | null; count: number | null }>,
  page: number,
  size = 50,
) {
  const result = await fetchPage((page - 1) * size, page * size - 1);
  if (result.error?.code !== "PGRST103") return result;
  const first = await fetchPage(0, 0);
  return { ...first, data: first.error ? null : [] };
}
