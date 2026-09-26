"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/stores/cart";
import { createOrder } from "@/services/order.service";
import { CreditCard, Banknote, QrCode } from "lucide-react";
import { useEffect } from "react";
import TablePicker from "@/components/table/TablePicker";
import { getRestaurantTables } from "@/services/table.service";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, total, clearCart } = useCart();
  const [name, setName] = useState("");
  const [table, setTable] = useState("");
  const [pay, setPay] = useState("cash");
  const [loading, setLoading] = useState(false);
  const [tables, setTables] = useState<any[]>([]);

  useEffect(() => {
    getRestaurantTables().then(setTables).catch(console.error);
  }, []);

  async function submit() {
    if (!name || !table || !items.length) return;

    try {
      setLoading(true);

      const order = await createOrder({
        customer_name: name,
        table_number: table,
        payment_method: pay as any,
        source: "customer",
        items,
      });

      clearCart();
      router.push(`/payment/${order.id}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-neutral-50 p-4 animate-in fade-in duration-300">
      <div className="mx-auto max-w-xl space-y-5 rounded-3xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Checkout</h1>

        <input className="w-full rounded-xl border p-3" placeholder="Nama" value={name} onChange={e=>setName(e.target.value)} />
        <div className="space-y-2">
          <p className="font-medium">Pilih Meja</p>
          <TablePicker tables={tables} value={table} onChange={setTable} />
        </div>

        <div className="space-y-2">
          {[
            ["cash","Tunai",Banknote],
            ["bca_va","BCA Virtual Account",CreditCard],
            ["qris","QRIS",QrCode],
          ].map(([value,label,Icon]: any)=>(
            <button key={value} type="button" onClick={()=>setPay(value)}
              className={`flex w-full items-center gap-3 rounded-2xl border p-4 transition ${pay===value?"border-black bg-neutral-100":""}`}>
              <Icon className="h-5 w-5"/>
              {label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-neutral-100 p-4 font-semibold">
          Total Rp{total.toLocaleString("id-ID")}
        </div>

        <button disabled={loading} onClick={submit}
          className="w-full rounded-xl bg-black p-3 text-white transition active:scale-95 disabled:opacity-50">
          {loading ? "Memproses..." : "Bayar Sekarang"}
        </button>
      </div>
    </main>
  );
}
