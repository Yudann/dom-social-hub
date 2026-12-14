import assert from "node:assert/strict";
const base = process.env.TEST_BASE_URL || "http://localhost:3000";
const cases = [
  ["GET", "/api/auth/me", 401],
  ["POST", "/api/auth/login", 410],
  ["GET", "/api/admin/users", 403],
  ["PATCH", "/api/admin/users", 403],
  ["POST", "/api/admin/stocks", 403],
  ["POST", "/api/admin/order-decisions", 403],
  [
    "PATCH",
    "/api/admin/products/00000000-0000-4000-8000-000000000000/active",
    403,
  ],
  ["PUT", "/api/admin/payment-settings", 403],
  ["POST", "/api/payments/manual-confirm", 403],
  ["DELETE", "/api/orders/00000000-0000-4000-8000-000000000000", 403],
  ["PATCH", "/api/orders/00000000-0000-4000-8000-000000000000/status", 401],
  ["POST", "/api/payments/xendit/checkout", 410],
  ["POST", "/api/payments/midtrans/notification", 401],
  ["GET", "/api/customer/order-events", 400],
  ["GET", "/admin/dashboard", 307],
  ["GET", "/admin/reconciliation", 307],
  ["GET", "/cashier/orders", 307],
  ["GET", "/kitchen", 307],
  ["GET", "/bar", 307],
  ["GET", "/auth/callback?error=access_denied", 307],
];
for (const [method, path, status] of cases) {
  const response = await fetch(base + path, {
    method,
    redirect: "manual",
    headers: {
      "Content-Type": "application/json",
      Cookie: "session=invalid-legacy-cookie",
    },
    body: method === "GET" ? undefined : "{}",
  });
  assert.equal(response.status, status, method + " " + path);
  if (status === 307)
    assert.match(
      response.headers.get("location"),
      /\/login\?error=(session|oauth)/,
    );
  console.log("PASS", method, path, status);
}
const pos = await fetch(base + "/api/orders", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    source: "cashier",
    customer_name: "Synthetic QA",
    items: [],
  }),
});
assert.equal(pos.status, 403);
console.log("PASS guest cannot create POS orders; no live order was created");
for (const path of [
  "/api/payments/midtrans/checkout",
  "/api/payments/midtrans/status",
]) {
  const response = await fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId: "not-a-uuid" }),
  });
  assert.equal(response.status, 404);
  console.log(
    "PASS invalid or unavailable order is 404, not a gateway outage",
    path,
  );
}
