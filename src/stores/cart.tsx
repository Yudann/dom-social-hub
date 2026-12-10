"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  addCartLine,
  changeCartLine,
  cartLineKey,
  type Variant,
} from "@/lib/cart-items";
import { Product } from "@/types/product";

export type CartItem = {
  product_id: string;
  variant_id?: string | null;
  variant_name?: string | null;
  name: string;
  price: number;
  image_url?: string | null;
  quantity: number;
  stock: number;
};

type CartContextValue = {
  items: CartItem[];
  add: (product: Product, variant?: Variant) => void;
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

  const add = (product: Product, variant?: Variant) =>
    setItems((old) => addCartLine(old, product, variant));
  const change = (key: string, value: number) =>
    setItems((old) => changeCartLine(old, key, value));
  const remove = (key: string) =>
    setItems((old) => old.filter((line) => cartLineKey(line) !== key));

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
    [items],
  );

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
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
