export const dynamic = "force-dynamic";

import RestaurantTablePage from "@/components/table/RestaurantTablePage";
import { getRestaurantTables } from "@/services/restaurant-table.service";

export default async function Page() {
  const tables = await getRestaurantTables();
  return <RestaurantTablePage tables={tables} />;
}
