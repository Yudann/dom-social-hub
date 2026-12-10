"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { confirmPayment } from "@/services/order.service";
import { useRouter } from "next/navigation";
import { Banknote, QrCode, CreditCard, Globe2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { Order, PaymentMethod } from "@/types/order";
import Notification from "@/components/ui/Notification";
import { PaymentMethodSetting } from "@/services/payment-settings.service";
import MidtransCheckoutButton from "@/components/payment/MidtransCheckoutButton";

const paymentIcons = {
  cash: Banknote,
  transfer: CreditCard,
  qris: QrCode,
  midtrans: Globe2,
};

export default function PaymentClient({
  order,
  paymentMethods,
}: {
  order: Order | null;
  paymentMethods: PaymentMethodSetting[];
}) {
  const [method, setMethod] = useState<PaymentMethod>(
    paymentMethods[0]?.code ?? "cash",
  );
  const [cashReceived, setCashReceived] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  if (!order) return <main className="p-6">Order tidak ditemukan</main>;
  const orderId = order.id;
  const selectedMethod = paymentMethods.some((option) => option.code === method)
    ? method
    : paymentMethods[0]?.code;

  async function pay() {
    setLoading(true);
    setError("");
    try {
      if (!selectedMethod)
        throw new Error("Tidak ada metode pembayaran aktif.");
      await confirmPayment(
        orderId,
        selectedMethod,
        selectedMethod === "cash" ? Number(cashReceived) : undefined,
      );
      router.push(`/cashier/payment/success/${orderId}`);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Pembayaran gagal dikonfirmasi. Coba lagi.",
      );
      setConfirmOpen(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-neutral-50 p-5">
      <div className="mx-auto max-w-xl rounded-3xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Pembayaran Kasir</h1>
        <p className="mt-2">Order {order.order_number}</p>
        {error && (
          <div className="mt-4">
            <Notification type="error" message={error} />
          </div>
        )}

        <div className="mt-4 rounded-2xl bg-neutral-100 p-4">
          <p className="font-semibold">Total</p>
          <p className="text-2xl font-bold">
            Rp{order.total_amount.toLocaleString("id-ID")}
          </p>
        </div>

        {paymentMethods.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {paymentMethods.map(({ code, label }) => {
              const Icon = paymentIcons[code];
              return (
                <button
                  key={code}
                  onClick={() => setMethod(code)}
                  aria-pressed={selectedMethod === code}
                  className={`min-h-24 rounded-2xl border p-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red ${selectedMethod === code ? "border-brand-red bg-brand-blush text-brand-red" : "border-neutral-200"}`}
                >
                  <Icon className="mx-auto mb-2 size-5" />
                  {code === "midtrans" ? "Online" : label}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            Tidak ada metode aktif. Atur metode pembayaran terlebih dahulu.
          </p>
        )}

        {selectedMethod && (
          <div className="mt-6 rounded-2xl bg-neutral-100 p-4">
            {
              paymentMethods.find((option) => option.code === selectedMethod)
                ?.instructions
            }
            {selectedMethod === "transfer" &&
              paymentMethods.find((option) => option.code === selectedMethod)
                ?.account_number && (
                <p className="mt-2 font-semibold">
                  {
                    paymentMethods.find(
                      (option) => option.code === selectedMethod,
                    )?.bank_name
                  }
                  :{" "}
                  {
                    paymentMethods.find(
                      (option) => option.code === selectedMethod,
                    )?.account_number
                  }{" "}
                  a.n.{" "}
                  {
                    paymentMethods.find(
                      (option) => option.code === selectedMethod,
                    )?.account_name
                  }
                </p>
              )}
          </div>
        )}

        {selectedMethod === "cash" && (
          <label className="mt-5 block text-sm font-semibold">
            Uang diterima
            <input
              type="number"
              min={order.total_amount}
              step={1}
              value={cashReceived}
              onChange={(e) => setCashReceived(e.target.value)}
              className="mt-2 h-12 w-full rounded-xl border px-3"
            />
            <span className="mt-2 block">
              Kembalian: Rp
              {Math.max(
                0,
                Number(cashReceived) - order.total_amount,
              ).toLocaleString("id-ID")}
            </span>
          </label>
        )}
        {selectedMethod === "midtrans" ? (
          <MidtransCheckoutButton
            orderId={orderId}
            label="Lanjut ke pembayaran Midtrans"
            className="mt-6 h-12 w-full rounded-2xl"
          />
        ) : (
          <Button
            disabled={
              loading ||
              !selectedMethod ||
              (selectedMethod === "cash" &&
                Number(cashReceived) < order.total_amount)
            }
            onClick={() => setConfirmOpen(true)}
            className="mt-6 h-12 w-full rounded-2xl"
          >
            {loading ? "Memproses..." : "Konfirmasi Pembayaran"}
          </Button>
        )}
      </div>
      <Modal
        open={confirmOpen}
        title="Konfirmasi Pembayaran"
        onClose={() => setConfirmOpen(false)}
      >
        <div className="space-y-4">
          <p>
            Metode Pembayaran:{" "}
            <strong>
              {
                paymentMethods.find((option) => option.code === selectedMethod)
                  ?.label
              }
            </strong>
          </p>
          <p>
            Total:{" "}
            <strong>Rp{order.total_amount.toLocaleString("id-ID")}</strong>
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Batalkan
            </Button>
            <Button
              onClick={pay}
              disabled={
                loading ||
                !selectedMethod ||
                (selectedMethod === "cash" &&
                  Number(cashReceived) < order.total_amount)
              }
            >
              {loading ? "Memproses..." : "Konfirmasi"}
            </Button>
          </div>
        </div>
      </Modal>
    </main>
  );
}
