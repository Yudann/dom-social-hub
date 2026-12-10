"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/stores/cart";
import { createOrder } from "@/services/order.service";
import { rememberCustomerOrder } from "@/lib/customer-order-history";
import { Banknote, MapPin, WalletCards } from "lucide-react";
import { PaymentMethod } from "@/types/order";
import {
  getCustomerProfile,
  saveCustomerProfile,
} from "@/lib/customer-profile";
import { PaymentMethodSetting } from "@/services/payment-settings.service";
import BrandLogo from "@/components/brand/BrandLogo";

const paymentIcons = { cash: Banknote, midtrans: WalletCards };

export default function CheckoutPage({
  paymentMethods,
}: {
  paymentMethods: PaymentMethodSetting[];
}) {
  const requestKey = useRef<string | null>(null);
  const router = useRouter();
  const { items, total, clearCart, tableNumber } = useCart();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [profileReady, setProfileReady] = useState(false);
  const [pay, setPay] = useState<PaymentMethod>(
    paymentMethods[0]?.code ?? "cash",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const profile = getCustomerProfile();
      setName(profile.name === "Tamu Dom Social Hub" ? "" : profile.name);
      setPhone(profile.phone);
      setProfileReady(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const customerName = name.trim();
    const customerPhone = phone.trim();

    if (!customerName || !items.length) return;
    if (customerPhone && !/^\+?[\d\s().-]{8,18}$/.test(customerPhone)) {
      setError("Masukkan nomor telepon yang valid, misalnya 081234567890.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      requestKey.current ??= crypto.randomUUID();
      const order = await createOrder({
        request_key: requestKey.current,
        customer_name: customerName,
        payment_method: pay,
        table_number: tableNumber,
        source: "customer",
        items,
      });

      saveCustomerProfile({ name: customerName, phone: customerPhone });
      rememberCustomerOrder(order.id);
      clearCart();
      router.push(`/payment/${order.id}`);
    } catch (submitError) {
      if (submitError instanceof Error && submitError.name === "OrderRejected")
        requestKey.current = null;
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Pesanan belum berhasil dibuat. Silakan coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-brand-paper p-4 animate-in fade-in duration-300">
      <form
        onSubmit={submit}
        className="mx-auto max-w-xl space-y-5 rounded-3xl bg-white p-5 shadow-sm sm:p-6"
      >
        <div>
          <BrandLogo className="mb-3 w-24" priority />
          <h1 className="mt-2 text-2xl font-bold text-brand-dark">Checkout</h1>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-brand-blush p-4 text-brand-red">
          <MapPin className="size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] opacity-70">
              Lokasi pesanan
            </p>
            <p className="font-bold">
              {tableNumber
                ? `Meja ${tableNumber}`
                : "Take away / tanpa nomor meja"}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="checkout-name"
              className="mb-2 block text-sm font-semibold text-brand-dark"
            >
              Nama
            </label>
            <input
              id="checkout-name"
              name="name"
              type="text"
              autoComplete="name"
              maxLength={80}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={!profileReady || loading}
              placeholder="Nama kamu"
              className="min-h-12 w-full rounded-2xl border border-neutral-200 px-4 text-base text-brand-dark outline-none transition focus:border-brand-red focus:ring-2 focus:ring-brand-red/15 disabled:bg-neutral-50"
            />
          </div>
          <div>
            <label
              htmlFor="checkout-phone"
              className="mb-2 block text-sm font-semibold text-brand-dark"
            >
              Nomor telepon{" "}
              <span className="font-normal text-neutral-500">(opsional)</span>
            </label>
            <input
              id="checkout-phone"
              name="tel"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={18}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              disabled={!profileReady || loading}
              placeholder="0812 3456 7890"
              aria-describedby="checkout-phone-note"
              className="min-h-12 w-full rounded-2xl border border-neutral-200 px-4 text-base text-brand-dark outline-none transition focus:border-brand-red focus:ring-2 focus:ring-brand-red/15 disabled:bg-neutral-50"
            />
            <p
              id="checkout-phone-note"
              className="mt-2 text-xs leading-5 text-neutral-500"
            >
              Nomor ini akan disimpan di profil pada perangkat ini.
            </p>
          </div>
        </div>
        <div className="space-y-2">
          {paymentMethods.map(({ code }) => {
            const Icon = paymentIcons[code as "cash" | "midtrans"];
            return (
              <button
                key={code}
                type="button"
                onClick={() => setPay(code)}
                aria-pressed={pay === code}
                className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${pay === code ? "border-brand-red bg-brand-blush text-brand-red" : "border-neutral-200"}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>
                  <strong>
                    {code === "midtrans" ? "Bayar sekarang" : "Bayar di kasir"}
                  </strong>
                  <span className="mt-1 block text-xs text-neutral-600">
                    {code === "midtrans"
                      ? "Pilih metode pembayaran di halaman berikutnya"
                      : "Tunjukkan nomor pesanan saat membayar"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-neutral-100 p-4 font-semibold">
          Total Rp{total.toLocaleString("id-ID")}
        </div>

        {error && (
          <p className="text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        {paymentMethods.length === 0 && (
          <p className="text-sm text-amber-800" role="status">
            Belum ada metode pembayaran yang aktif. Hubungi kasir.
          </p>
        )}
        <button
          type="submit"
          disabled={
            loading ||
            !profileReady ||
            !items.length ||
            paymentMethods.length === 0
          }
          className="min-h-12 w-full rounded-full bg-brand-red p-3 font-bold text-white transition hover:bg-brand-ink active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 disabled:opacity-50"
        >
          {loading
            ? "Memproses..."
            : pay === "midtrans"
              ? "Lanjut ke pembayaran"
              : "Buat pesanan"}
        </button>
      </form>
    </main>
  );
}
