import { getProducts } from "@/services/product.service";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import StockAdjustment from "@/components/admin/StockAdjustment";
export const dynamic = "force-dynamic";
export default async function StocksPage() {
  if ((await getCurrentUser())?.role !== "admin")
    return <p>Akses admin diperlukan.</p>;
  const [products, ledger] = await Promise.all([
    getProducts(),
    getSupabaseAdmin()
      .from("stock_movements")
      .select(
        "id,product_id,type,quantity,reason,actor_id,created_at,product:products(name)",
      )
      .order("created_at", { ascending: false })
      .limit(30),
  ]);
  return (
    <main className="space-y-6 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold">Manajemen stok</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Tambah atau kurangi saldo stok dengan alasan. Jumlah negatif mencatat
          stok keluar.
        </p>
      </header>
      {!products.length ? (
        <p>Belum ada produk. Tambahkan menu terlebih dahulu.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className="p-4">Produk</th>
                <th className="p-4">Saldo</th>
                <th className="p-4">Penyesuaian</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="p-4 font-semibold">
                    {p.name}
                    <p className="text-xs font-normal text-neutral-600">
                      {p.stock === 0
                        ? "Habis"
                        : p.stock <= 10
                          ? "Menipis"
                          : "Tersedia"}
                    </p>
                  </td>
                  <td className="p-4">{p.stock}</td>
                  <td className="p-4">
                    <StockAdjustment productId={p.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="font-semibold">30 perubahan stok terakhir</h2>
        {ledger.error ? (
          <p role="alert" className="mt-3">
            Riwayat stok belum dapat dimuat. Pastikan migration sudah
            diterapkan.
          </p>
        ) : !ledger.data?.length ? (
          <p className="mt-3 text-sm text-neutral-600">
            Belum ada perubahan stok tercatat.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="p-3">Tanggal WIB</th>
                  <th className="p-3">Produk</th>
                  <th className="p-3">Perubahan</th>
                  <th className="p-3">Alasan</th>
                  <th className="p-3">Pelaku</th>
                </tr>
              </thead>
              <tbody>
                {ledger.data.map((row) => (
                  <tr key={row.id} className="border-t">
                    <td className="whitespace-nowrap p-3">
                      {new Date(row.created_at).toLocaleString("id-ID", {
                        timeZone: "Asia/Jakarta",
                      })}
                    </td>
                    <td className="p-3">
                      {products.find((p) => p.id === row.product_id)?.name ||
                        "Produk historis"}
                    </td>
                    <td className="p-3">
                      {row.type === "in" ? "+" : "−"}
                      {row.quantity}
                    </td>
                    <td className="p-3">{row.reason}</td>
                    <td className="p-3">
                      {row.actor_id ? row.actor_id.slice(0, 8) : "Sistem"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
