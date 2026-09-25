import Link from "next/link";
import { ShieldCheck, Calculator, Utensils } from "lucide-react";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-sm">
        <div className="flex justify-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-neutral-100">
            <Utensils className="h-10 w-10" />
          </div>
        </div>

        <h1 className="mt-6 text-center text-3xl font-bold">Dapur Ina Aina</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Pilih akses sistem restoran
        </p>

        <div className="mt-8 space-y-4">
          <Link href="/admin/dashboard" className="block">
            <div className="flex items-center gap-4 rounded-2xl border p-4 transition hover:bg-neutral-50">
              <ShieldCheck className="h-6 w-6" />
              <div>
                <p className="font-semibold">Administrator</p>
                <p className="text-sm text-muted-foreground">Kelola sistem restoran</p>
              </div>
            </div>
          </Link>

          <Link href="/cashier" className="block">
            <div className="flex items-center gap-4 rounded-2xl border p-4 transition hover:bg-neutral-50">
              <Calculator className="h-6 w-6" />
              <div>
                <p className="font-semibold">Kasir</p>
                <p className="text-sm text-muted-foreground">Kelola transaksi pelanggan</p>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </main>
  );
}
