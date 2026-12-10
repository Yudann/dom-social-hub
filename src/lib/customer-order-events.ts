import type { Order } from "@/types/order";
export function subscribeCustomerOrders(
  ids: string[],
  onUpdate: (row: Pick<Order, "id" | "status" | "payment_status">) => void,
  onConnection?: (connected: boolean) => void,
) {
  if (!ids.length) return () => {};
  const source = new EventSource(
    "/api/customer/order-events?ids=" +
      encodeURIComponent(ids.slice(0, 50).join(",")),
  );
  source.addEventListener("connected", () => onConnection?.(true));
  source.addEventListener("unavailable", () => onConnection?.(false));
  source.onerror = () => onConnection?.(false);
  source.onmessage = (event) => {
    try {
      const row = JSON.parse(event.data);
      if (
        ids.includes(row.id) &&
        ["pending", "processing", "ready", "completed", "cancelled"].includes(
          row.status,
        )
      )
        onUpdate(row);
    } catch {
      /* Ignore invalid events; authenticated polling remains available. */
    }
  };
  return () => {
    source.close();
    onConnection?.(false);
  };
}
