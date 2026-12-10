"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function StaffLogout() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function logout() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) throw new Error();
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Logout gagal. Coba lagi.");
      setBusy(false);
    }
  }
  return (
    <div>
      <button
        disabled={busy}
        onClick={() => void logout()}
        className="min-h-11 rounded-xl border bg-white px-4 text-sm font-semibold disabled:opacity-50"
      >
        {busy ? "Keluar…" : "Keluar akun staf"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
