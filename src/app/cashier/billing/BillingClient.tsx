"use client";

import { useState } from "react";
import { getProducts } from "@/services/product.service";
import { createOrder } from "@/services/order.service";
import { useCashierCart } from "@/stores/cashier-cart";
import { ShoppingCart, Plus, Minus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function BillingPage({products}:{products:any[]}) {
  const {items,add,change,remove,total,clear}=useCashierCart();
  const [table,setTable]=useState("");
  const [name,setName]=useState("");
  const [loading,setLoading]=useState(false);

  async function submit(){
    setLoading(true);
    await createOrder({
      customer_name:name || "Walk In Customer",
      table_number:table,
      source:"cashier",
      payment_method:"cash",
      items:items.map(i=>({
        product_id:i.product_id,
        quantity:i.quantity,
        price:i.price
      }))
    });
    clear();
    setLoading(false);
    alert("Order berhasil dibuat");
  }

  return (
    <main className="min-h-screen bg-neutral-50 p-5">
      <div className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-[1.4fr_1fr]">

        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <h1 className="mb-5 text-2xl font-bold">Cashier Billing</h1>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map(p=>(
            <button key={p.id}
              onClick={()=>add(p)}
              className="rounded-2xl border bg-white p-3 text-left transition hover:shadow-md">
              {p.image_url ? (
                <img src={p.image_url} className="h-32 w-full rounded-xl object-cover"/>
              ):(
                <div className="h-32 rounded-xl bg-neutral-100"/>
              )}
              <p className="mt-3 font-semibold">{p.name}</p>
              <p>Rp{p.price.toLocaleString("id-ID")}</p>
              <Plus className="mt-2 h-4 w-4"/>
            </button>
          ))}
          </div>
        </section>

        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <ShoppingCart/>
            <h2 className="text-xl font-bold">Current Order</h2>
          </div>

          <div className="mt-5 space-y-3">
          {items.map(i=>(
            <div key={i.product_id} className="flex justify-between rounded-2xl bg-neutral-50 p-3">
              <div>
                <p className="font-medium">{i.name}</p>
                <p>Rp{(i.price*i.quantity).toLocaleString("id-ID")}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={()=>change(i.product_id,-1)}><Minus className="h-4 w-4"/></button>
                {i.quantity}
                <button onClick={()=>change(i.product_id,1)}><Plus className="h-4 w-4"/></button>
                <button onClick={()=>remove(i.product_id)}><Trash2 className="h-4 w-4 text-red-500"/></button>
              </div>
            </div>
          ))}
          </div>

          <input className="mt-5 w-full rounded-xl border p-3" placeholder="Nama Customer" value={name} onChange={e=>setName(e.target.value)}/>
          <input className="mt-3 w-full rounded-xl border p-3" placeholder="Nomor Meja" value={table} onChange={e=>setTable(e.target.value)}/>

          <div className="mt-5 flex justify-between text-lg font-bold">
            <span>Total</span>
            <span>Rp{total.toLocaleString("id-ID")}</span>
          </div>

          <Button disabled={!items.length || loading} onClick={submit} className="mt-5 h-12 w-full rounded-2xl">
            {loading?"Menyimpan...":"Buat Order"}
          </Button>
        </section>
      </div>
    </main>
  );
}
