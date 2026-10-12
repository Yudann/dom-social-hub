import { Product } from "@/types/product";
import { Badge } from "@/components/ui/badge";
export default function ProductCard({product}:{product:Product}){return <div className="rounded-3xl border bg-white p-4 space-y-3"><div className="h-32 rounded-2xl bg-muted"/><h3 className="font-semibold">{product.name}</h3><p className="text-sm text-muted-foreground">{product.category?.name ?? "Uncategorized"}</p><p>Rp{product.price.toLocaleString('id-ID')}</p><Badge>{product.status}</Badge></div>}
