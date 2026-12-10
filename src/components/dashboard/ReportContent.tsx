import Link from "next/link";
import { wibDate } from "@/lib/reporting";
import type { ReportScope, reportPeriod } from "@/lib/reporting";
import type { SalesReport } from "@/lib/report-server";
const money = (value: number) => "Rp" + value.toLocaleString("id-ID");
export default function ReportContent({ stats, period, scope, page, title }: {
  stats: SalesReport; period: ReturnType<typeof reportPeriod>; scope: ReportScope; page: number; title: string;
}) {
  const orders = stats.orders;
  const linkFor = (start: string, end: string, targetPage = 1) => "?" + new URLSearchParams({ from: start, to: end, scope, page: String(targetPage) });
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
        <p className="mt-2 text-sm font-medium">
          {scope === "operational" ? "Data operasional · transaksi uji dikecualikan." : scope === "test" ? "Data uji/sandbox · nominal simulasi bukan penerimaan uang nyata." : "Semua data · termasuk transaksi uji; total bukan penerimaan uang nyata seluruhnya."}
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
        <label className="text-sm">
          Jenis data
          <select name="scope" defaultValue={scope} className="mt-2 block h-11 rounded-xl border px-3">
            <option value="operational">Operasional</option>
            <option value="test">Uji / sandbox</option>
            <option value="all">Semua termasuk uji</option>
          </select>
        </label>
        <Link
          href={linkFor(wibDate(), wibDate())}
          className="flex h-11 items-center px-3 underline"
        >
          Hari ini
        </Link>
        <Link
          href={linkFor(weekStart, wibDate())}
          className="flex h-11 items-center px-3 underline"
        >
          7 hari
        </Link>
        <Link
          href={linkFor(monthStart, wibDate())}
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
        <p className="mt-2 text-sm text-neutral-600">Ringkasan menghitung seluruh hasil. Rincian maksimal {stats.pageSize} pesanan per halaman.</p>
        {!orders.length ? (
          <p className="mt-4 text-sm text-neutral-600">
            {stats.totalOrders ? "Tidak ada rincian pada halaman ini. Pilih halaman pertama untuk melihat hasil." : "Tidak ada pesanan pada periode ini."}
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
                      {order.is_test && <p className="mt-1 text-xs font-semibold">Transaksi uji</p>}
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
                      {order.requires_review && (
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
        <nav aria-label="Halaman rincian laporan" className="mt-4 flex flex-wrap items-center gap-4 text-sm">
          {page > 1 && <Link className="underline" href={linkFor(period.from, period.to)}>Halaman pertama</Link>}
          {page > 1 && <Link className="underline" href={linkFor(period.from, period.to, page - 1)}>Sebelumnya</Link>}
          <span>Halaman {page} · {stats.totalOrders} pesanan</span>
          {page * stats.pageSize < stats.totalOrders && <Link className="underline" href={linkFor(period.from, period.to, page + 1)}>Berikutnya</Link>}
        </nav>
      </section>
    </main>
  );
}
