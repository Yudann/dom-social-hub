import "server-only";
import { getRestaurantTables } from "@/services/restaurant-table.service";
export async function tableContext(raw?: string) {
  if (!raw) return { tableNumber: null, error: null };
  const rows = await getRestaurantTables();
  const row = rows.find(
    (table) =>
      String(table.table_number) === raw.trim() && table.status !== "inactive",
  );
  return row
    ? { tableNumber: String(row.table_number), error: null }
    : {
        tableNumber: null,
        error:
          "QR meja tidak valid atau meja tidak aktif. Pindai ulang QR yang tersedia di meja atau hubungi kasir.",
      };
}
