import CategoryHeader from "./CategoryHeader";
import CategoryTable from "./CategoryTable";
import CategoryDialog from "./CategoryDialog";
import { Category } from "@/types/category";

export default function CategoryPage({ categories }: { categories: Category[] }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <CategoryHeader />
        <CategoryDialog />
      </div>

      <CategoryTable categories={categories} />
    </div>
  );
}
