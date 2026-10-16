const HISTORY_KEY = "hardy-customer-order-ids";
const LEGACY_LAST_ORDER_KEY = "hardy-last-order-id";
const MAX_HISTORY_ITEMS = 50;
const UUID_PATTERN = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

function readStoredIds() {
  try {
    const stored = window.localStorage.getItem(HISTORY_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string" && UUID_PATTERN.test(id))
      : [];
  } catch {
    return [];
  }
}

export function readCustomerOrderIds() {
  if (typeof window === "undefined") return [];

  let legacyId: string | null = null;
  try {
    legacyId = window.localStorage.getItem(LEGACY_LAST_ORDER_KEY);
  } catch {
    return [];
  }

  return Array.from(new Set([legacyId, ...readStoredIds()].filter(
    (id): id is string => typeof id === "string" && UUID_PATTERN.test(id),
  ))).slice(0, MAX_HISTORY_ITEMS);
}

export function rememberCustomerOrder(orderId: string) {
  if (typeof window === "undefined" || !UUID_PATTERN.test(orderId)) return;

  const ids = Array.from(new Set([orderId, ...readCustomerOrderIds()])).slice(0, MAX_HISTORY_ITEMS);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(ids));
    window.localStorage.setItem(LEGACY_LAST_ORDER_KEY, orderId);
  } catch {
    // Order creation should still complete if browser storage is unavailable.
  }
}
