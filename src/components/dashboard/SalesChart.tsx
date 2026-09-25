export default function SalesChart() {
  const data = [
    { day: "Sen", value: 35 },
    { day: "Sel", value: 60 },
    { day: "Rab", value: 45 },
    { day: "Kam", value: 80 },
    { day: "Jum", value: 55 },
  ];

  return (
    <div className="rounded-2xl border bg-white p-6">
      <h3 className="font-semibold">Grafik Penjualan</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Ringkasan transaksi mingguan
      </p>

      <div className="mt-6 flex h-48 items-end gap-3">
        {data.map((item) => (
          <div key={item.day} className="flex flex-1 flex-col items-center gap-2">
            <div
              className="w-full rounded-t-xl bg-primary/80"
              style={{ height: `${item.value}%` }}
            />
            <span className="text-xs">{item.day}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
