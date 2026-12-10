"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

// Reconnect, focus and a periodic server read recover missed events and recheck access.
export function useStaffOrderRefresh(channelName: string) {
  const router = useRouter();
  const [connection, setConnection] = useState<"connecting" | "live" | "recovering">("connecting");
  useEffect(() => {
    let live = false;
    let lastRead = 0;
    let pending: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      if (pending) return;
      pending = setTimeout(() => { pending = undefined; lastRead = Date.now(); router.refresh(); }, 250);
    };
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    const channel = supabase.channel(channelName)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, refresh)
      .subscribe(status => {
        live = status === "SUBSCRIBED";
        setConnection(live ? "live" : "recovering");
        if (live) refresh();
      });
    const timer = setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - lastRead >= (live ? 30000 : 5000)) refresh();
    }, 5000);
    window.addEventListener("online", refresh);
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      if (pending) clearTimeout(pending);
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [channelName, router]);
  return connection;
}
