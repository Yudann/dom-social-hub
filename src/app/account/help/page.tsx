import Link from "next/link";
import { ArrowLeft, ChevronDown, MessageCircle } from "lucide-react";

const faqs = [
  ["Bagaimana cara melacak pesanan?", "Buka Pesanan Saya lalu masukkan ID order dari halaman pembayaran."],
  ["Apakah bisa pesan tanpa login?", "Bisa. Customer dapat memesan langsung melalui menu digital."],
  ["Bagaimana jika status belum berubah?", "Pastikan koneksi tersedia. Status akan berubah saat kitchen atau bar memperbarui antrean."],
];

export default function AccountHelpPage() {
  return (
    <main className="min-h-screen bg-brand-paper px-5 py-8 text-brand-dark">
      <div className="mx-auto max-w-2xl">
        <Link href="/account" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-red"><ArrowLeft className="size-4" /> Kembali ke akun</Link>
        <div className="mt-6 flex items-center gap-3"><div className="flex size-12 items-center justify-center rounded-2xl bg-brand-red text-white"><MessageCircle className="size-6" /></div><div><h1 className="text-3xl font-bold tracking-[-0.04em]">Bantuan</h1><p className="text-sm text-neutral-500">Jawaban cepat untuk pemesanan Dom Social Hub.</p></div></div>
        <div className="mt-8 divide-y divide-black/5 rounded-3xl bg-white px-5 shadow-sm ring-1 ring-black/5">
          {faqs.map(([question, answer]) => <details key={question} className="group py-5"><summary className="flex cursor-pointer list-none items-center gap-3 text-sm font-semibold"><span className="flex-1">{question}</span><ChevronDown className="size-4 text-neutral-400 transition group-open:rotate-180" /></summary><p className="mt-3 pr-6 text-sm leading-6 text-neutral-500">{answer}</p></details>)}
        </div>
      </div>
    </main>
  );
}
