import assert from "node:assert/strict";

const base = process.env.MAINTENANCE_TEST_URL || "http://127.0.0.1:3188";
for (const [path, method] of [
  ["/", "GET"],
  ["/login", "GET"],
  ["/admin/users", "GET"],
  ["/api/orders", "POST"],
  ["/api/payments/midtrans/notification", "POST"],
  ["/api/payments/xendit/notification", "POST"],
]) {
  const response = await fetch(base + path, {
    method,
    redirect: "manual",
    ...(method === "POST"
      ? { body: "{}", headers: { "Content-Type": "application/json" } }
      : {}),
  });
  assert.equal(
    response.status,
    503,
    `${method} ${path} must stop during cutover`,
  );
  assert.equal(response.headers.get("retry-after"), "60");
  assert.match(response.headers.get("cache-control") || "", /no-store/);
}
const health = await fetch(base + "/api/health");
assert.ok([200, 503].includes(health.status));
assert.match(health.headers.get("content-type") || "", /application\/json/);
assert.equal(health.headers.get("retry-after"), null);
console.log(
  "PASS: storefront, staff, checkout and gateway writes stop during maintenance; health stays accessible",
);
