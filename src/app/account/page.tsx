import Link from "next/link";
import { ChevronRight, CircleHelp, ClipboardList, LogIn, Settings, UserRound } from "lucide-react";
import CustomerBottomNav from "@/components/customer/CustomerBottomNav";

const links = [
  ["Pesanan Saya", "/orders", ClipboardList],
  ["Pengaturan", "/account/settings", Settings],
  ["Bantuan", "/account/help", CircleHelp],
] as const;

export default function AccountPage() {
  return (
    <main className="min-h-screen bg-brand-cream px-5 pb-28 pt-8">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-[-0.04em] text-brand-dark">Akun</h1>
          <Settings className="size-5 text-brand-dark" />
        </div>
        <section className="mt-8 flex items-center gap-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <div className="flex size-16 items-center justify-center rounded-full bg-brand-green text-white"><UserRound className="size-8" /></div>
          <div><p className="font-bold text-brand-dark">Tamu hardi</p><p className="mt-1 text-sm text-neutral-500">Pesan lebih mudah dari satu tempat</p></div>
        </section>
        <div className="mt-6 divide-y divide-black/5 rounded-3xl bg-white px-5 shadow-sm ring-1 ring-black/5">
          {links.map(([label, href, Icon]) => <Link key={label} href={href} className="flex items-center gap-4 py-5 text-sm font-semibold text-brand-dark"><Icon className="size-5 text-brand-green" /><span className="flex-1">{label}</span><ChevronRight className="size-4 text-neutral-400" /></Link>)}
        </div>
        <Link href="/login" className="mt-6 flex items-center justify-center gap-2 rounded-full border border-brand-green bg-transparent py-3 text-sm font-bold text-brand-green hover:bg-brand-mint"><LogIn className="size-4" /> Masuk sebagai Staff</Link>
      </div>
      <CustomerBottomNav />
    </main>
  );
}
