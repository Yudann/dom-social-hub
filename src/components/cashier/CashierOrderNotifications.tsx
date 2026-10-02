"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BellRing, Volume2, VolumeX, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type CashierOrderNotification = {
  id: string;
  order_number: string;
  customer_name: string | null;
  total_amount: number;
  payment_method: string | null;
  created_at: string;
  source: string | null;
};

type ConnectionState = "connecting" | "connected" | "reconnecting";

const SOUND_STORAGE_KEY = "dapur-ina-aina:cashier-sound-enabled";
const MAX_VISIBLE_NOTIFICATIONS = 5;

function formatCurrency(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

export default function CashierOrderNotifications() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<CashierOrderNotification[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [connectionState, setConnectionState] = useState<ConnectionState>("connecting");
  const seenIds = useRef(new Set<string>());
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (saved !== null) setSoundEnabled(saved === "true");

    const audio = new Audio("/sounds/order-order-notification.mp3");
    audio.preload = "auto";
    audioRef.current = audio;

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  const playNotificationSound = useCallback(() => {
    if (!soundEnabled || !audioRef.current) return;
    audioRef.current.currentTime = 0;
    void audioRef.current.play().catch(() => {
      // Browsers can block autoplay until the cashier interacts with the page.
    });
  }, [soundEnabled]);

  useEffect(() => {
    const channel = supabase
      .channel("cashier-customer-orders")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
          filter: "source=eq.customer",
        },
        (payload) => {
          const order = payload.new as CashierOrderNotification;
          if (!order.id || seenIds.current.has(order.id)) return;

          seenIds.current.add(order.id);
          setNotifications((current) => [order, ...current]);
          playNotificationSound();
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setConnectionState("connected");
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setConnectionState("reconnecting");
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [playNotificationSound]);

  function toggleSound() {
    setSoundEnabled((current) => {
      const next = !current;
      window.localStorage.setItem(SOUND_STORAGE_KEY, String(next));
      return next;
    });
  }

  function dismiss(id: string) {
    setNotifications((current) => current.filter((notification) => notification.id !== id));
  }

  function openOrder(id: string) {
    dismiss(id);
    router.push(`/cashier/orders?order=${encodeURIComponent(id)}`);
  }

  const visibleNotifications = notifications.slice(0, MAX_VISIBLE_NOTIFICATIONS);
  const hiddenCount = Math.max(0, notifications.length - visibleNotifications.length);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[70] flex w-[min(92vw,380px)] flex-col items-stretch gap-3">
      {visibleNotifications.map((notification) => (
        <article
          key={notification.id}
          className="pointer-events-auto overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-xl ring-1 ring-black/5"
          role="status"
        >
          <div className="flex items-start gap-3 border-b border-amber-100 bg-amber-50 px-4 py-3">
            <div className="mt-0.5 rounded-full bg-amber-100 p-2 text-amber-700">
              <BellRing className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-amber-950">Pesanan customer baru</p>
              <p className="truncate text-xs text-amber-800">{notification.order_number}</p>
            </div>
            <button
              type="button"
              onClick={() => dismiss(notification.id)}
              aria-label={`Tutup notifikasi ${notification.order_number}`}
              className="rounded-lg p-1 text-amber-800 transition hover:bg-amber-200"
            >
              <X className="size-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => openOrder(notification.id)}
            className="w-full px-4 py-3 text-left transition hover:bg-neutral-50"
          >
            <p className="font-medium text-neutral-900">{notification.customer_name || "Walk In Customer"}</p>
            <div className="mt-1 flex items-center justify-between gap-3 text-sm text-muted-foreground">
              <span>{notification.payment_method || "cash"}</span>
              <span className="font-semibold text-neutral-900">{formatCurrency(notification.total_amount || 0)}</span>
            </div>
            <p className="mt-2 text-xs text-blue-600">Klik untuk membuka daftar pesanan →</p>
          </button>
        </article>
      ))}

      {hiddenCount > 0 && (
        <div className="pointer-events-auto rounded-xl bg-neutral-900 px-4 py-2 text-center text-xs font-medium text-white shadow-lg">
          +{hiddenCount} pesanan baru lainnya
        </div>
      )}

      <div className="pointer-events-auto ml-auto flex items-center gap-2 rounded-full border bg-white/95 px-3 py-1.5 text-xs shadow-md backdrop-blur">
        <span className={connectionState === "connected" ? "text-emerald-600" : "text-amber-600"}>
          <span className="mr-1">●</span>
          {connectionState === "connected" ? "Realtime aktif" : "Menghubungkan..."}
        </span>
        <button
          type="button"
          onClick={toggleSound}
          aria-label={soundEnabled ? "Matikan suara notifikasi" : "Aktifkan suara notifikasi"}
          title={soundEnabled ? "Matikan suara" : "Aktifkan suara"}
          className="rounded-full p-1.5 text-neutral-600 transition hover:bg-neutral-100"
        >
          {soundEnabled ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
        </button>
      </div>
    </div>
  );
}
