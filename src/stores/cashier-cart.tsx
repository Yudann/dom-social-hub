"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { Product } from "@/types/product";

type CashierItem = {
  product_id: string;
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
  add: (product: Product) => void;
  change: (id: string, value: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  hold: (label?: string) => void;
  resume: (id: string) => void;
  heldOrders: HeldCashierOrder[];
  total: number;
};

const Context = createContext<CashierCartContext | null>(null);

export function CashierCartProvider({children}:{children:React.ReactNode}) {
  const [items,setItems]=useState<CashierItem[]>([]);
  const [heldOrders,setHeldOrders]=useState<HeldCashierOrder[]>([]);

  const add=(product: Product)=>{
    setItems(old=>{
      const found=old.find(x=>x.product_id===product.id);

      if(found){
        return old.map(x=>x.product_id===product.id
          ? {...x, quantity:Math.min(x.quantity+1, x.stock)}
          : x);
      }

      return [...old,{
        product_id:product.id,
        name:product.name,
        price:product.price,
        image_url:product.image_url,
        stock:product.stock,
        quantity:1
      }];
    });
  };

  const change=(id:string,value:number)=>{
    setItems(old=>old.map(x=>
      x.product_id===id
      ? {...x,quantity:Math.min(Math.max(1,x.quantity+value),x.stock)}
      : x
    ));
  };

  const remove=(id:string)=>{
    setItems(old=>old.filter(x=>x.product_id!==id));
  };

  const clear=()=>setItems([]);

  const hold=(label = "Walk In Customer")=>{
    if (!items.length) return;
    setHeldOrders(old => [...old, {
      id: crypto.randomUUID(),
      label: label.trim() || "Walk In Customer",
      items,
      createdAt: Date.now(),
    }]);
    setItems([]);
  };

  const resume=(id:string)=>{
    const draft = heldOrders.find(order => order.id === id);
    if (!draft) return;
    setItems(draft.items);
    setHeldOrders(old => old.filter(order => order.id !== id));
  };

  const total=useMemo(
    ()=>items.reduce((a,b)=>a+(b.price*b.quantity),0),
    [items]
  );

  return (
    <Context.Provider value={{items,add,change,remove,clear,hold,resume,heldOrders,total}}>
      {children}
    </Context.Provider>
  );
}

export function useCashierCart() {
  const context = useContext(Context);
  if (!context) throw new Error("useCashierCart must be used within CashierCartProvider");
  return context;
}
