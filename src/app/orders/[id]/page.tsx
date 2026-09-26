export const dynamic = "force-dynamic";

import { getOrderById } from "@/services/order.service";
import { CheckCircle2, Clock3, ChefHat, Utensils } from "lucide-react";
import ReceiptCard from "@/components/order/ReceiptCard";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const order = await getOrderById(id);

  const statuses = [
    {
      label: "Pesanan diterima",
      icon: CheckCircle2,
      active: true,
    },
    {
      label: "Sedang diproses",
      icon: ChefHat,
      active: order.status !== "pending",
    },
    {
      label: "Siap disajikan",
      icon: Utensils,
      active: order.status === "ready" || order.status === "completed",
    },
    {
      label: "Selesai",
      icon: CheckCircle2,
      active: order.status === "completed",
    },
  ];

  return (
    <main className="min-h-screen bg-neutral-50 px-4 py-6">
      <div className="mx-auto max-w-md space-y-5">
        {/* Header */}
        <div className="rounded-3xl bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100">
            🍜
          </div>

          <h1 className="mt-4 text-xl font-semibold">Pesanan Berhasil</h1>

          <p className="mt-1 text-sm text-muted-foreground">Nomor Pesanan</p>

          <p className="mt-1 text-lg font-bold">{order.order_number}</p>
        </div>

        {/* Tracking */}
        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 font-semibold">Status Pesanan</h2>

          <div className="space-y-5">
            {statuses.map((item, index) => {
              const Icon = item.icon;

              return (
                <div key={item.label} className="flex items-center gap-4">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full ${
                      item.active
                        ? "bg-black text-white"
                        : "bg-neutral-100 text-neutral-400"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div>
                    <p
                      className={`text-sm ${
                        item.active ? "font-medium" : "text-muted-foreground"
                      }`}
                    >
                      {item.label}
                    </p>

                    {index !== statuses.length - 1 && (
                      <p className="text-xs text-muted-foreground">
                        {item.active ? "Selesai" : "Menunggu"}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Detail Order */}
        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Utensils className="h-5 w-5" />
            <h2 className="font-semibold">Detail Pesanan</h2>
          </div>

          <div className="space-y-3">
            {order.order_items?.map((item: any) => (
              <div key={item.id} className="flex justify-between text-sm">
                <div>
                  <p className="font-medium">{item.product?.name}</p>

                  <p className="text-muted-foreground">
                    {item.quantity} x Rp
                    {item.price.toLocaleString("id-ID")}
                  </p>
                </div>

                <p className="font-medium">
                  Rp
                  {item.subtotal.toLocaleString("id-ID")}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 border-t pt-4">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total</span>

              <span className="text-lg font-bold">
                Rp
                {order.total_amount.toLocaleString("id-ID")}
              </span>
            </div>
          </div>
        </div>
        <ReceiptCard order={order} showHome />
      </div>
    </main>
  );
}
