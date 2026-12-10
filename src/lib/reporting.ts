export type ReportOrder = {
  created_at: string;
  payment_status?: string;
  status: string;
  total_amount: number;
  payment_method?: string;
  items?: {
    product_name?: string;
    product?: { name: string };
    quantity: number;
    subtotal: number;
  }[];
};
export function wibDate(value: Date | string = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(typeof value === "string" ? new Date(value) : value);
}
export function validDate(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value
  );
}
export function nextDate(value: string) {
  if (!validDate(value)) throw new Error("Tanggal tidak valid.");
  return new Date(Date.parse(value + "T00:00:00Z") + 86400000)
    .toISOString()
    .slice(0, 10);
}
export function reportPeriod(from?: string, to?: string) {
  const end = to || wibDate();
  const start = from || end;
  if (!validDate(start) || !validDate(end) || start > end)
    throw new Error(
      "Rentang tanggal tidak valid. Tanggal awal harus sebelum atau sama dengan tanggal akhir.",
    );
  return { from: start, to: end, until: nextDate(end) };
}
export function summarizeOrders(orders: ReportOrder[]) {
  const paid = orders.filter((order) => order.payment_status === "paid");
  const methods: Record<string, number> = {};
  const products: Record<string, { quantity: number; revenue: number }> = {};
  for (const order of paid) {
    const method = order.payment_method || "Lainnya";
    methods[method] = (methods[method] || 0) + Number(order.total_amount);
    for (const item of order.items || []) {
      const name = item.product_name || item.product?.name || "Menu historis";
      const prior = products[name] || { quantity: 0, revenue: 0 };
      products[name] = {
        quantity: prior.quantity + item.quantity,
        revenue: prior.revenue + item.subtotal,
      };
    }
  }
  return {
    totalOrders: orders.length,
    paidOrders: paid.length,
    revenue: paid.reduce((sum, order) => sum + Number(order.total_amount), 0),
    unpaidOrders: orders.filter(
      (order) =>
        order.payment_status !== "paid" && order.status !== "cancelled",
    ).length,
    operationalOrders: orders.filter(
      (order) =>
        order.payment_status === "paid" &&
        !["completed", "cancelled"].includes(order.status),
    ).length,
    methods,
    bestSellers: Object.entries(products)
      .sort((a, b) => b[1].quantity - a[1].quantity)
      .slice(0, 10),
  };
}
