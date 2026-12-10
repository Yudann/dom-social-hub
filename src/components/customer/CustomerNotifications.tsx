"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Check,
  ChefHat,
  ChevronRight,
  Clock3,
  Utensils,
  X,
} from "lucide-react";
import { subscribeCustomerOrders } from "@/lib/customer-order-events";
import { getCustomerOrders } from "@/services/order.service";
import { readCustomerOrderIds } from "@/lib/customer-order-history";
import { Order, OrderStatus } from "@/types/order";

const NOTIFICATIONS_KEY = "dom-customer-order-notifications-v1";
const STATUSES_KEY = "dom-customer-order-statuses-v1";
const MAX_NOTIFICATIONS = 40;

type CustomerNotification = {
  id: string;
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  createdAt: string;
  readAt: string | null;
};

const statusCopy: Record<
  OrderStatus,
  { title: string; description: string; Icon: typeof Clock3 }
> = {
  pending: {
    title: "Pesanan diterima",
    description: "Pesananmu sudah masuk dan menunggu diproses.",
    Icon: Clock3,
  },
  processing: {
    title: "Pesanan sedang disiapkan",
    description: "Tim Dom sedang menyiapkan pesananmu.",
    Icon: ChefHat,
  },
  ready: {
    title: "Pesanan siap disajikan",
    description: "Pesananmu sudah siap. Silakan cek ke counter.",
    Icon: Utensils,
  },
  completed: {
    title: "Pesanan selesai",
    description: "Terima kasih sudah mampir ke Dom Social Hub!",
    Icon: Check,
  },
  cancelled: {
    title: "Pesanan dibatalkan",
    description: "Hubungi kasir jika kamu membutuhkan bantuan.",
    Icon: X,
  },
};

function readNotifications(ownedIds: Set<string>): CustomerNotification[] {
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(NOTIFICATIONS_KEY) ?? "[]",
    );
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CustomerNotification =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof item.id === "string" &&
          typeof item.orderId === "string" &&
          ownedIds.has(item.orderId) &&
          typeof item.orderNumber === "string" &&
          item.status in statusCopy &&
          typeof item.createdAt === "string" &&
          (item.readAt === null || typeof item.readAt === "string"),
      )
      .slice(0, MAX_NOTIFICATIONS);
  } catch {
    return [];
  }
}

function readStatusSnapshot(): Record<string, OrderStatus> {
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(STATUSES_KEY) ?? "{}",
    );
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, OrderStatus] =>
          typeof entry[0] === "string" && entry[1] in statusCopy,
      ),
    );
  } catch {
    return {};
  }
}

function persistNotifications(items: CustomerNotification[]) {
  try {
    window.localStorage.setItem(
      NOTIFICATIONS_KEY,
      JSON.stringify(items.slice(0, MAX_NOTIFICATIONS)),
    );
  } catch {
    // Notifications are helpful but must never block ordering or navigation.
  }
}

function persistStatusSnapshot(snapshot: Record<string, OrderStatus>) {
  try {
    window.localStorage.setItem(STATUSES_KEY, JSON.stringify(snapshot));
  } catch {
    // A fresh database read on the next visit remains the fallback.
  }
}

function isActive(order: Order) {
  return (
    order.status === "pending" ||
    order.status === "processing" ||
    order.status === "ready"
  );
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function CustomerNotifications() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<CustomerNotification[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const ordersRef = useRef<Order[]>([]);
  const statusesRef = useRef<Record<string, OrderStatus>>({});
  const initializedRef = useRef(false);
  const openRef = useRef(open);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const updateFromOrders = useCallback(
    (nextOrders: Order[], detectChanges: boolean) => {
      const nextStatuses = { ...statusesRef.current };
      const changed: CustomerNotification[] = [];

      for (const order of nextOrders) {
        const previousStatus = nextStatuses[order.id];
        if (
          detectChanges &&
          previousStatus &&
          previousStatus !== order.status
        ) {
          changed.push({
            id: `${order.id}:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`,
            orderId: order.id,
            orderNumber: order.order_number,
            status: order.status,
            createdAt: new Date().toISOString(),
            readAt: openRef.current ? new Date().toISOString() : null,
          });
        }
        nextStatuses[order.id] = order.status;
      }

      statusesRef.current = nextStatuses;
      ordersRef.current = nextOrders;
      persistStatusSnapshot(nextStatuses);
      setOrders(nextOrders);

      if (changed.length) {
        setNotifications((current) => {
          const merged = [...changed, ...current].slice(0, MAX_NOTIFICATIONS);
          persistNotifications(merged);
          return merged;
        });
      }
    },
    [],
  );

  const refreshOrders = useCallback(
    async (detectChanges: boolean) => {
      const ids = readCustomerOrderIds();
      const ownedIds = new Set(ids);
      let storedNotifications = readNotifications(ownedIds);
      if (openRef.current && storedNotifications.some((item) => !item.readAt)) {
        const readAt = new Date().toISOString();
        storedNotifications = storedNotifications.map((item) =>
          item.readAt ? item : { ...item, readAt },
        );
        persistNotifications(storedNotifications);
      }
      setNotifications(storedNotifications);
      if (!initializedRef.current) statusesRef.current = readStatusSnapshot();

      if (!ids.length) {
        ordersRef.current = [];
        setOrders([]);
        setLoading(false);
        setError("");
        initializedRef.current = true;
        return;
      }

      try {
        const nextOrders = await getCustomerOrders(ids);
        updateFromOrders(
          nextOrders,
          detectChanges || Object.keys(statusesRef.current).length > 0,
        );
        setError("");
      } catch {
        setError(
          "Notifikasi belum bisa dimuat. Periksa koneksi lalu coba lagi.",
        );
      } finally {
        initializedRef.current = true;
        setLoading(false);
      }
    },
    [updateFromOrders],
  );

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void refreshOrders(false), 0);
    const refreshOnReturn = () => {
      if (document.visibilityState === "visible") void refreshOrders(true);
    };
    const refreshOnOnline = () => void refreshOrders(true);
    document.addEventListener("visibilitychange", refreshOnReturn);
    window.addEventListener("online", refreshOnOnline);
    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", refreshOnReturn);
      window.removeEventListener("online", refreshOnOnline);
    };
  }, [refreshOrders]);

  const activeOrders = useMemo(() => orders.filter(isActive), [orders]);
  const activeOrderKey = activeOrders.map((order) => order.id).join(",");
  const unreadCount = notifications.filter(
    (notification) => !notification.readAt,
  ).length;

  useEffect(() => {
    if (!activeOrderKey) return;

    const unsubscribe = subscribeCustomerOrders(
      activeOrderKey.split(","),
      () => void refreshOrders(true),
    );
    const timer = window.setInterval(() => {
      if (!document.hidden) void refreshOrders(true);
    }, 3000);
    return () => {
      unsubscribe();
      window.clearInterval(timer);
    };
  }, [activeOrderKey, refreshOrders]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      )
        setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const markAllRead = useCallback(() => {
    if (!unreadCount) return;
    const readAt = new Date().toISOString();
    setNotifications((current) => {
      const updated = current.map((item) =>
        item.readAt ? item : { ...item, readAt },
      );
      persistNotifications(updated);
      return updated;
    });
  }, [unreadCount]);

  const handleToggle = () => {
    if (!open) markAllRead();
    setOpen(!open);
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-label={
          unreadCount ? `Notifikasi, ${unreadCount} belum dibaca` : "Notifikasi"
        }
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="customer-notification-panel"
        onClick={handleToggle}
        className="relative flex size-10 items-center justify-center rounded-full text-brand-dark transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            className="absolute right-0.5 top-0.5 flex min-w-4 items-center justify-center rounded-full bg-brand-red px-1 text-[10px] font-bold leading-4 text-white ring-2 ring-brand-paper"
            aria-hidden="true"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          id="customer-notification-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="customer-notification-title"
          className="customer-notification-enter absolute right-0 top-12 z-50 flex max-h-[min(72vh,34rem)] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_18px_50px_rgba(17,17,19,0.18)] ring-1 ring-black/5"
        >
          <header className="flex items-start justify-between border-b border-black/5 px-4 py-4">
            <div>
              <h2
                id="customer-notification-title"
                className="text-base font-bold text-brand-ink"
              >
                Notifikasi
              </h2>
              <p className="mt-1 text-xs text-neutral-500">
                Update pesanan di perangkat ini
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup notifikasi"
              className="flex size-8 items-center justify-center rounded-full text-neutral-500 hover:bg-brand-paper hover:text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </header>

          <div className="overflow-y-auto overscroll-contain">
            {activeOrders.length > 0 && (
              <section
                className="px-4 pb-3 pt-4"
                aria-labelledby="active-order-notifications"
              >
                <div className="mb-2 flex items-center justify-between">
                  <h3
                    id="active-order-notifications"
                    className="text-xs font-bold uppercase tracking-[0.08em] text-neutral-500"
                  >
                    Pesanan aktif
                  </h3>
                  <span className="rounded-full bg-brand-blush px-2 py-0.5 text-[10px] font-semibold text-brand-red">
                    {activeOrders.length}
                  </span>
                </div>
                <ul className="divide-y divide-black/5">
                  {activeOrders.slice(0, 5).map((order) => {
                    const detail = statusCopy[order.status];
                    const Icon = detail.Icon;
                    return (
                      <li key={order.id}>
                        <Link
                          href={`/orders/${order.id}`}
                          onClick={() => setOpen(false)}
                          className="group flex gap-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
                        >
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-blush text-brand-red">
                            <Icon className="size-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="truncate text-sm font-semibold text-brand-ink">
                                {detail.title}
                              </span>
                              <ChevronRight
                                className="size-4 shrink-0 text-neutral-400 transition group-hover:translate-x-0.5 group-hover:text-brand-red"
                                aria-hidden="true"
                              />
                            </span>
                            <span className="mt-0.5 block text-xs text-neutral-500">
                              #{order.order_number} · {detail.description}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                {activeOrders.length > 5 && (
                  <Link
                    href="/orders"
                    onClick={() => setOpen(false)}
                    className="mt-1 inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-brand-red"
                  >
                    Lihat semua pesanan{" "}
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                  </Link>
                )}
              </section>
            )}

            <section
              className="border-t border-black/5 px-4 pb-4 pt-4"
              aria-labelledby="recent-notifications"
            >
              <h3
                id="recent-notifications"
                className="mb-2 text-xs font-bold uppercase tracking-[0.08em] text-neutral-500"
              >
                Update terbaru
              </h3>
              {loading ? (
                <div className="space-y-3 py-2" aria-label="Memuat notifikasi">
                  <div className="h-12 animate-pulse rounded-xl bg-brand-paper motion-reduce:animate-none" />
                  <div className="h-12 animate-pulse rounded-xl bg-brand-paper motion-reduce:animate-none" />
                </div>
              ) : error ? (
                <div className="rounded-xl bg-brand-paper p-3" role="alert">
                  <p className="text-xs leading-5 text-neutral-600">{error}</p>
                  <button
                    type="button"
                    onClick={() => void refreshOrders(true)}
                    className="mt-2 text-xs font-bold text-brand-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
                  >
                    Coba lagi
                  </button>
                </div>
              ) : notifications.length ? (
                <ul className="space-y-1">
                  {notifications.slice(0, 8).map((notification) => {
                    const detail = statusCopy[notification.status];
                    const Icon = detail.Icon;
                    return (
                      <li key={notification.id}>
                        <Link
                          href={`/orders/${notification.orderId}`}
                          onClick={() => setOpen(false)}
                          className={`flex gap-3 rounded-xl p-3 transition hover:bg-brand-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red ${notification.readAt ? "" : "bg-brand-blush/60"}`}
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-brand-red">
                            <Icon className="size-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-brand-ink">
                              {detail.title}
                            </span>
                            <span className="mt-0.5 block text-xs text-neutral-500">
                              #{notification.orderNumber} ·{" "}
                              {formatTime(notification.createdAt)}
                            </span>
                          </span>
                          {!notification.readAt && (
                            <span
                              className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-red"
                              aria-label="Belum dibaca"
                            />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : activeOrders.length ? (
                <p className="rounded-xl bg-brand-paper px-3 py-3 text-xs leading-5 text-neutral-600">
                  Kami akan menampilkan pembaruan status baru di sini.
                </p>
              ) : (
                <div className="rounded-xl bg-brand-paper px-4 py-5 text-center">
                  <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-white text-neutral-500">
                    <Bell className="size-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-brand-ink">
                    Belum ada notifikasi
                  </p>
                  <p className="mt-1 text-xs leading-5 text-neutral-500">
                    Pembaruan pesananmu akan muncul di sini.
                  </p>
                </div>
              )}
            </section>
          </div>

          <footer className="border-t border-black/5 px-4 py-3">
            <Link
              href="/orders"
              onClick={() => setOpen(false)}
              className="flex min-h-9 items-center justify-center gap-1 text-sm font-bold text-brand-red hover:text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
            >
              Lihat semua pesanan{" "}
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          </footer>
        </section>
      )}
    </div>
  );
}
