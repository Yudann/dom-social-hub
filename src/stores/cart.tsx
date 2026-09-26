
"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type CartItem = {
  product_id: string;
  name: string;
  price: number;
  image_url?: string | null;
  quantity: number;
  stock: number;
};

const CartContext = createContext<any>(null);
const STORAGE_KEY = "dapur-ina-aina-cart";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setItems(JSON.parse(saved));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  }, [items, ready]);

  const add = (product: any) => {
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
        total,
        totalItems,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
