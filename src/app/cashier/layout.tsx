"use client";

import { CashierCartProvider } from "@/stores/cashier-cart";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <CashierCartProvider>{children}</CashierCartProvider>;
}
