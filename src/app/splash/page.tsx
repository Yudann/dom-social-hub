"use client";

import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandLogo from "@/components/brand/BrandLogo";

export default function SplashPage() {
  const router = useRouter();

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      router.push("/");
    }, 1800);

    return () => window.clearTimeout(timeout);
  }, [router]);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand-ink px-6 text-white">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-brand-red/20 blur-3xl" />
        <div className="absolute -right-24 bottom-1/4 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
      </div>

      <div className="relative flex max-w-sm flex-col items-center text-center">
        <BrandLogo className="mb-7 w-64 shadow-xl" priority />
        <p className="mt-4 max-w-xs text-sm leading-6 text-white/65">
          Rasa kopi untuk setiap cerita.
        </p>
        <div className="mt-10 flex items-center gap-2 text-xs text-white/45" aria-live="polite">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-paper" />
          Menyiapkan menu untukmu
        </div>
        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-brand-paper transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-paper/70"
        >
          Mulai sekarang
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </main>
  );
}
