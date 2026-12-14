import Link from "next/link";
import { pageHref } from "@/lib/list-navigation";

export default function ListPagination({
  path,
  params,
  page,
  total,
  size = 50,
}: {
  path: string;
  params: Record<string, string | undefined>;
  page: number;
  total: number;
  size?: number;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <nav
      aria-label="Halaman daftar"
      className="mt-4 flex flex-wrap items-center gap-4 text-sm"
    >
      <span>
        {page > pages
          ? "Halaman tidak tersedia"
          : `Halaman ${page} dari ${pages}`}{" "}
        · {total} hasil
      </span>
      {page > 1 && (
        <Link
          className="inline-flex min-h-11 items-center underline"
          href={pageHref(path, params, Math.min(page - 1, pages))}
        >
          Sebelumnya
        </Link>
      )}
      {page < pages && (
        <Link
          className="inline-flex min-h-11 items-center underline"
          href={pageHref(path, params, page + 1)}
        >
          Berikutnya
        </Link>
      )}
    </nav>
  );
}
