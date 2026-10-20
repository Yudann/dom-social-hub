"use client";
export const dynamic = "force-dynamic";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import BrandLogo from "@/components/brand/BrandLogo";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message);
      }

      setSuccess(
        data.user.role === "admin"
          ? "Login berhasil. Mengarahkan ke dashboard administrator..."
          : "Login berhasil. Mengarahkan ke halaman kasir...",
      );

      setTimeout(() => {
        if (data.user.role === "admin") {
          router.push("/admin/dashboard");
        }

        if (data.user.role === "cashier") {
          router.push("/cashier");
        }

        if (data.user.role === "kitchen") {
          router.push("/kitchen");
        }

        if (data.user.role === "bar") {
          router.push("/bar");
        }
      }, 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login gagal");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-sm">
        <div className="flex justify-center">
          <BrandLogo className="w-56" priority />
        </div>

        <h1 className="sr-only">Dom Social Hub</h1>

        <p className="mt-2 text-center text-sm text-muted-foreground">
          Masuk ke sistem restoran
        </p>

        <form onSubmit={handleLogin} className="mt-8 space-y-4">
          <div>
            <label className="text-sm font-medium">Email</label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email staf"
              className="mt-2 h-12 w-full rounded-xl border px-4 outline-none focus:ring-2"
              required
            />
          </div>

          <div>
            <label className="text-sm font-medium">Password</label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="mt-2 h-12 w-full rounded-xl border px-4 outline-none focus:ring-2"
              required
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {success && (
            <p className="rounded-xl bg-neutral-100 p-3 text-sm text-neutral-900">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-brand-red text-white transition hover:bg-brand-ink disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Masuk"}
          </button>
        </form>
      </div>
    </main>
  );
}
