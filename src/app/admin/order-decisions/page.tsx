import { readListPage } from "@/lib/read-list-page";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { listPage } from "@/lib/list-navigation";
import ListPagination from "@/components/admin/ListPagination";
import OrderDecisionForm from "@/components/admin/OrderDecisionForm";
export const dynamic = "force-dynamic";
export default async function DecisionsPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; page?: string }>;
}) {
  if ((await getCurrentUser())?.role !== "admin")
    redirect("/login?error=access");
  const params = await searchParams;
  const page = listPage(params.page);
  if (
    params.order &&
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(params.order)
  )
    return <p role="alert">UUID pesanan tidak valid.</p>;
  const db = getSupabaseAdmin();
  let query = db
    .from("dom_order_decisions")
    .select(
      "id,order_id,actor_name,action,reason,reference,before_state,after_state,created_at",
      { count: "exact" },
    );
  if (params.order) query = query.eq("order_id", params.order);
  const { data, error, count } = await readListPage(
    (from, to) =>
      query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, to),
    page,
  );
  const order = params.order
    ? await db
        .from("orders")
        .select(
          "id,order_number,is_test,payment_method,payment_status,payment:payments(requires_review)",
        )
        .eq("id", params.order)
        .maybeSingle()
    : null;
  const review =
    order?.data?.payment?.some(
      (p: { requires_review: boolean }) => p.requires_review,
    ) ?? false;
  return (
    <main className="space-y-5 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold">
          Keputusan dan klasifikasi pesanan
        </h1>
        <p className="mt-2 text-sm">
          Catatan admin dengan alasan dan bukti. Klasifikasi uji mengubah
          cakupan laporan; pembayaran serta saldo stok tetap.
        </p>
      </header>
      <form method="get" className="flex flex-wrap gap-3">
        <label>
          UUID pesanan
          <input
            name="order"
            defaultValue={params.order}
            className="ml-2 min-h-11 rounded-xl border px-3"
          />
        </label>
        <button className="min-h-11 rounded-xl bg-brand-ink px-4 text-white">
          Cari
        </button>
        <Link className="p-3 underline" href="/admin/order-decisions">
          Semua catatan
        </Link>
      </form>
      {params.order && !order?.data && (
        <p role="alert">Pesanan belum ditemukan atau belum dapat dimuat.</p>
      )}
      {order?.data && (
        <section className="rounded-2xl border bg-white p-4">
          <Link
            className="font-semibold underline"
            href={`/orders/${order.data.id}`}
          >
            {order.data.order_number}
          </Link>
          <p>
            {order.data.is_test ? "Data uji" : "Operasional"} ·{" "}
            {order.data.payment_status}
            {review ? " · Perlu review" : ""}
          </p>
          <OrderDecisionForm
            orderId={order.data.id}
            review={review}
            paymentStatus={order.data.payment_status}
            sandbox={order.data.payment_method === "midtrans"}
          />
        </section>
      )}
      {error ? (
        <p role="alert">Riwayat keputusan belum dapat dimuat.</p>
      ) : !data?.length ? (
        <p>Belum ada catatan yang cocok.</p>
      ) : (
        data.map((row) => (
          <article
            key={row.id}
            className="space-y-2 rounded-2xl border bg-white p-4"
          >
            <p className="font-semibold">
              {row.action} · {row.actor_name}
            </p>
            <p className="text-sm">
              {new Date(row.created_at).toLocaleString("id-ID", {
                timeZone: "Asia/Jakarta",
              })}
            </p>
            <Link
              className="break-all underline"
              href={`/admin/order-decisions?order=${row.order_id}`}
            >
              {row.order_id}
            </Link>
            <p className="whitespace-pre-wrap">{row.reason}</p>
            {row.reference && <p>Referensi: {row.reference}</p>}
            <details>
              <summary className="cursor-pointer py-2 underline">
                Perubahan penanda
              </summary>
              <pre className="overflow-x-auto text-xs">
                {JSON.stringify(
                  { sebelum: row.before_state, sesudah: row.after_state },
                  null,
                  2,
                )}
              </pre>
            </details>
          </article>
        ))
      )}
      {!error && (
        <ListPagination
          path="/admin/order-decisions"
          params={params}
          page={page}
          total={count ?? 0}
        />
      )}
    </main>
  );
}
