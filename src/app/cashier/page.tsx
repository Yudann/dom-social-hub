import Link from "next/link";
import { ReceiptText, ShoppingCart } from "lucide-react";

const menus = [
  ["Orders", "/cashier/orders", ShoppingCart],
  ["Cashier System", "/cashier/billing", ReceiptText],
] as const;

export default function CashierPage() {
  return (
    <main className="min-h-screen bg-neutral-50 p-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold">Cashier Dashboard</h1>
        <p className="mt-2 text-muted-foreground">
          Kelola pesanan dan pembayaran pelanggan.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2 ">
          {menus.map(([title, href, Icon]) => (
            <Link key={href} href={href}>
              <div className="rounded-3xl bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                <Icon className="h-8 w-8" />
                <h2 className="mt-4 font-semibold">{title}</h2>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
