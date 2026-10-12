
"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Product } from "@/types/product";

export type CartItem = {
  product_id: string;
  name: string;
  price: number;
  image_url?: string | null;
  quantity: number;
  stock: number;
};

type CartContextValue = {
  items: CartItem[];
  add: (product: Product) => void;
  change: (id: string, value: number) => void;
  remove: (id: string) => void;
  clearCart: () => void;
  tableNumber: string | null;
  setTableNumber: (tableNumber: string | null) => void;
  total: number;
  totalItems: number;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "dapur-ina-aina-cart";
const TABLE_STORAGE_KEY = "hardy-table-number";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [tableNumberState, setTableNumberState] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const savedTable = localStorage.getItem(TABLE_STORAGE_KEY);
    queueMicrotask(() => {
      if (saved) {
        try {
          setItems(JSON.parse(saved) as CartItem[]);
        } catch {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
      setTableNumberState(savedTable);
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (ready) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  }, [items, ready]);

  const add = (product: Product) => {
    setItems((old) => {
      const found = old.find((x) => x.product_id === product.id);

      if (found) {
        return old.map((x) =>
          x.product_id === product.id
            ? { 
                ...x, 
                quantity: Math.min(x.quantity + 1, product.stock)
              }
            : x
        );
      }

      return [
        ...old,
        {
          product_id: product.id,
          name: product.name,
          price: product.price,
          image_url: product.image_url,
          stock: product.stock,
          quantity: 1,
        },
      ];
    });
  };

  const change = (id: string, value: number) => {
    setItems((old) =>
      old.map((x) =>
        x.product_id === id
          ? {
              ...x,
              quantity: Math.min(
                Math.max(1, x.quantity + value),
                x.stock
              ),
            }
          : x
      )
    );
  };

  const remove = (id: string) => {
    setItems((old) => old.filter((x) => x.product_id !== id));
  };

  const clearCart = () => {
    setItems([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  const setTableNumber = useCallback((tableNumber: string | null) => {
    setTableNumberState(tableNumber);
    if (tableNumber) localStorage.setItem(TABLE_STORAGE_KEY, tableNumber);
    else localStorage.removeItem(TABLE_STORAGE_KEY);
  }, []);

  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        add,
        change,
        remove,
        clearCart,
        tableNumber: tableNumberState,
        setTableNumber,
        total,
        totalItems,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}
