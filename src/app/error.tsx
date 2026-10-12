"use client";

import { AlertCircle, ArrowRight, RefreshCw } from "lucide-react";
import Link from "next/link";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-cream px-6 py-12 text-brand-dark">
      <section className="w-full max-w-md rounded-[2rem] border border-brand-green/10 bg-white p-8 text-center shadow-[0_18px_60px_rgba(20,43,31,0.10)]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-mint text-brand-green">
          <AlertCircle className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.24em] text-brand-green/70">hardi Coffee and Eatery</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">Menu sedang beristirahat</h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          Data menu belum bisa dimuat. Coba lagi beberapa saat atau lanjutkan ke halaman menu untuk memeriksa kembali.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-green px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/50"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Coba lagi
          </button>
          <Link
            href="/menu"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-brand-green/20 px-5 py-3 text-sm font-semibold text-brand-green transition hover:bg-brand-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40"
          >
            Buka menu
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
