import { validDate } from "@/lib/reporting";
import { readListPage } from "@/lib/read-list-page";
import { getAdminProducts } from "@/lib/catalog-server";
import ListPagination from "@/components/admin/ListPagination";
import { listPage } from "@/lib/list-navigation";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import StockAdjustment from "@/components/admin/StockAdjustment";
export const dynamic = "force-dynamic";
export default async function StocksPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    product?: string;
    from?: string;
    to?: string;
  }>;
}) {
  const params = await searchParams;
  const page = listPage(params.page);
  if (
    (params.product &&
      !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(params.product)) ||
    [params.from, params.to].some((value) => value && !validDate(value)) ||
    Boolean(params.from && params.to && params.from > params.to)
  )
    return (
      <p role="alert">
        Filter tidak valid. <a href="/admin/stocks">Reset filter</a>
      </p>
    );
  if ((await getCurrentUser())?.role !== "admin")
    return <p>Akses admin diperlukan.</p>;
  let query = getSupabaseAdmin()
    .from("stock_movements")
    .select(
      "id,product_id,type,quantity,reason,actor_id,created_at,product:products(name)",
      { count: "exact" },
    );
  if (params.product) query = query.eq("product_id", params.product);
  if (params.from)
    query = query.gte("created_at", params.from + "T00:00:00+07:00");
  if (params.to)
    query = query.lt(
      "created_at",
      new Date(
        Date.parse(params.to + "T00:00:00+07:00") + 86400000,
      ).toISOString(),
    );
  const [products, ledger] = await Promise.all([
    getAdminProducts(),
    readListPage(
      (from, to) =>
        query
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(from, to),
      page,
    ),
  ]);
  const actorIds = [
    ...new Set(
      (ledger.data ?? []).flatMap((row) =>
        row.actor_id ? [row.actor_id] : [],
      ),
    ),
  ];
  const actors = actorIds.length
    ? await getSupabaseAdmin()
        .from("profiles")
        .select("id,name,email")
        .in("id", actorIds)
    : { data: [], error: null };
  const actorNames = new Map(
    (actors.data ?? []).map((row) => [row.id, row.name || row.email]),
  );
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
                      {p.status === "inactive"
                        ? "Nonaktif"
                        : p.stock === 0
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
        <h2 className="font-semibold">Riwayat perubahan stok</h2>
        <form method="get" className="mt-3 flex flex-wrap items-end gap-3">
          <label className="text-sm">
            Produk
            <select
              name="product"
              defaultValue={params.product || ""}
              className="mt-1 block min-h-11 rounded-xl border px-3"
            >
              <option value="">Semua produk</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.status === "inactive" ? " (nonaktif)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Dari (WIB)
            <input
              name="from"
              type="date"
              defaultValue={params.from}
              className="mt-1 block min-h-11 rounded-xl border px-3"
            />
          </label>
          <label className="text-sm">
            Sampai (WIB)
            <input
              name="to"
              type="date"
              defaultValue={params.to}
              className="mt-1 block min-h-11 rounded-xl border px-3"
            />
          </label>
          <button className="min-h-11 rounded-xl bg-brand-ink px-4 text-white">
            Terapkan
          </button>
          <a href="/admin/stocks" className="p-3 underline">
            Reset
          </a>
        </form>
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
                      {row.actor_id
                        ? actorNames.get(row.actor_id) ||
                          `Staf historis (${row.actor_id})`
                        : "Sistem"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!ledger.error && (
          <ListPagination
            path="/admin/stocks"
            params={params}
            page={page}
            total={ledger.count ?? 0}
          />
        )}
      </section>
    </main>
  );
}
