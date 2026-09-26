export const dynamic = "force-dynamic";

import CategoryPage from "@/components/category/CategoryPage";
import { getCategories } from "@/services/category.service";

export default async function Page() {
  const categories = await getCategories();

  return <CategoryPage categories={categories} />;
}
