import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  midtransPaymentStatus,
  validGatewayAmount,
  verifyMidtransSignature,
} from "../src/lib/midtrans-status.ts";
import {
  reportPeriod,
  nextDate,
  summarizeOrders,
  wibDate,
  reportScope,
  reportPage,
  validateReportFilters,
} from "../src/lib/reporting.ts";
test("report scope defaults to operational and pagination rejects malformed input", () => {
  assert.equal(reportScope(), "operational");
  assert.equal(reportScope("test"), "test");
  assert.equal(reportScope("all"), "all");
  assert.throws(() => reportScope("guess-by-name"));
  assert.equal(reportPage(), 1);
  assert.equal(reportPage("201"), 201);
  for (const value of ["0", "-1", "1.2", "1e2", "1000001", "01"])
    assert.throws(() => reportPage(value));
  assert.doesNotThrow(() => validateReportFilters("customer", "midtrans"));
  assert.throws(() => validateReportFilters("browser-admin", "cash"));
  assert.throws(() => validateReportFilters("customer", "fake"));
});
import {
  addCartLine,
  changeCartLine,
  cartLineKey,
} from "../src/lib/cart-items.ts";
import {
  productMetadataSchema,
  productSchema,
} from "../src/validation/product.schema.ts";

test("catalogue metadata rejects stale inventory fields and accepts partial edits", () => {
  const patch = productMetadataSchema.parse({
    name: "  Kopi baru  ",
    stock: 100,
    status: "available",
    id: "untrusted",
  });
  assert.deepEqual(patch, { name: "Kopi baru" });
  assert.deepEqual(productMetadataSchema.parse({ price: 22000 }), {
    price: 22000,
  });
  assert.equal(productMetadataSchema.safeParse({ price: 1.5 }).success, false);
});

test("new product inventory is validated separately from metadata", () => {
  const product = {
    name: "Kopi",
    category_id: "30000000-0000-4000-8000-000000000001",
    price: 20000,
    stock: 5,
    station: "bar",
  };
  assert.equal(productSchema.safeParse(product).success, true);
  for (const stock of [-1, 1.5, null])
    assert.equal(productSchema.safeParse({ ...product, stock }).success, false);
  assert.equal(
    productSchema.safeParse({ ...product, station: null }).success,
    false,
  );
});
test("Midtrans notifications require exact SHA512 input, valid signature, and secret", () => {
  const body = {
    order_id: "DOM-QA",
    status_code: "200",
    gross_amount: "25000.00",
    transaction_status: "settlement",
  };
  const key = "synthetic-test-secret";
  body.signature_key = createHash("sha512")
    .update(body.order_id + body.status_code + body.gross_amount + key)
    .digest("hex");
  assert.equal(verifyMidtransSignature(body, key), true);
  assert.equal(
    verifyMidtransSignature({ ...body, gross_amount: "1.00" }, key),
    false,
  );
  assert.equal(
    verifyMidtransSignature({ ...body, signature_key: "x" }, key),
    false,
  );
  assert.equal(verifyMidtransSignature(body, undefined), false);
});
test("payment mapping guards fraud and terminal failures", () => {
  for (const status of ["settlement", "capture"])
    assert.equal(
      midtransPaymentStatus({
        transaction_status: status,
        fraud_status: "accept",
      }),
      "paid",
    );
  assert.equal(
    midtransPaymentStatus({
      transaction_status: "capture",
      fraud_status: "challenge",
    }),
    "pending",
  );
  assert.equal(
    midtransPaymentStatus({
      transaction_status: "settlement",
      fraud_status: "deny",
    }),
    "failed",
  );
  for (const status of ["deny", "expire", "failure", "cancel"])
    assert.equal(
      midtransPaymentStatus({ transaction_status: status }),
      "failed",
    );
  assert.equal(
    midtransPaymentStatus({ transaction_status: "authorize" }),
    "pending",
  );
});
test("gateway amount must be a whole rupiah exact match", () => {
  assert.equal(validGatewayAmount("25000.00", 25000), true);
  for (const value of ["25000.01", "25e3", "-25000", "25000 IDR", 25000, null])
    assert.equal(validGatewayAmount(value, 25000), false);
});
test("WIB date boundaries are inclusive and validate actual calendar dates", () => {
  assert.equal(wibDate("2026-12-09T17:00:00Z"), "2026-12-10");
  assert.equal(wibDate("2026-12-09T16:59:59Z"), "2026-12-09");
  assert.deepEqual(reportPeriod("2026-12-10", "2026-12-10"), {
    from: "2026-12-10",
    to: "2026-12-10",
    until: "2026-12-11",
  });
  assert.equal(nextDate("2026-12-31"), "2027-01-01");
  for (const args of [
    ["2026-02-30", "2026-03-01"],
    ["2026-12-11", "2026-12-10"],
    ["2026-13-01", "2026-13-01"],
  ])
    assert.throws(() => reportPeriod(...args));
});
test("revenue never counts completed unpaid orders; totals and best sellers reconcile", () => {
  const rows = [
    {
      created_at: "2026-12-10",
      status: "completed",
      payment_status: "pending",
      total_amount: 99000,
    },
    {
      created_at: "2026-12-10",
      status: "pending",
      payment_status: "paid",
      payment_method: "cash",
      total_amount: 25000,
      items: [{ product_name: "Kopi", quantity: 1, subtotal: 25000 }],
    },
    {
      created_at: "2026-12-10",
      status: "completed",
      payment_status: "paid",
      payment_method: "midtrans",
      total_amount: 50000,
      items: [{ product_name: "Kopi", quantity: 2, subtotal: 50000 }],
    },
  ];
  const stats = summarizeOrders(rows);
  assert.equal(stats.revenue, 75000);
  assert.equal(stats.paidOrders, 2);
  assert.equal(stats.unpaidOrders, 1);
  assert.equal(stats.operationalOrders, 1);
  assert.equal(
    Object.values(stats.methods).reduce((a, b) => a + b, 0),
    stats.revenue,
  );
  assert.equal(stats.bestSellers[0][1].quantity, 3);
});
test("cart keeps variants separate while sharing finite base stock", () => {
  const product = { id: "p", name: "Kopi", price: 20000, stock: 3 };
  const variant = {
    id: "v",
    name: "Besar",
    price_adjustment: 5000,
    active: true,
  };
  let lines = addCartLine([], product);
  lines = addCartLine(lines, product, variant);
  assert.equal(lines.length, 2);
  assert.equal(lines[1].price, 25000);
  lines = changeCartLine(lines, cartLineKey(lines[1]), 10);
  assert.equal(lines[1].quantity, 2);
  assert.equal(
    addCartLine(lines, product).reduce((sum, line) => sum + line.quantity, 0),
    3,
  );
  assert.equal(addCartLine([], { ...product, stock: 0 }).length, 0);
});

test("guest order ownership requires device proof; legacy UUID links remain compatible", async () => {
  const { canReadCustomerOrder } = await import("../src/lib/order-access.ts");
  assert.equal(
    canReadCustomerOrder(
      { source: "customer", customer_device_hash: "owner" },
      "owner",
      false,
    ),
    true,
  );
  assert.equal(
    canReadCustomerOrder(
      { source: "customer", customer_device_hash: "owner" },
      "other",
      false,
    ),
    false,
  );
  assert.equal(canReadCustomerOrder({ source: "cashier" }, null, false), false);
  assert.equal(
    canReadCustomerOrder(
      { source: "customer", customer_device_hash: null },
      null,
      false,
    ),
    true,
  );
  assert.equal(canReadCustomerOrder({ source: "cashier" }, null, true), true);
});

import {
  reuseUpload,
  matchesCreatedProduct,
} from "../src/lib/upload-recovery.ts";
import { listSearch, listPage, pageHref } from "../src/lib/list-navigation.ts";
test("upload retry reuses successful or in-flight receipt, failed upload can retry", async () => {
  const file = {};
  let calls = 0;
  const upload = async () => {
    calls++;
    return "https://example.test/new.webp";
  };
  const results = await Promise.all([
    reuseUpload(file, upload),
    reuseUpload(file, upload),
  ]);
  assert.equal(results[0], results[1]);
  assert.equal(await reuseUpload(file, upload), results[0]);
  assert.equal(calls, 1);
  const bad = {};
  await assert.rejects(
    reuseUpload(bad, async () => {
      throw new Error("failed");
    }),
  );
  assert.equal(await reuseUpload(bad, upload), results[0]);
  assert.equal(calls, 2);
});
test("list search removes PostgREST syntax and pagination preserves filters", () => {
  assert.equal(listSearch("Ada,role.eq.admin%_()"), "Adarole.eq.admin");
  assert.equal(listPage("-2"), 1);
  assert.equal(listPage("2"), 2);
  assert.equal(
    new URL(
      pageHref("/admin/stocks", { product: "id", from: "2026-12-14" }, 2),
      "http://localhost",
    ).searchParams.get("product"),
    "id",
  );
});

import { readListPage } from "../src/lib/read-list-page.ts";
test("out-of-range PostgREST page remains empty with accurate total; real errors retained", async () => {
  const calls = [];
  const result = await readListPage(async (from, to) => {
    calls.push([from, to]);
    return from
      ? { data: null, error: { code: "PGRST103" }, count: null }
      : { data: [{ id: 1 }], error: null, count: 3 };
  }, 99);
  assert.deepEqual(result, { data: [], error: null, count: 3 });
  assert.deepEqual(calls, [
    [4900, 4949],
    [0, 0],
  ]);
  const failed = await readListPage(
    async () => ({ data: null, error: { code: "42501" }, count: null }),
    1,
  );
  assert.equal(failed.error.code, "42501");
});

test("uncertain create recovery never silently accepts changed metadata or rewrites sold stock", () => {
  const expected = { name: "Tea", price: 10000, station: "bar", stock: 5 };
  const existing = {
    ...expected,
    stock: 2,
    image_url: "https://example.test/new.webp",
  };
  assert.equal(
    matchesCreatedProduct(existing, expected, existing.image_url),
    true,
  );
  assert.equal(
    matchesCreatedProduct(
      existing,
      { ...expected, name: "Changed" },
      existing.image_url,
    ),
    false,
  );
  assert.equal(
    matchesCreatedProduct(
      existing,
      expected,
      "https://example.test/another.webp",
    ),
    false,
  );
});
