import Link from "next/link";
import { getSalesReport } from "@/lib/report-server";
import { reportPeriod, reportScope, reportPage } from "@/lib/reporting";
import ReportContent from "./ReportContent";
export default async function ReportView({
  from,
  to,
  title,
  scope: scopeInput,
  page: pageInput,
}: {
  from?: string;
  to?: string;
  title: string;
  scope?: string;
  page?: string;
}) {
  let period: ReturnType<typeof reportPeriod>;
  let scope: ReturnType<typeof reportScope>;
  let page: number;
  try {
    period = reportPeriod(from, to);
    scope = reportScope(scopeInput);
    page = reportPage(pageInput);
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
  let stats: Awaited<ReturnType<typeof getSalesReport>>["stats"];
  try {
    ({ stats } = await getSalesReport({ from: period.from, to: period.to, scope, page: String(page) }));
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
  return <ReportContent stats={stats} period={period} scope={scope} page={page} title={title} />;
}
