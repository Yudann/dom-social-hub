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
    configurationError =
      cause instanceof Error
        ? cause.message
        : "Pengaturan pembayaran belum tersedia.";
  }

  if (configurationError) {
    return (
      <main className="mx-auto max-w-3xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
        <h1 className="text-xl font-bold">Pengaturan Pembayaran</h1>
        <p className="mt-2 text-sm leading-6">
          Konfigurasi database belum siap. Ikuti panduan upgrade database pada
          dokumentasi setup, lalu muat ulang halaman ini.
        </p>
        <p className="mt-3 break-words text-xs">Detail: {configurationError}</p>
      </main>
    );
  }

  return (
    <PaymentSettingsClient
      initialSettings={settings}
      gatewayReady={Boolean(
        process.env.MIDTRANS_ENVIRONMENT === "sandbox" &&
        process.env.MIDTRANS_SERVER_KEY &&
        process.env.MIDTRANS_SIGNATURE_SECRET_KEY &&
        process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY,
      )}
    />
  );
}
