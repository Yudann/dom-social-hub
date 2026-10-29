"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createOrder } from "@/services/order.service";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OrderForm({ onSuccess }: { onSuccess?: () => void }) {
  const router = useRouter();
  const [customer, setCustomer] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    await createOrder({
      customer_name: customer,
      source: "cashier",
      payment_method: "pending",
      items: [],
    });

    router.refresh();
    onSuccess?.();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input
        placeholder="Customer name"
        required
        value={customer}
        onChange={(e) => setCustomer(e.target.value)}
      />

      <Button type="submit" className="w-full">
        Save Order
      </Button>
    </form>
  );
}
