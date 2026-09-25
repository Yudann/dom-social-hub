 "use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Category } from "@/types/category";
import { createCategoryService, updateCategoryService } from "@/services/category.service";
import { useRouter } from "next/navigation";

export default function CategoryForm({ category, onSuccess }: { category?: Category; onSuccess?: () => void }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    try {
      setLoading(true);
      const payload = { name: String(formData.get("name")) };

      if (category) {
        await updateCategoryService(category.id, payload);
      } else {
        await createCategoryService(payload);
      }

      router.refresh();
      onSuccess?.();
    } catch (error) {
      console.error(error);
      alert("Failed save category");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input name="name" placeholder="Category name" defaultValue={category?.name} required />
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Saving..." : "Save Category"}
      </Button>
    </form>
  );
}
