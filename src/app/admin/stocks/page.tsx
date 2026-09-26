export const dynamic = "force-dynamic";
import { getProducts } from "@/services/product.service";
import EmptyState from "@/components/ui/EmptyState";
import { Product } from "@/types/product";

export default async function Page() {
  const products = await getProducts();
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">Manajemen Stok</h1><p className="text-sm text-muted-foreground">Pantau ketersediaan produk secara real-time.</p></div>
      {products.length === 0 ? <EmptyState title="Belum ada data stok" description="Produk akan muncul di sini setelah ditambahkan." /> : <div className="overflow-hidden rounded-2xl border bg-white"><table className="w-full text-left text-sm"><thead className="bg-muted/50"><tr><th className="p-4">Produk</th><th className="p-4">Jumlah Stok</th><th className="p-4">Status</th></tr></thead><tbody>{products.map((p: Product) => { const out=p.stock===0; const low=p.stock<=10&&!out; return <tr key={p.id} className="border-t"><td className="p-4 font-medium">{p.name}</td><td className="p-4">{p.stock}</td><td className="p-4"><span className={`rounded-full px-3 py-1 text-xs font-medium ${out?"bg-red-100 text-red-700":low?"bg-yellow-100 text-yellow-700":"bg-emerald-100 text-emerald-700"}`}>{out?"Out Of Stock":low?"Low Stock":"Available"}</span></td></tr>})}</tbody></table></div>}
    </div>
  );
}
