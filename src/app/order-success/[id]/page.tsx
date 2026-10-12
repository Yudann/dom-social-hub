export const dynamic = "force-dynamic";

import Link from "next/link";
import { CheckCircle2, ArrowRight, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-cream px-4 py-8">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-[0_18px_50px_rgba(20,43,31,0.08)]">
        {/* Success Icon */}
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-mint">
          <CheckCircle2 className="h-10 w-10 text-brand-green" />
        </div>

        <h1 className="mt-6 text-2xl font-bold tracking-tight">
          Pesanan Berhasil
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Terima kasih sudah melakukan pemesanan. Pesanan kamu sedang diproses.
        </p>

        {/* Order Card */}
        <div className="mt-6 rounded-2xl bg-brand-cream p-5 text-left">
          <div className="flex items-center gap-2 text-sm text-brand-green">
            <Utensils className="h-4 w-4" />
            Nomor Pesanan
          </div>

          <p className="mt-2 text-xl font-bold">{id}</p>

          <div className="mt-4 rounded-xl bg-white p-3">
            <p className="text-xs text-muted-foreground">Status</p>

            <p className="mt-1 font-medium">Menunggu Diproses</p>
          </div>
        </div>

        {/* Action */}
        <div className="mt-6 space-y-3">
          <Link
            className="flex justify-center items-center cursor-pointer"
            href={`/orders/${id}`}
          >
              <Button className="h-12 w-full rounded-full bg-brand-green hover:bg-brand-deep">
              Lihat Pesanan
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>

          <Button variant="outline" className="h-12 w-full rounded-full border-brand-green text-brand-green">
            <Link href="/">Kembali ke Menu</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
