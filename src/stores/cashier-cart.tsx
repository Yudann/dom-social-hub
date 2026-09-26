"use client";

import { createContext, useContext, useMemo, useState } from "react";

type CashierItem = {
  product_id: string;
  name: string;
  price: number;
  image_url?: string | null;
  quantity: number;
  stock: number;
};

const Context = createContext<any>(null);

export function CashierCartProvider({children}:{children:React.ReactNode}) {
  const [items,setItems]=useState<CashierItem[]>([]);

  const add=(product:any)=>{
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

  const total=useMemo(
    ()=>items.reduce((a,b)=>a+(b.price*b.quantity),0),
    [items]
  );

  return (
    <Context.Provider value={{items,add,change,remove,clear,total}}>
      {children}
    </Context.Provider>
  );
}

export const useCashierCart=()=>useContext(Context);
