"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import BrandLogo from "@/components/brand/BrandLogo";
import { supabase } from "@/lib/supabase";
const errors: Record<string, string> = {
  service: "Layanan login belum dapat dihubungi. Coba beberapa saat lagi.",
  access:
    "Akun Google ini belum memiliki akses staf aktif. Minta admin memberikan role, lalu masuk kembali.",
  oauth: "Login Google dibatalkan atau gagal. Silakan coba kembali.",
  session: "Sesi berakhir. Silakan masuk kembali.",
  configuration: "Layanan login belum dikonfigurasi. Hubungi pengelola.",
};
export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("error");
    if (code) queueMicrotask(() => setError(errors[code] || errors.oauth));
  }, []);
  async function login() {
    setLoading(true);
    setError("");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin + "/auth/callback",
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch {
      setError(
        "Login Google belum dapat dimulai. Periksa koneksi atau hubungi pengelola.",
      );
      setLoading(false);
    }
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-paper px-4">
      <section className="w-full max-w-md rounded-3xl bg-white p-8 shadow-sm">
        <BrandLogo className="mx-auto w-44" priority />
        <h1 className="mt-8 text-center text-2xl font-bold">
          Masuk sebagai staf
        </h1>
        <p className="mt-3 text-center text-sm text-neutral-600">
          Gunakan akun Google yang telah diberi akses oleh admin Dom Social Hub.
        </p>
        {error && (
          <p
            role="alert"
            className="mt-5 rounded-xl bg-brand-blush p-4 text-sm"
          >
            {error}
          </p>
        )}
        <button
          onClick={() => void login()}
          disabled={loading}
          className="mt-6 min-h-12 w-full rounded-xl bg-brand-red px-4 font-semibold text-white disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
        >
          {loading ? "Menghubungkan…" : "Masuk dengan Google"}
        </button>
        <Link
          href="/"
          className="mt-5 block py-3 text-center text-sm underline"
        >
          Kembali ke menu pelanggan
        </Link>
      </section>
    </main>
  );
}
