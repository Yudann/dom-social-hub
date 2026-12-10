import Link from "next/link";
export default function OrderForm() {
  return (
    <div className="space-y-4">
      <p>
        Pesanan harus memiliki menu dan nomor pager. Gunakan POS untuk membuat
        transaksi lengkap.
      </p>
      <Link
        href="/cashier/billing"
        className="block rounded-xl bg-brand-red p-3 text-center font-semibold text-white"
      >
        Buka POS kasir
      </Link>
    </div>
  );
}
