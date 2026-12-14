import { validDate } from "@/lib/reporting";
import { readListPage } from "@/lib/read-list-page";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { listPage, listSearch } from "@/lib/list-navigation";
import ListPagination from "@/components/admin/ListPagination";
import OrderDecisionForm from "@/components/admin/OrderDecisionForm";
import VerifyPaymentButton from "@/components/admin/VerifyPaymentButton";
export const dynamic = "force-dynamic";

export default async function ReconciliationPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    q?: string;
    state?: string;
    before?: string;
  }>;
}) {
  const params = await searchParams;
  const page = listPage(params.page);
  if (params.before && !validDate(params.before))
    return (
      <p role="alert">
        Tanggal tidak valid.{" "}
        <Link href="/admin/reconciliation">Reset filter</Link>
      </p>
    );
  const q = listSearch(params.q);
  const state = ["all", "review", "pending", "paid", "decided"].includes(
    params.state || "",
  )
    ? params.state
    : "open";
  if ((await getCurrentUser())?.role !== "admin")
    redirect("/login?error=access");
  // Never select Snap tokens or gateway credentials for this screen.
  let query = getSupabaseAdmin()
    .from("payments")
    .select(
      "id,order_id,amount,payment_status,provider_status,provider_order_id,requires_review,created_at",
      { count: "exact" },
    )
    .eq("provider", "midtrans");
  if (state === "open")
    query = query.or("requires_review.eq.true,payment_status.eq.pending");
  if (state === "review") query = query.eq("requires_review", true);
  if (state === "pending" || state === "paid")
    query = query.eq("payment_status", state);
  if (state === "decided")
    query = query.eq("requires_review", false).eq("payment_status", "paid");
  if (q)
    query = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(q)
      ? query.eq("order_id", q)
      : query.ilike("provider_order_id", `%${q}%`);
  if (params.before)
    query = query.lt("created_at", params.before + "T00:00:00+07:00");
  const { data, error, count } = await readListPage(
    (from, to) =>
      query
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
    page,
  );
  const ids = (data ?? []).map((p) => p.order_id);
  const decisions = ids.length
    ? await getSupabaseAdmin()
        .from("dom_order_decisions")
        .select("id,order_id,actor_name,action,reason,reference,created_at")
        .in("order_id", ids)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(1000)
    : { data: [], error: null };
  return (
    <main className="space-y-5 p-4 sm:p-6">
      <Link
        href="/admin/order-decisions"
        className="inline-flex min-h-11 items-center underline"
      >
        Keputusan & klasifikasi cash / POS / online
      </Link>
      <header>
        <h1 className="text-2xl font-bold">Rekonsiliasi pembayaran</h1>
        <p className="mt-2 max-w-3xl text-sm text-neutral-600">
          Midtrans sandbox: pembayaran pending dan pembayaran yang perlu
          pemeriksaan pengelola. Pemeriksaan mengambil status resmi provider;
          tidak membuat sesi atau tagihan baru.
        </p>
      </header>
      <div className="rounded-2xl border bg-white p-4 text-sm">
        <p>
          Jika paid datang setelah stok dilepas, jangan proses ulang order
          secara otomatis. Cocokkan referensi, nominal dan bukti provider, lalu
          putuskan pemenuhan atau penanganan dana bersama pengelola. Penanda
          review tidak dihapus otomatis.
        </p>
        <p className="mt-2">
          Status creating dapat berarti hasil pembuatan sesi belum diketahui.
          Jangan mengosongkan referensi/token atau mengganti paid secara manual.
          Pemeriksaan provider yang gagal belum membuktikan transaksi tidak ada.
        </p>
      </div>
      <form
        method="get"
        className="flex flex-wrap items-end gap-3 rounded-2xl border bg-white p-4"
      >
        <label className="text-sm">
          Referensi provider / UUID pesanan
          <input
            name="q"
            defaultValue={q}
            maxLength={80}
            className="mt-1 block min-h-11 rounded-xl border px-3"
          />
        </label>
        <label className="text-sm">
          Tampilkan
          <select
            name="state"
            defaultValue={state}
            className="mt-1 block min-h-11 rounded-xl border px-3"
          >
            <option value="open">Pending atau review</option>
            <option value="review">Perlu review</option>
            <option value="pending">Pending</option>
            <option value="paid">Lunas</option>
            <option value="decided">Lunas tanpa review aktif</option>
            <option value="all">Seluruh histori</option>
          </select>
        </label>
        <label className="text-sm">
          Dibuat sebelum (WIB)
          <input
            type="date"
            name="before"
            defaultValue={params.before}
            className="mt-1 block min-h-11 rounded-xl border px-3"
          />
        </label>
        <button className="min-h-11 rounded-xl bg-brand-ink px-4 text-white">
          Terapkan
        </button>
        <Link href="/admin/reconciliation" className="p-3 underline">
          Reset
        </Link>
      </form>
      <details className="rounded-2xl border bg-white p-4">
        <summary className="cursor-pointer font-medium">
          Panduan status creating / hasil belum pasti
        </summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
          <li>
            Salin referensi provider yang sama; periksa dashboard Midtrans
            Sandbox dan nominalnya.
          </li>
          <li>
            Gunakan Periksa status provider. Webhook atau status resmi dapat
            menyelesaikan pending.
          </li>
          <li>
            Jika 404/timeout, catat waktu dan referensi bantuan provider; hasil
            belum pasti tetap dipertahankan.
          </li>
          <li>
            Jangan membuat tagihan baru, menghapus reservasi, mengubah paid,
            atau memulihkan stok secara manual. Eskalasi ke pemilik/provider
            jika masih belum pasti.
          </li>
        </ol>
      </details>
      {error ? (
        <p role="alert">
          Daftar belum dapat dimuat. Periksa koneksi dan muat ulang halaman.
        </p>
      ) : !data?.length ? (
        <p className="rounded-2xl border bg-white p-5">
          Tidak ada pembayaran yang cocok dengan filter.
        </p>
      ) : (
        <section className="rounded-2xl border bg-white p-4">
          <p className="mb-4 text-sm">
            Menampilkan {data.length} dari {count ?? data.length} pembayaran,
            yang tertua terlebih dahulu. Pending normal juga ditampilkan dan
            belum tentu bermasalah.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {[
                    "Pesanan / referensi",
                    "Nominal",
                    "Status",
                    "Pemeriksaan",
                  ].map((label) => (
                    <th key={label} className="p-3">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((payment) => (
                  <tr key={payment.order_id} className="border-t">
                    <td className="p-3">
                      <Link
                        className="underline"
                        href={"/orders/" + payment.order_id}
                      >
                        Lihat pesanan
                      </Link>
                      <p className="mt-1 break-all">
                        {payment.provider_order_id ||
                          "Referensi belum tersedia"}
                      </p>
                    </td>
                    <td className="whitespace-nowrap p-3">
                      Rp{Number(payment.amount).toLocaleString("id-ID")}
                    </td>
                    <td className="p-3">
                      {payment.payment_status} ·{" "}
                      {payment.provider_status || "Belum dikonfirmasi"}
                      {payment.requires_review && (
                        <p className="font-semibold text-red-700">
                          Perlu keputusan pengelola
                        </p>
                      )}
                    </td>
                    <td className="p-3">
                      <VerifyPaymentButton orderId={payment.order_id} />
                      <OrderDecisionForm
                        orderId={payment.order_id}
                        review={payment.requires_review}
                        paymentStatus={payment.payment_status}
                        sandbox
                      />
                      {decisions.error ? (
                        <p role="alert">
                          Riwayat keputusan belum dapat dimuat.
                        </p>
                      ) : (
                        <details className="mt-3">
                          <summary className="cursor-pointer py-2 underline">
                            Riwayat keputusan
                          </summary>
                          {(decisions.data ?? [])
                            .filter((d) => d.order_id === payment.order_id)
                            .map((d) => (
                              <div
                                key={d.id}
                                className="mt-2 rounded-xl bg-neutral-50 p-3"
                              >
                                <p>
                                  {d.action} · {d.actor_name} ·{" "}
                                  {new Date(d.created_at).toLocaleString(
                                    "id-ID",
                                    { timeZone: "Asia/Jakarta" },
                                  )}
                                </p>
                                <p className="whitespace-pre-wrap">
                                  {d.reason}
                                </p>
                                {d.reference && (
                                  <p className="break-all">
                                    Referensi: {d.reference}
                                  </p>
                                )}
                              </div>
                            ))}
                          <Link
                            className="underline"
                            href={`/admin/order-decisions?order=${payment.order_id}`}
                          >
                            Buka seluruh catatan pesanan
                          </Link>
                        </details>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {!error && (
        <ListPagination
          path="/admin/reconciliation"
          params={params}
          page={page}
          total={count ?? 0}
        />
      )}
    </main>
  );
}
