"use client";

import { useState } from "react";
import { Banknote, Check, CreditCard, LoaderCircle, QrCode, Save } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/button";
import { PaymentMethodSetting, updatePaymentMethodSetting } from "@/services/payment-settings.service";

const methodIcons = { cash: Banknote, transfer: CreditCard, qris: QrCode };

export default function PaymentSettingsClient({ initialSettings }: { initialSettings: PaymentMethodSetting[] }) {
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState("");

  function change(code: PaymentMethodSetting["code"], values: Partial<PaymentMethodSetting>) {
    setSettings((current) => current.map((setting) => setting.code === code ? { ...setting, ...values } : setting));
    setSaved(null);
  }

  async function save(setting: PaymentMethodSetting) {
    setSaving(setting.code);
    setError("");
    setSaved(null);
    try {
      await updatePaymentMethodSetting(setting);
      setSaved(setting.code);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Pengaturan gagal disimpan.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-brand-green">TRANSAKSI</p>
        <h1 className="mt-1 text-2xl font-bold text-brand-dark sm:text-3xl">Pengaturan Pembayaran</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Atur metode yang muncul di checkout customer dan halaman pembayaran kasir.</p>
      </header>

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        Instruksi dan nomor rekening yang disimpan akan ditampilkan kepada customer. Jangan masukkan PIN, password, atau data rahasia. Kebijakan tulis database mengikuti konfigurasi demo publik project ini.
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <div className="grid gap-4">
        {settings.map((setting) => {
          const Icon = methodIcons[setting.code];
          return (
            <Card key={setting.code} className="rounded-2xl">
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="rounded-xl bg-brand-mint p-3 text-brand-green"><Icon className="size-5" aria-hidden="true" /></span>
                  <div>
                    <CardTitle className="text-base">{setting.label}</CardTitle>
                    <CardDescription className="mt-1">{setting.enabled ? "Tersedia untuk pesanan baru" : "Disembunyikan dari pembayaran baru"}</CardDescription>
                  </div>
                </div>
                <label className="flex shrink-0 items-center gap-2 text-sm font-medium">
                  <input type="checkbox" checked={setting.enabled} onChange={(event) => change(setting.code, { enabled: event.target.checked })} className="size-4 accent-emerald-800" />
                  Aktif
                </label>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium">
                  Nama metode
                  <input value={setting.label} maxLength={60} onChange={(event) => change(setting.code, { label: event.target.value })} className="min-h-11 w-full rounded-xl border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-brand-green" />
                </label>
                <label className="space-y-1.5 text-sm font-medium sm:col-span-2">
                  Instruksi untuk customer/kasir
                  <textarea value={setting.instructions} maxLength={500} rows={2} onChange={(event) => change(setting.code, { instructions: event.target.value })} className="w-full resize-y rounded-xl border bg-background px-3 py-2 font-normal outline-none focus-visible:ring-2 focus-visible:ring-brand-green" />
                </label>
                {setting.code === "transfer" && <>
                  <label className="space-y-1.5 text-sm font-medium">Nama bank
                    <input value={setting.bank_name} maxLength={80} onChange={(event) => change(setting.code, { bank_name: event.target.value })} placeholder="Contoh: BCA" className="min-h-11 w-full rounded-xl border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-brand-green" />
                  </label>
                  <label className="space-y-1.5 text-sm font-medium">Nomor rekening
                    <input value={setting.account_number} maxLength={40} inputMode="numeric" onChange={(event) => change(setting.code, { account_number: event.target.value })} className="min-h-11 w-full rounded-xl border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-brand-green" />
                  </label>
                  <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Atas nama
                    <input value={setting.account_name} maxLength={100} onChange={(event) => change(setting.code, { account_name: event.target.value })} className="min-h-11 w-full rounded-xl border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-brand-green" />
                  </label>
                </>}
                <div className="flex items-center justify-between gap-3 sm:col-span-2">
                  <p aria-live="polite" className="text-sm text-emerald-800">{saved === setting.code && <span className="inline-flex items-center gap-1"><Check className="size-4" /> Tersimpan</span>}</p>
                  <Button onClick={() => void save(setting)} disabled={saving !== null || !setting.label.trim()} className="rounded-xl">
                    {saving === setting.code ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : <Save className="mr-2 size-4" />}
                    Simpan {setting.label || "metode"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
