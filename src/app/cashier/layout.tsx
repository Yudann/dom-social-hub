"use client";

import StaffLogout from "@/components/auth/StaffLogout";
import Link from "next/link";
import { CashierCartProvider } from "@/stores/cashier-cart";
import CashierOrderNotifications from "@/components/cashier/CashierOrderNotifications";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <CashierCartProvider>
      <nav
        aria-label="Navigasi kasir"
        className="flex flex-wrap items-center justify-between gap-3 border-b bg-white px-5 py-3"
      >
        <div className="flex gap-4">
          <Link className="py-3 font-semibold" href="/cashier/billing">
            POS
          </Link>
          <Link className="py-3 font-semibold" href="/cashier/orders">
            Pesanan
          </Link>
        </div>
        <StaffLogout />
      </nav>
      <CashierOrderNotifications />
      {children}
    </CashierCartProvider>
  );
}
