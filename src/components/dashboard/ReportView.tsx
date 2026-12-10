import Link from "next/link";
import { getOrders } from "@/lib/order-server";
import { reportPeriod, summarizeOrders, wibDate } from "@/lib/reporting";
const money = (value: number) => "Rp" + value.toLocaleString("id-ID");
export default async function ReportView({
  from,
  to,
  title,
}: {
  from?: string;
  to?: string;
  title: string;
}) {
  let period: ReturnType<typeof reportPeriod>;
  try {
    period = reportPeriod(from, to);
  } catch (error) {
    return (
      <main className="space-y-4 p-6">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p role="alert">
          {error instanceof Error ? error.message : "Tanggal tidak valid."}
        </p>
        <Link href="?">Kembali ke hari ini</Link>
      </main>
    );
  }
  let orders: Awaited<ReturnType<typeof getOrders>>;
  try {
    orders = await getOrders({ from: period.from, to: period.until });
  } catch {
    return (
      <main className="p-6">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p role="alert" className="mt-4">
          Laporan belum dapat dimuat. Periksa koneksi dan akses staf, lalu muat
          ulang halaman.
        </p>
      </main>
    );
  }
  const stats = summarizeOrders(orders);
  const weekStart = new Date(
    Date.parse(wibDate() + "T00:00:00Z") - 6 * 86400000,
  )
    .toISOString()
    .slice(0, 10);
  const monthStart = wibDate().slice(0, 7) + "-01";
  return (
    <main className="space-y-6 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Periode pembuatan pesanan dalam WIB, {period.from} – {period.to}.
          Pendapatan menghitung pesanan lunas; tahap pengerjaan tidak menentukan
          pendapatan.
        </p>
      </header>
      <form className="flex flex-wrap items-end gap-3 rounded-2xl border bg-white p-4">
        <label className="text-sm">
          Tanggal mulai
          <input
            type="date"
            name="from"
            defaultValue={period.from}
            required
            className="mt-2 block h-11 rounded-xl border px-3"
          />
        </label>
        <label className="text-sm">
          Tanggal akhir
          <input
            type="date"
            name="to"
            defaultValue={period.to}
            required
            className="mt-2 block h-11 rounded-xl border px-3"
          />
        </label>
        <button className="h-11 rounded-xl bg-brand-red px-5 font-semibold text-white">
          Terapkan
        </button>
        <Link
          href={"?from=" + wibDate() + "&to=" + wibDate()}
          className="flex h-11 items-center px-3 underline"
        >
          Hari ini
        </Link>
        <Link
          href={"?from=" + weekStart + "&to=" + wibDate()}
          className="flex h-11 items-center px-3 underline"
        >
          7 hari
        </Link>
        <Link
          href={"?from=" + monthStart + "&to=" + wibDate()}
          className="flex h-11 items-center px-3 underline"
        >
          Bulan ini
        </Link>
      </form>
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          ["Pendapatan lunas", money(stats.revenue)],
          ["Pesanan", stats.totalOrders],
          ["Transaksi lunas", stats.paidOrders],
          ["Belum dibayar", stats.unpaidOrders],
          ["Antrean operasional", stats.operationalOrders],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border bg-white p-4">
            <p className="text-xs text-neutral-600">{label}</p>
            <p className="mt-2 break-words text-xl font-bold">{value}</p>
          </div>
        ))}
      </section>
      {orders.length === 10000 && (
        <p role="alert">
          Batas 10.000 pesanan tercapai. Pilih periode lebih pendek agar hasil
          tidak terpotong.
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border bg-white p-5">
          <h2 className="font-semibold">Pendapatan per metode</h2>
          {Object.entries(stats.methods).length ? (
            Object.entries(stats.methods).map(([method, value]) => (
              <p key={method} className="mt-3 flex justify-between gap-3">
                <span>
                  {method === "midtrans"
                    ? "Midtrans Snap"
                    : method === "xendit"
                      ? "Xendit (histori)"
                      : method}
                </span>
                <b>{money(value)}</b>
              </p>
            ))
          ) : (
            <p className="mt-3 text-sm text-neutral-600">
              Belum ada transaksi lunas.
            </p>
          )}
        </section>
        <section className="rounded-2xl border bg-white p-5">
          <h2 className="font-semibold">Menu terlaris</h2>
          {stats.bestSellers.length ? (
            stats.bestSellers.map(([name, value]) => (
              <p key={name} className="mt-3 flex justify-between gap-3">
                <span>{name}</span>
                <b>
                  {value.quantity} item · {money(value.revenue)}
                </b>
              </p>
            ))
          ) : (
            <p className="mt-3 text-sm text-neutral-600">
              Belum ada penjualan menu pada periode ini.
            </p>
          )}
        </section>
      </div>
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="font-semibold">Rincian pesanan</h2>
        {!orders.length ? (
          <p className="mt-4 text-sm text-neutral-600">
            Tidak ada pesanan pada periode ini.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="p-3">Pesanan</th>
                  <th className="p-3">Tanggal WIB</th>
                  <th className="p-3">Pengerjaan</th>
                  <th className="p-3">Pembayaran</th>
                  <th className="p-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-t">
                    <td className="p-3">
                      <Link href={"/orders/" + order.id} className="underline">
                        {order.order_number}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap p-3">
                      {new Date(order.created_at).toLocaleString("id-ID", {
                        timeZone: "Asia/Jakarta",
                      })}
                    </td>
                    <td className="p-3">
                      {order.status}
                      {order.pager_number
                        ? " · Pager " + order.pager_number
                        : ""}
                    </td>
                    <td className="p-3">
                      {order.payment_status}
                      {order.payment?.some(
                        (p: { requires_review: boolean }) => p.requires_review,
                      ) && (
                        <p className="font-semibold text-red-700">
                          Perlu rekonsiliasi kasir
                        </p>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      {money(order.total_amount)}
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
