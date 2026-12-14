export default function OrderListFilters({
  params,
}: {
  params: { q?: string; status?: string; payment?: string };
}) {
  return (
    <div className="flex flex-wrap gap-3">
      <label className="text-sm">
        Nomor / pelanggan / meja
        <input
          name="q"
          defaultValue={params.q}
          maxLength={80}
          className="mt-1 block min-h-11 rounded-xl border px-3"
        />
      </label>
      <label className="text-sm">
        Pengerjaan
        <select
          name="status"
          defaultValue={params.status || ""}
          className="mt-1 block min-h-11 rounded-xl border px-3"
        >
          <option value="">Semua status</option>
          {["pending", "processing", "ready", "completed", "cancelled"].map(
            (s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ),
          )}
        </select>
      </label>
      <label className="text-sm">
        Pembayaran
        <select
          name="payment"
          defaultValue={params.payment || ""}
          className="mt-1 block min-h-11 rounded-xl border px-3"
        >
          <option value="">Semua pembayaran</option>
          {["pending", "paid", "failed"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
