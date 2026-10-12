"use client";

import { useEffect } from "react";
import { ArrowRight, Coffee } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function SplashPage() {
  const router = useRouter();

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      router.push("/");
    }, 1800);

    return () => window.clearTimeout(timeout);
  }, [router]);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand-deep px-6 text-white">
      <div className="pointer-events-none absolute inset-0 opacity-30" aria-hidden="true">
        <div className="absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-brand-green blur-3xl" />
        <div className="absolute -right-24 bottom-1/4 h-80 w-80 rounded-full bg-brand-caramel blur-3xl" />
      </div>

      <div className="relative flex max-w-sm flex-col items-center text-center">
        <div className="mb-7 flex h-24 w-24 items-center justify-center rounded-[2rem] border border-white/15 bg-white/10 shadow-2xl backdrop-blur-sm">
          <Coffee className="h-12 w-12 text-brand-cream" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.35em] text-brand-mint/80">Coffee and Eatery</p>
        <h1 className="text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">hardi</h1>
        <p className="mt-4 max-w-xs text-sm leading-6 text-white/65">
          Rasa kopi untuk setiap cerita.
        </p>
        <div className="mt-10 flex items-center gap-2 text-xs text-white/45" aria-live="polite">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-cream" />
          Menyiapkan menu untukmu
        </div>
        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-brand-cream transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cream/70"
        >
          Mulai sekarang
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </main>
  );
}
