"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/stores/cart";
import { createOrder } from "@/services/order.service";
import { rememberCustomerOrder } from "@/lib/customer-order-history";
import { CreditCard, Banknote, MapPin, QrCode } from "lucide-react";
import { PaymentMethod } from "@/types/order";

const paymentOptions = [
  { value: "cash" as const, label: "Tunai", Icon: Banknote },
  { value: "bca_va" as const, label: "BCA Virtual Account", Icon: CreditCard },
  { value: "qris" as const, label: "QRIS", Icon: QrCode },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { items, total, clearCart, tableNumber } = useCart();
  const [name, setName] = useState("");
  const [pay, setPay] = useState<PaymentMethod>("cash");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!name || !items.length) return;

    try {
      setLoading(true);

      const order = await createOrder({
        customer_name: name,
        payment_method: pay,
        table_number: tableNumber,
        source: "customer",
        items,
      });

      rememberCustomerOrder(order.id);
      clearCart();
      router.push(`/payment/${order.id}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-brand-cream p-4 animate-in fade-in duration-300">
      <div className="mx-auto max-w-xl space-y-5 rounded-3xl bg-white p-6 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-green/70">hardi Coffee and Eatery</p>
          <h1 className="mt-2 text-2xl font-bold text-brand-dark">Checkout</h1>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-brand-mint p-4 text-brand-green">
          <MapPin className="size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] opacity-70">Lokasi pesanan</p>
            <p className="font-bold">{tableNumber ? `Meja ${tableNumber}` : "Take away / tanpa nomor meja"}</p>
          </div>
        </div>

        <input className="w-full rounded-xl border p-3" placeholder="Nama" value={name} onChange={e=>setName(e.target.value)} />
        <div className="space-y-2">
          {paymentOptions.map(({ value, label, Icon })=>(
            <button key={value} type="button" onClick={()=>setPay(value)}
              className={`flex w-full items-center gap-3 rounded-2xl border p-4 transition ${pay===value?"border-brand-green bg-brand-mint text-brand-green":""}`}>
              <Icon className="h-5 w-5"/>
              {label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-neutral-100 p-4 font-semibold">
          Total Rp{total.toLocaleString("id-ID")}
        </div>

        <button disabled={loading} onClick={submit}
          className="w-full rounded-full bg-brand-green p-3 font-bold text-white transition hover:bg-brand-deep active:scale-95 disabled:opacity-50">
          {loading ? "Memproses..." : "Bayar Sekarang"}
        </button>
      </div>
    </main>
  );
}
