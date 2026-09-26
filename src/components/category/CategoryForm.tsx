 "use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Category } from "@/types/category";
import { createCategoryService, updateCategoryService } from "@/services/category.service";
import { useRouter } from "next/navigation";
import Notification from "@/components/ui/Notification";

export default function CategoryForm({ category, onSuccess }: { category?: Category; onSuccess?: () => void }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    try {
      setLoading(true);
      setError("");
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
      setError(error instanceof Error ? error.message : "Kategori gagal disimpan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Notification type="error" message={error} />}
      <Input name="name" placeholder="Category name" defaultValue={category?.name} required />
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Saving..." : "Save Category"}
      </Button>
    </form>
  );
}
