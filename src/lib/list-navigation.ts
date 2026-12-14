export function listPage(value?: string) {
  const parsed = Number(value || 1);
  return Number.isSafeInteger(parsed) && parsed > 0 && parsed <= 1000000
    ? parsed
    : 1;
}

// Never interpolate PostgREST control characters into an .or() expression.
export function listSearch(value?: string) {
  return (value || "")
    .replace(/[^\p{L}\p{N}@ .+\-]/gu, "")
    .trim()
    .slice(0, 80);
}

export function pageHref(
  path: string,
  params: Record<string, string | undefined>,
  page: number,
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value) query.set(key, value);
  query.set("page", String(page));
  return path + "?" + query.toString();
}
