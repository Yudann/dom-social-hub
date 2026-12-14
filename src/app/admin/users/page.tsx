"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
type Staff = {
  id: string;
  name: string;
  email: string;
  role: string | null;
  active: boolean;
};
export default function UsersPage() {
  const loadSequence = useRef(0);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    const sequence = ++loadSequence.current;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/users?page=${page}&q=${encodeURIComponent(query)}`,
      );
      const data = await res.json();
      if (sequence !== loadSequence.current) return;
      if (!res.ok) throw new Error(data.message);
      setStaff(data.rows);
      setTotal(data.total);
    } catch (cause) {
      if (sequence !== loadSequence.current) return;
      setMessage(
        cause instanceof Error ? cause.message : "Daftar staf gagal dimuat.",
      );
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }, [page, query]);
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);
  async function save(row: Staff) {
    if (
      !window.confirm(
        "Simpan akses untuk " +
          row.email +
          "? Perubahan berlaku pada permintaan berikutnya.",
      )
    )
      return;
    setSaving(row.id);
    setMessage("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: row.id,
          role: row.role,
          active: row.active,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setMessage("Akses staf tersimpan.");
      await load();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Gagal menyimpan.");
    } finally {
      setSaving(null);
    }
  }
  return (
    <main className="space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold">Pengguna dan role</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Minta staf masuk dengan Google sekali. Akun baru muncul tanpa akses
          sampai diaktifkan admin.
        </p>
      </div>
      <form
        className="flex flex-wrap gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setQuery(search);
        }}
      >
        <input
          aria-label="Cari nama atau email staf"
          placeholder="Nama atau email staf"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-h-11 rounded-xl border px-3"
        />
        <Button type="submit" disabled={loading || saving !== null}>
          Cari staf
        </Button>
      </form>
      {message && (
        <p role="status" className="rounded-xl border bg-white p-4">
          {message}
        </p>
      )}
      {loading ? (
        <p role="status">Memuat pengguna…</p>
      ) : !staff.length ? (
        <p className="rounded-xl border bg-white p-6">
          Tidak ada pengguna yang cocok.
        </p>
      ) : (
        <div className="space-y-3">
          {staff.map((row) => (
            <section
              key={row.id}
              className="flex flex-wrap items-center gap-4 rounded-2xl border bg-white p-4"
            >
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold">{row.name || "Staf"}</h2>
                <p className="break-all text-sm text-neutral-600">
                  {row.email}
                </p>
              </div>
              <select
                aria-label={"Role " + row.email}
                value={row.role || ""}
                onChange={(e) =>
                  setStaff((old) =>
                    old.map((s) =>
                      s.id === row.id
                        ? { ...s, role: e.target.value || null }
                        : s,
                    ),
                  )
                }
                className="min-h-11 rounded-xl border px-3"
              >
                <option value="">Tanpa role</option>
                {["admin", "cashier", "kitchen", "bar"].map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </select>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={row.active}
                  onChange={(e) =>
                    setStaff((old) =>
                      old.map((s) =>
                        s.id === row.id
                          ? { ...s, active: e.target.checked }
                          : s,
                      ),
                    )
                  }
                />
                Akses aktif
              </label>
              <Button disabled={saving !== null} onClick={() => void save(row)}>
                {saving === row.id ? "Menyimpan…" : "Simpan akses"}
              </Button>
            </section>
          ))}
        </div>
      )}
      <nav
        aria-label="Halaman staf"
        className="flex flex-wrap items-center gap-3"
      >
        <span>
          {total} pengguna · halaman {page} dari{" "}
          {Math.max(1, Math.ceil(total / 50))}
        </span>
        <Button
          variant="outline"
          disabled={loading || saving !== null || page <= 1}
          onClick={() => setPage((p) => p - 1)}
        >
          Sebelumnya
        </Button>
        <Button
          variant="outline"
          disabled={loading || saving !== null || page * 50 >= total}
          onClick={() => setPage((p) => p + 1)}
        >
          Berikutnya
        </Button>
      </nav>
      <Button variant="outline" disabled={loading} onClick={() => void load()}>
        Muat ulang
      </Button>
    </main>
  );
}
