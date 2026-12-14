"use client";

import { useState } from "react";
import {
  Banknote,
  CreditCard,
  LoaderCircle,
  QrCode,
  Save,
  WalletCards,
} from "lucide-react";
import type { PaymentMethodSetting } from "@/services/payment-settings.service";

const icons = {
  cash: Banknote,
  transfer: CreditCard,
  qris: QrCode,
  midtrans: WalletCards,
};

export default function PaymentSettingsClient({
  initialSettings,
  gatewayReady = false,
}: {
  initialSettings: PaymentMethodSetting[];
  gatewayReady?: boolean;
}) {
  const [settings, setSettings] = useState(initialSettings);
  const [saved, setSaved] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const dirty = settings.some(
    (s, i) =>
      s.enabled !== saved[i].enabled ||
      s.customer_enabled !== saved[i].customer_enabled ||
      s.instructions !== saved[i].instructions ||
      s.bank_name !== saved[i].bank_name ||
      s.account_name !== saved[i].account_name ||
      s.account_number !== saved[i].account_number,
  );

  function change(
    code: PaymentMethodSetting["code"],
    field: "enabled" | "customer_enabled",
    value: boolean,
  ) {
    setSettings((rows) =>
      rows.map((s) =>
        s.code === code
          ? {
              ...s,
              [field]: value,
              ...(field === "enabled" && !value
                ? { customer_enabled: false }
                : {}),
              ...(field === "customer_enabled" && value
                ? { enabled: true }
                : {}),
            }
          : s,
      ),
    );
    setMessage("");
  }

  async function save() {
    if (saving) return;
    if (
      !settings.some((setting) => setting.customer_enabled) ||
      !settings.some((setting) => setting.enabled)
    ) {
      setMessage(
        "Aktifkan minimal satu pilihan pelanggan dan satu metode di kasir.",
      );
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/payment-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          settings.map(
            ({
              code,
              enabled,
              customer_enabled,
              instructions,
              bank_name,
              account_name,
              account_number,
            }) => ({
              code,
              enabled,
              customer_enabled,
              instructions,
              bank_name,
              account_name,
              account_number,
            }),
          ),
        ),
      });
      const result = (await response.json()) as { message?: string };
      if (!response.ok)
        throw new Error(result.message || "Gagal menyimpan pengaturan.");
      setSaved(settings);
      setMessage("Semua pengaturan pembayaran tersimpan.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Gagal menyimpan pengaturan.",
      );
    } finally {
      setSaving(false);
    }
  }

  function row(
    code: PaymentMethodSetting["code"],
    field: "enabled" | "customer_enabled",
    title: string,
    description: string,
  ) {
    const setting = settings.find((s) => s.code === code);
    if (!setting) return null;
    const Icon = icons[code];
    const active = setting[field];
    return (
      <div
        key={`${code}-${field}`}
        className="flex items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex min-w-0 items-start gap-3">
          <span className="rounded-xl bg-brand-blush p-2.5 text-brand-red">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-semibold text-brand-dark">{title}</h3>
            <p className="mt-1 text-sm leading-5 text-neutral-600">
              {description}
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={active}
          disabled={saving}
          aria-label={`${title}: ${active ? "aktif" : "nonaktif"}`}
          onClick={() => change(code, field, !active)}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${active ? "bg-brand-red" : "bg-neutral-300"}`}
        >
          <span
            className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${active ? "translate-x-6" : ""}`}
          />
        </button>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-4xl space-y-7 pb-28">
      <header>
        <h1 className="text-2xl font-bold text-brand-dark sm:text-3xl">
          Pengaturan pembayaran
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">
          Tentukan pilihan pelanggan dan metode yang dapat dikonfirmasi kasir.
        </p>
      </header>
      {!gatewayReady && (
        <p
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm"
        >
          Midtrans sandbox belum siap. Pengelola perlu melengkapi konfigurasi
          gateway pada server sebelum mengaktifkan pembayaran online.
        </p>
      )}
      <section className="space-y-3" aria-labelledby="customer-methods">
        <div>
          <h2 id="customer-methods" className="text-lg font-bold">
            Pilihan pelanggan
          </h2>
          <p className="text-sm text-neutral-600">
            Tampil di checkout pada ponsel pelanggan.
          </p>
        </div>
        {row(
          "cash",
          "customer_enabled",
          "Bayar di kasir",
          "Buat pesanan dahulu, lalu bayar langsung di kasir.",
        )}
        {row(
          "midtrans",
          "customer_enabled",
          "Bayar sekarang",
          "Pilih QRIS atau Virtual Account BCA melalui Midtrans Snap.",
        )}
      </section>
      <section className="space-y-4" aria-labelledby="manual-details">
        <div>
          <h2 id="manual-details" className="text-lg font-bold">
            Informasi pembayaran manual
          </h2>
          <p className="text-sm text-neutral-600">
            Lengkapi rekening sebelum mengaktifkan transfer manual. Kredensial
            Midtrans tetap dikelola pada server.
          </p>
        </div>
        {settings
          .filter((setting) => setting.code !== "midtrans")
          .map((setting) => (
            <fieldset
              key={setting.code}
              disabled={saving}
              className="space-y-3 rounded-2xl border bg-white p-4"
            >
              <legend className="px-2 font-semibold">{setting.label}</legend>
              {setting.code === "transfer" &&
                (
                  [
                    ["bank_name", "Nama bank", 100],
                    ["account_name", "Nama pemilik rekening", 150],
                    ["account_number", "Nomor rekening", 80],
                  ] as const
                ).map(([field, label, max]) => (
                  <label key={field} className="block text-sm">
                    {label}
                    <input
                      value={setting[field]}
                      maxLength={max}
                      onChange={(event) => {
                        setSettings((rows) =>
                          rows.map((row) =>
                            row.code === setting.code
                              ? { ...row, [field]: event.target.value }
                              : row,
                          ),
                        );
                        setMessage("");
                      }}
                      className="mt-1 block min-h-11 w-full rounded-xl border px-3"
                    />
                  </label>
                ))}
              <label className="block text-sm">
                Instruksi {setting.label}
                <textarea
                  value={setting.instructions}
                  maxLength={1000}
                  rows={3}
                  onChange={(event) => {
                    setSettings((rows) =>
                      rows.map((row) =>
                        row.code === setting.code
                          ? { ...row, instructions: event.target.value }
                          : row,
                      ),
                    );
                    setMessage("");
                  }}
                  className="mt-1 block w-full rounded-xl border p-3"
                />
              </label>
            </fieldset>
          ))}
      </section>
      <section className="space-y-3" aria-labelledby="cashier-methods">
        <div>
          <h2 id="cashier-methods" className="text-lg font-bold">
            Metode di kasir
          </h2>
          <p className="text-sm text-neutral-600">
            Untuk transaksi di tempat. Pembayaran online juga dapat dibantu
            kasir.
          </p>
        </div>
        {row(
          "cash",
          "enabled",
          "Tunai",
          "Dikonfirmasi kasir setelah uang diterima.",
        )}
        {row(
          "transfer",
          "enabled",
          "Transfer manual",
          "Kasir memeriksa transfer sebelum konfirmasi.",
        )}
        {row(
          "qris",
          "enabled",
          "QRIS manual",
          "Kasir memeriksa pembayaran sebelum konfirmasi.",
        )}
        {row(
          "midtrans",
          "enabled",
          "Pembayaran online",
          "Status dikonfirmasi otomatis oleh penyedia pembayaran.",
        )}
      </section>
      <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-dark p-4 text-white shadow-lg">
        <p role="status" className="text-sm">
          {message ||
            (dirty
              ? "Ada perubahan yang belum disimpan"
              : "Semua pengaturan tersimpan")}
        </p>
        <button
          type="button"
          onClick={() => void save()}
          disabled={!dirty || saving}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-red px-5 font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50"
        >
          {saving ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          {saving ? "Menyimpan..." : "Simpan perubahan"}
        </button>
      </div>
    </main>
  );
}
