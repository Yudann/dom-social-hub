import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Globe2,
  ShieldCheck,
} from "lucide-react";

export default function AccountSettingsPage() {
  return (
    <main className="min-h-screen bg-brand-paper px-5 py-8 text-brand-dark">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/account"
          className="inline-flex items-center gap-2 text-sm font-semibold text-brand-red"
        >
          <ArrowLeft className="size-4" /> Kembali ke akun
        </Link>
        <h1 className="mt-6 text-3xl font-bold tracking-[-0.04em]">
          Pengaturan
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Atur pengalaman pemesanan di Dom Social Hub.
        </p>
        <div className="mt-8 divide-y divide-black/5 rounded-3xl bg-white px-5 shadow-sm ring-1 ring-black/5">
          <div className="flex items-center gap-4 py-5">
            <Bell className="size-5 text-brand-red" />
            <span className="flex-1 text-sm font-semibold">
              Notifikasi status pesanan
            </span>
            <span className="text-xs text-neutral-400">Otomatis</span>
          </div>
          <div className="flex items-center gap-4 py-5">
            <Globe2 className="size-5 text-brand-red" />
            <span className="flex-1 text-sm font-semibold">Bahasa</span>
            <span className="text-xs text-neutral-400">Indonesia</span>
          </div>
          <Link
            href="/account/privacy"
            className="flex min-h-11 items-center gap-4 rounded-xl py-5 focus-visible:outline focus-visible:outline-brand-red"
          >
            <ShieldCheck className="size-5 text-brand-red" />
            <span className="flex-1 text-sm font-semibold">
              Privasi pesanan
            </span>
            <ChevronRight className="size-4 text-neutral-400" />
          </Link>
        </div>
      </div>
    </main>
  );
}
