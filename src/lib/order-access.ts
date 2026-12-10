export function canReadCustomerOrder(
  order: { source: string | null; customer_device_hash?: string | null },
  deviceHash: string | null,
  isStaff: boolean,
) {
  if (isStaff) return true;
  if (order.source === "cashier") return false;
  return (
    !order.customer_device_hash || order.customer_device_hash === deviceHash
  );
}
