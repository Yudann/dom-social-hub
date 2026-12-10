export type Variant = {
  id: string;
  name: string;
  price_adjustment: number;
  active: boolean;
};
export type CartLine = {
  product_id: string;
  variant_id?: string | null;
  variant_name?: string | null;
  name: string;
  price: number;
  stock: number;
  quantity: number;
  image_url?: string | null;
};
export function cartLineKey(line: Pick<CartLine, "product_id" | "variant_id">) {
  return line.product_id + (line.variant_id ? ":" + line.variant_id : "");
}
export function addCartLine(
  lines: CartLine[],
  product: {
    id: string;
    name: string;
    price: number;
    stock: number;
    image_url?: string | null;
  },
  variant?: Variant,
) {
  if (product.stock <= 0 || (variant && !variant.active)) return lines;
  if (
    lines
      .filter((line) => line.product_id === product.id)
      .reduce((sum, line) => sum + line.quantity, 0) >= product.stock
  )
    return lines;
  const candidate: CartLine = {
    product_id: product.id,
    variant_id: variant?.id,
    variant_name: variant?.name,
    name: product.name,
    price: product.price + (variant?.price_adjustment ?? 0),
    stock: product.stock,
    quantity: 1,
    image_url: product.image_url,
  };
  const key = cartLineKey(candidate);
  return lines.some((line) => cartLineKey(line) === key)
    ? lines.map((line) =>
        cartLineKey(line) === key
          ? { ...line, quantity: line.quantity + 1 }
          : line,
      )
    : [...lines, candidate];
}
export function changeCartLine(lines: CartLine[], key: string, delta: number) {
  return lines.map((line) => {
    if (cartLineKey(line) !== key) return line;
    const other = lines
      .filter(
        (sibling) =>
          sibling.product_id === line.product_id &&
          cartLineKey(sibling) !== key,
      )
      .reduce((sum, sibling) => sum + sibling.quantity, 0);
    return {
      ...line,
      quantity: Math.max(
        1,
        Math.min(line.quantity + delta, line.stock - other),
      ),
    };
  });
}
