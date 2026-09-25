"use client";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
export default function ProductFilter() {
  return (
    <div className="flex flex-col gap-3 md:flex-row">
      <Input placeholder="Search product..." />
      <Select>
        <SelectTrigger>
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          <SelectItem value="food">Food</SelectItem>
          <SelectItem value="drink">Drink</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
