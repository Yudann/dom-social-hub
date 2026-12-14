// Keep a successful upload attached to the same File during a form retry.
// A failed DB write must never delete an asset: its commit result may be unknown.
const receipts = new WeakMap<object, Promise<string>>();
export function reuseUpload(file: object, upload: () => Promise<string>) {
  const existing = receipts.get(file);
  if (existing) return existing;
  const pending = upload().catch((error) => {
    receipts.delete(file);
    throw error;
  });
  receipts.set(file, pending);
  return pending;
}

export function matchesCreatedProduct(
  existing: Record<string, unknown>,
  expected: Record<string, unknown>,
  imageUrl: string | null,
) {
  return (
    ["name", "category_id", "price", "station", "description"].every(
      (field) =>
        expected[field] === undefined || existing[field] === expected[field],
    ) && existing.image_url === imageUrl
  );
}
