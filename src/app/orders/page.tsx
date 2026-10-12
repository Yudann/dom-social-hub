"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, ClipboardList } from "lucide-react";
import { useRouter } from "next/navigation";
import CustomerBottomNav from "@/components/customer/CustomerBottomNav";

export default function OrdersPage() {
  const router = useRouter();
  const [orderId, setOrderId] = useState("");

  useEffect(() => {
    const lastOrderId = window.localStorage.getItem("hardy-last-order-id");
    if (lastOrderId) queueMicrotask(() => setOrderId(lastOrderId));
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = orderId.trim();
    if (value) router.push(`/orders/${encodeURIComponent(value)}`);
  }

  return (
    <main className="min-h-screen bg-brand-cream px-5 pb-28 pt-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold tracking-[-0.04em] text-brand-dark">Pesanan Saya</h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-neutral-500">Masukkan ID pesanan dari halaman pembayaran untuk melihat status dan detail pesananmu.</p>

        <section className="mt-8 rounded-3xl bg-brand-mint p-6">
          <div className="flex size-12 items-center justify-center rounded-full bg-brand-green text-white"><ClipboardList className="size-6" /></div>
          <h2 className="mt-5 text-lg font-bold text-brand-dark">Lacak pesanan</h2>
          <form onSubmit={submit} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <label htmlFor="order-id" className="sr-only">Nomor pesanan</label>
            <input id="order-id" value={orderId} onChange={(event) => setOrderId(event.target.value)} placeholder="Tempel ID pesanan" className="h-12 flex-1 rounded-full border-0 bg-white px-5 text-sm outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-brand-green" />
            <button type="submit" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-green px-5 text-sm font-bold text-white hover:bg-brand-deep">Lihat Status <ArrowRight className="size-4" /></button>
          </form>
        </section>
      </div>
      <CustomerBottomNav />
    </main>
  );
}
