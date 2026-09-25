import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Category } from "@/types/category";
import CategoryRow from "./CategoryRow";

export default function CategoryTable({ categories }: { categories: Category[] }) {
  return (
    <div className="rounded-3xl border bg-white shadow-sm overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead>Products</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories.map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
