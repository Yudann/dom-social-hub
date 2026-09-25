import { TableCell, TableRow } from "@/components/ui/table";
import { Category } from "@/types/category";
import CategoryDialog from "./CategoryDialog";
import CategoryDeleteDialog from "./CategoryDeleteDialog";

export default function CategoryRow({ category }: { category: Category }) {
  return (
    <TableRow>
      <TableCell className="font-medium">{category.name}</TableCell>
      <TableCell>{category.slug}</TableCell>
      <TableCell>{category.product_count ?? 0}</TableCell>
      <TableCell className="text-right space-x-2">
        <CategoryDialog category={category} />
        <CategoryDeleteDialog category={category} />
      </TableCell>
    </TableRow>
  );
}
