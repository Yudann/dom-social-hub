import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import VerifyPaymentButton from "@/components/admin/VerifyPaymentButton";
export const dynamic = "force-dynamic";

export default async function ReconciliationPage() {
  if ((await getCurrentUser())?.role !== "admin") redirect("/login?error=access");
  // Never select Snap tokens or gateway credentials for this screen.
  const { data, error, count } = await getSupabaseAdmin().from("payments")
    .select("order_id,amount,payment_status,provider_status,provider_order_id,requires_review,created_at", { count: "exact" })
    .eq("provider", "midtrans")
    .or("requires_review.eq.true,payment_status.eq.pending")
    .order("created_at", { ascending: true }).order("id", { ascending: true }).limit(50);
  return <main className="space-y-5 p-4 sm:p-6">
    <header><h1 className="text-2xl font-bold">Rekonsiliasi pembayaran</h1>
      <p className="mt-2 max-w-3xl text-sm text-neutral-600">Midtrans sandbox: pembayaran pending dan pembayaran yang perlu pemeriksaan pengelola. Pemeriksaan mengambil status resmi provider; tidak membuat sesi atau tagihan baru.</p>
    </header>
    <div className="rounded-2xl border bg-white p-4 text-sm">
      <p>Jika paid datang setelah stok dilepas, jangan proses ulang order secara otomatis. Cocokkan referensi, nominal dan bukti provider, lalu putuskan pemenuhan atau penanganan dana bersama pengelola. Penanda review tidak dihapus otomatis.</p>
      <p className="mt-2">Status creating dapat berarti hasil pembuatan sesi belum diketahui. Jangan mengosongkan referensi/token atau mengganti paid secara manual. Pemeriksaan provider yang gagal belum membuktikan transaksi tidak ada.</p>
    </div>
    {error ? <p role="alert">Daftar belum dapat dimuat. Periksa koneksi dan muat ulang halaman.</p> : !data?.length ?
      <p className="rounded-2xl border bg-white p-5">Tidak ada pembayaran Midtrans pending atau bertanda review.</p> :
      <section className="rounded-2xl border bg-white p-4">
        <p className="mb-4 text-sm">Menampilkan {data.length} dari {count ?? data.length} pembayaran, yang tertua terlebih dahulu. Pending normal juga ditampilkan dan belum tentu bermasalah.</p>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead><tr>{["Pesanan / referensi", "Nominal", "Status", "Pemeriksaan"].map(label => <th key={label} className="p-3">{label}</th>)}</tr></thead>
          <tbody>{data.map(payment => <tr key={payment.order_id} className="border-t">
            <td className="p-3"><Link className="underline" href={"/orders/" + payment.order_id}>Lihat pesanan</Link><p className="mt-1 break-all">{payment.provider_order_id || "Referensi belum tersedia"}</p></td>
            <td className="whitespace-nowrap p-3">Rp{Number(payment.amount).toLocaleString("id-ID")}</td>
            <td className="p-3">{payment.payment_status} · {payment.provider_status || "Belum dikonfirmasi"}{payment.requires_review && <p className="font-semibold text-red-700">Perlu keputusan pengelola</p>}</td>
            <td className="p-3"><VerifyPaymentButton orderId={payment.order_id} /></td>
          </tr>)}</tbody>
        </table></div>
        {(count ?? 0) > 50 && <p className="mt-3 text-sm">Masih ada pembayaran lain. Tinjau daftar lengkap pada dashboard sandbox provider; halaman ini menampilkan 50 tertua.</p>}
      </section>}
  </main>;
}
