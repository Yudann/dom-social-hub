"use client";

import { createContext, useContext, useMemo, useState } from "react";
import {
  addCartLine,
  changeCartLine,
  cartLineKey,
  type Variant,
} from "@/lib/cart-items";
import { Product } from "@/types/product";

type CashierItem = {
  product_id: string;
  variant_id?: string | null;
  variant_name?: string | null;
  name: string;
  price: number;
  image_url?: string | null;
  quantity: number;
  stock: number;
};

export type HeldCashierOrder = {
  id: string;
  label: string;
  items: CashierItem[];
  createdAt: number;
};

type CashierCartContext = {
  items: CashierItem[];
  add: (product: Product, variant?: Variant) => void;
  change: (id: string, value: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  hold: (label?: string) => void;
  resume: (id: string) => void;
  heldOrders: HeldCashierOrder[];
  total: number;
};

const Context = createContext<CashierCartContext | null>(null);

export function CashierCartProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [items, setItems] = useState<CashierItem[]>([]);
  const [heldOrders, setHeldOrders] = useState<HeldCashierOrder[]>([]);

  const add = (product: Product, variant?: Variant) =>
    setItems((old) => addCartLine(old, product, variant));
  const change = (key: string, value: number) =>
    setItems((old) => changeCartLine(old, key, value));
  const remove = (key: string) =>
    setItems((old) => old.filter((line) => cartLineKey(line) !== key));

  const clear = () => setItems([]);

  const hold = (label = "Walk In Customer") => {
    if (!items.length) return;
    setHeldOrders((old) => [
      ...old,
      {
        id: crypto.randomUUID(),
        label: label.trim() || "Walk In Customer",
        items,
        createdAt: Date.now(),
      },
    ]);
    setItems([]);
  };

  const resume = (id: string) => {
    const draft = heldOrders.find((order) => order.id === id);
    if (!draft) return;
    setItems(draft.items);
    setHeldOrders((old) => old.filter((order) => order.id !== id));
  };

  const total = useMemo(
    () => items.reduce((a, b) => a + b.price * b.quantity, 0),
    [items],
  );

  return (
    <Context.Provider
      value={{
        items,
        add,
        change,
        remove,
        clear,
        hold,
        resume,
        heldOrders,
        total,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useCashierCart() {
  const context = useContext(Context);
  if (!context)
    throw new Error("useCashierCart must be used within CashierCartProvider");
  return context;
}
