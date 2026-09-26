"use client";

type Table = {
  id: string;
  table_number: number;
  capacity?: number;
  status: string;
};

export default function TablePicker({
  tables,
  value,
  onChange,
}: {
  tables: Table[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {tables.map((table) => {
        const available = table.status === "available";

        return (
          <button
            key={table.id}
            type="button"
            disabled={!available}
            onClick={() => onChange(String(table.table_number))}
            className={`rounded-2xl border p-4 text-center transition ${
              value === String(table.table_number)
                ? "border-[#10D777] bg-[#10D777]/10"
                : available
                ? "bg-white hover:bg-neutral-50"
                : "cursor-not-allowed bg-neutral-200 text-neutral-400"
            }`}
          >
            <div className="text-2xl">🪑</div>
            <p className="mt-2 font-semibold">
              Meja {table.table_number}
            </p>
            <p className="text-xs">
              {available ? "Tersedia" : "Terisi"}
            </p>
          </button>
        );
      })}
    </div>
  );
}
