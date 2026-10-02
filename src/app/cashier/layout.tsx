"use client";

import { CashierCartProvider } from "@/stores/cashier-cart";
import CashierOrderNotifications from "@/components/cashier/CashierOrderNotifications";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <CashierCartProvider>
      <CashierOrderNotifications />
      {children}
    </CashierCartProvider>
  );
}
