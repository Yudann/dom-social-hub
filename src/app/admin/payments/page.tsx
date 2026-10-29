export const dynamic = "force-dynamic";

import PaymentSettingsClient from "@/components/admin/PaymentSettingsClient";
import { getPaymentMethodSettings } from "@/services/payment-settings.service";
import type { PaymentMethodSetting } from "@/services/payment-settings.service";

export default async function Page() {
  let settings: PaymentMethodSetting[] = [];
  let configurationError: string | null = null;
  try {
    settings = await getPaymentMethodSettings();
  } catch (cause) {
    configurationError = cause instanceof Error ? cause.message : "Pengaturan pembayaran belum tersedia.";
  }

  if (configurationError) {
    return (
      <main className="mx-auto max-w-3xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
        <h1 className="text-xl font-bold">Pengaturan Pembayaran</h1>
        <p className="mt-2 text-sm leading-6">Konfigurasi database belum siap. Jalankan SQL dari <code>supabase/migrations/20261019174301_payment_method_settings.sql</code> di Supabase SQL Editor, lalu muat ulang halaman ini.</p>
        <p className="mt-3 break-words text-xs">Detail: {configurationError}</p>
      </main>
    );
  }

  return <PaymentSettingsClient initialSettings={settings} />;
}
