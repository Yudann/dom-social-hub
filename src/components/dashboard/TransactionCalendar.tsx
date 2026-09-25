"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

function toDateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

const DAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTH_LABELS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export default function TransactionCalendar({
  transactionDates,
  initialFrom,
  initialTo,
}: {
  transactionDates: string[];
  initialFrom?: string;
  initialTo?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const txSet = useMemo(() => new Set(transactionDates), [transactionDates]);

  const [viewDate, setViewDate] = useState(() =>
    initialFrom ? parseDateKey(initialFrom) : new Date(),
  );

  const from = initialFrom ? parseDateKey(initialFrom) : null;
  const to = initialTo ? parseDateKey(initialTo) : null;

  function updateParams(from?: string, to?: string) {
    const params = new URLSearchParams(searchParams.toString());

    if (from) params.set("from", from);
    else params.delete("from");

    if (to) params.set("to", to);
    else params.delete("to");

    router.push(`${pathname}?${params.toString()}`);
  }

  function handleDayClick(day: Date) {
    const key = toDateKey(day);

    // Belum ada seleksi, atau seleksi sebelumnya udah lengkap -> mulai baru
    if (!from || (from && to)) {
      updateParams(key, undefined);
      return;
    }

    // Udah ada "from", belum ada "to" -> tentukan range
    if (day < from) {
      updateParams(key, toDateKey(from));
    } else {
      updateParams(toDateKey(from), key);
    }
  }

  function clearFilter() {
    updateParams(undefined, undefined);
  }

  function goToday() {
    const today = new Date();
    setViewDate(today);
    updateParams(toDateKey(today), undefined);
  }

  // Bangun grid tanggal untuk bulan yang lagi ditampilkan
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const startOffset = firstDayOfMonth.getDay(); // 0 = Minggu
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (Date | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from(
      { length: daysInMonth },
      (_, i) => new Date(year, month, i + 1),
    ),
  ];

  const todayKey = toDateKey(new Date());

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6">
      {/* Header bulan */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold sm:text-lg">
          {MONTH_LABELS[month]} {year}
        </h2>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setViewDate(new Date(year, month - 1, 1))}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewDate(new Date(year, month + 1, 1))}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Hari */}
      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground sm:text-xs">
        {DAY_LABELS.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      {/* Grid tanggal */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (!day) return <div key={i} />;

          const key = toDateKey(day);
          const hasTx = txSet.has(key);
          const isToday = key === todayKey;

          const isFrom = from && key === toDateKey(from);
          const isTo = to && key === toDateKey(to);
          const inRange = from && to && day > from && day < to;

          return (
            <button
              key={i}
              onClick={() => handleDayClick(day)}
              className={`relative flex aspect-square items-center justify-center rounded-lg text-xs transition-colors sm:text-sm
                ${isFrom || isTo ? "bg-black text-white font-semibold" : ""}
                ${inRange ? "bg-neutral-200" : ""}
                ${!isFrom && !isTo && !inRange ? "hover:bg-neutral-100" : ""}
                ${isToday && !isFrom && !isTo ? "ring-1 ring-black/30" : ""}
              `}
            >
              {day.getDate()}
              {hasTx && (
                <span
                  className={`absolute bottom-1 h-1 w-1 rounded-full ${
                    isFrom || isTo ? "bg-white" : "bg-emerald-500"
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Info & aksi */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <p className="text-xs text-muted-foreground sm:text-sm">
          {from && to
            ? `${from.toLocaleDateString("id-ID")} - ${to.toLocaleDateString("id-ID")}`
            : from
              ? `${from.toLocaleDateString("id-ID")} (pilih tanggal akhir untuk rentang)`
              : "Pilih tanggal untuk lihat transaksi"}
        </p>

        <div className="flex gap-2">
          <button
            onClick={goToday}
            className="rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-medium hover:bg-neutral-200"
          >
            Hari ini
          </button>

          {(from || to) && (
            <button
              onClick={clearFilter}
              className="flex items-center gap-1 rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-medium hover:bg-neutral-200"
            >
              <X className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
