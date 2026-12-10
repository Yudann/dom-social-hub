import ReportView from "@/components/dashboard/ReportView";
export const dynamic = "force-dynamic";
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; scope?: string; page?: string }>;
}) {
  return (
    <ReportView {...await searchParams} title="Dashboard Dom Social Hub" />
  );
}
