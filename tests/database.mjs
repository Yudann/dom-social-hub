import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { productMetadataSchema } from "../src/validation/product.schema.ts";
const db = new PGlite();
await db.exec(`
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create schema storage;
create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
create table auth.identities(user_id uuid references auth.users(id),provider text);
create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id),not_after timestamptz);
create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('session_id',current_setting('request.jwt.claim.sub',true)) $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid(),bucket_id text);
alter table storage.objects enable row level security;
grant select,insert,update,delete on storage.objects to anon,authenticated;
create table public.users(id uuid primary key default gen_random_uuid(),name text,email text,password text,role text);
create table public.customers(id uuid primary key default gen_random_uuid(),user_id uuid references public.users(id));
grant usage on schema public,auth,storage to anon,authenticated,service_role;
grant all on all tables in schema auth,storage to service_role;
alter default privileges in schema public grant all on tables to service_role;
`);
const baseline = [
  "001_product_module.sql",
  "order-migration.sql",
  "002_payment_integrity.sql",
  "004_hardy_operational_integrity.sql",
  "005_hardy_foreign_key_indexes.sql",
  "006_hardy_policy_cleanup.sql",
  "007_hardy_assign_product_stations.sql",
  "008_hardy_manage_restaurant_tables.sql",
  "20261019174301_payment_method_settings.sql",
  "20261029143000_xendit_gateway.sql",
  "20261029180000_payment_choice_cleanup.sql",
];
const upgrades = [
  "20261210013011_dom_auth_access.sql",
  "20261210021830_dom_staff_session_validation.sql",
  "20261210013030_dom_order_integrity.sql",
  "20261210013035_dom_midtrans_snap.sql",
];
const legacyOrderId = "40000000-0000-4000-8000-000000000001";
const legacyProductId = "40000000-0000-4000-8000-000000000002";
try {
  for (const name of [...baseline, ...upgrades]) {
    if (name === upgrades[0]) {
      // Exercise the upgrade with populated legacy tables, not only an empty schema.
      await db.exec(`
        insert into public.users(name,email,password,role) values('Legacy owner','legacy@example.test','retired-test-only','admin');
        insert into categories(id,name,slug) values('40000000-0000-4000-8000-000000000003','Legacy QA','legacy-qa');
        insert into products(id,category_id,name,price,stock,status,station)
          values('${legacyProductId}','40000000-0000-4000-8000-000000000003','Legacy tea',20000,0,'available','bar');
        insert into restaurant_tables(table_number) values(7);
        insert into orders(id,order_number,customer_name,status,total_amount,source,payment_status,payment_method,table_number)
          values('${legacyOrderId}','LEGACY-QA','Synthetic legacy customer','completed',20000,'customer','paid','xendit','7');
        insert into order_items(order_id,product_id,quantity,price,subtotal) values('${legacyOrderId}','${legacyProductId}',1,20000,20000);
        insert into payments(order_id,payment_method,payment_status,amount,provider,provider_order_id,provider_session_id)
          values('${legacyOrderId}','xendit','paid',20000,'xendit','LEGACY-QA-PAY','legacy-qa-session');
      `);
    }
    const sql = (
      await readFile(
        new URL("../supabase/migrations/" + name, import.meta.url),
        "utf8",
      )
    )
      .replace(/create extension if not exists "uuid-ossp";/gi, "")
      .replaceAll("uuid_generate_v4()", "gen_random_uuid()");
    await db.exec(sql);
    console.log("Migration OK:", name);
  }
  assert.equal(
    (await db.query("select count(*)::int n from profiles")).rows[0].n,
    0,
  );
  assert.deepEqual(
    (
      await db.query(
        "select payment_method,payment_status,table_number,customer_device_hash from orders where id=$1",
        [legacyOrderId],
      )
    ).rows[0],
    {
      payment_method: "xendit",
      payment_status: "paid",
      table_number: "7",
      customer_device_hash: null,
    },
  );
  assert.deepEqual(
    (
      await db.query(
        "select provider,provider_order_id,provider_session_id from payments where order_id=$1",
        [legacyOrderId],
      )
    ).rows[0],
    {
      provider: "xendit",
      provider_order_id: "LEGACY-QA-PAY",
      provider_session_id: "legacy-qa-session",
    },
  );
  assert.deepEqual(
    (
      await db.query(
        "select product_name,station,price from order_items where order_id=$1",
        [legacyOrderId],
      )
    ).rows[0],
    { product_name: "Legacy tea", station: "bar", price: 20000 },
  );
  assert.deepEqual(
    (
      await db.query("select stock,status from products where id=$1", [
        legacyProductId,
      ])
    ).rows[0],
    { stock: 0, status: "out_of_stock" },
  );
  assert.equal(
    (
      await db.query(
        "select count(*)::int n from stock_movements where product_id=$1",
        [legacyProductId],
      )
    ).rows[0].n,
    0,
  );
  console.log(
    "PASS: populated legacy orders, Xendit references and table context survive upgrade; labels reconcile without changing stock",
  );
  await assert.rejects(
    db.exec(
      await readFile(
        new URL(
          "../supabase/migrations/20261210020241_dom_access_cutover.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    ),
    /admin Google/,
  );
  await db.exec("rollback");
  console.log(
    "PASS: cutover refuses to lock out a project with no Google admin",
  );
  const admin = "10000000-0000-4000-8000-000000000001",
    cashier = "10000000-0000-4000-8000-000000000002",
    guest = "10000000-0000-4000-8000-000000000003";
  await db.query(
    "insert into auth.users(id,email) values ($1,'admin@example.test'),($2,'cashier@example.test'),($3,'guest@example.test')",
    [admin, cashier, guest],
  );
  await db.query(
    "insert into auth.identities(user_id,provider) values($1,'google'),($2,'google'),($3,'google')",
    [admin, cashier, guest],
  );
  await db.query(
    "insert into auth.sessions(id,user_id) values($1,$1),($2,$2),($3,$3)",
    [admin, cashier, guest],
  );
  assert.deepEqual(
    (await db.query("select role,active from profiles where id=$1", [guest]))
      .rows,
    [{ role: null, active: false }],
  );
  await db.query("update profiles set role='admin',active=true where id=$1", [
    admin,
  ]);
  await db.exec(
    await readFile(
      new URL(
        "../supabase/migrations/20261210020241_dom_access_cutover.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  console.log("Migration OK: dom_access_cutover with a verified Google admin");
  await db.exec(
    await readFile(
      new URL(
        "../supabase/migrations/20261210161932_dom_validate_constraints.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  assert.equal(
    (
      await db.query(
        "select count(*)::int n from pg_constraint where connamespace='public'::regnamespace and conname like 'dom_%' and not convalidated",
      )
    ).rows[0].n,
    0,
  );
  console.log(
    "PASS: historic rows satisfy all deferred Dom constraints after access cutover; validation complete",
  );
  await db.exec(
    await readFile(
      new URL(
        "../supabase/migrations/20261210224412_dom_reporting_test_orders.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  await db.exec(
    await readFile(
      new URL(
        "../supabase/migrations/20261210225427_dom_sandbox_payment_classification.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  await db.exec(
    await readFile(
      new URL(
        "../supabase/migrations/20261214091236_dom_admin_workflows.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  await db.exec(
    await readFile(
      new URL(
        "../supabase/migrations/20261214095000_dom_case_decisions.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  // More than the old 10,000-order cap, tied timestamps, cross-WIB-day boundary,
  // explicit QA marker and completed-but-unpaid. Entire fixture rolls back.
  await db.exec("begin");
  await db.exec(`insert into orders(order_number,created_at,status,payment_status,total_amount,source,payment_method)
    select 'REPORT-QA-'||n, '2030-01-01T17:00:00Z'::timestamptz,'completed','paid',10,'customer','cash'
    from generate_series(1,10005) n;
    insert into orders(order_number,created_at,status,payment_status,total_amount,source,payment_method,is_test) values
    ('REPORT-TEST','2030-01-01T17:00:00Z','completed','paid',10000,'customer','midtrans',true),
    ('REPORT-UNPAID','2030-01-01T17:00:00Z','completed','pending',999,'cashier','cash',false),
    ('REPORT-BEFORE','2030-01-01T16:59:59Z','completed','paid',99999,'customer','cash',false),
    ('REPORT-AFTER','2030-01-02T17:00:00Z','completed','paid',99999,'customer','cash',false);`);
  const report = async (scope, page = 1, actor = admin, source = null) =>
    (
      await db.query(
        "select dom_sales_report($1,'2030-01-02T00:00:00+07','2030-01-03T00:00:00+07',$2,$3,null,$4) result",
        [actor, scope, source, page],
      )
    ).rows[0].result;
  const op = await report("operational");
  assert.equal(op.totalOrders, 10006);
  assert.equal(op.paidOrders, 10005);
  assert.equal(op.revenue, 100050);
  assert.equal(op.orders.length, 50);
  const last = await report("operational", 201);
  assert.equal(last.orders.length, 6);
  assert.equal(last.revenue, op.revenue);
  assert.equal((await report("test")).revenue, 10000);
  assert.equal((await report("all")).revenue, 110050);
  assert.equal((await report("operational", 1, admin, "cashier")).revenue, 0);
  await db.exec("savepoint denied_actor");
  await assert.rejects(report("all", 1, guest), /Akses laporan/);
  await db.exec("rollback to savepoint denied_actor");
  await assert.rejects(report("invalid"), /Filter laporan/);
  await db.exec("rollback to savepoint denied_actor");
  await db.exec("set local role anon");
  await assert.rejects(report("all"), /permission denied/);
  await db.exec("rollback");
  await db.exec("begin; set local role authenticated");
  await assert.rejects(report("all"), /permission denied/);
  await db.exec("rollback");
  console.log(
    "PASS: report >10,000 orders, full aggregates, stable pages, WIB, QA exclusion, role and RPC grants",
  );
  await db.query("select manage_staff_access($1,$2,'cashier',true)", [
    admin,
    cashier,
  ]);
  await assert.rejects(
    db.query("select manage_staff_access($1,$1,'cashier',true)", [admin]),
    /sendiri/,
  );
  await assert.rejects(
    db.query("select manage_staff_access($1,$2,'admin',true)", [guest, guest]),
    /Admin/,
  );
  console.log(
    "PASS: default-deny profiles, admin staff access and self-lockout protection",
  );
  const category = (
    await db.query(
      "insert into categories(name,slug) values('Test','test') returning id",
    )
  ).rows[0].id;
  const product = (
    await db.query(
      "insert into products(category_id,name,price,stock,station) values($1,'Kopi',20000,4,'bar') returning id",
      [category],
    )
  ).rows[0].id;
  const variant = (
    await db.query(
      "insert into product_variants(product_id,name,price_adjustment) values($1,'Besar',5000) returning id",
      [product],
    )
  ).rows[0].id;
  await db.exec(
    "update payment_method_settings set enabled=true,customer_enabled=true where code in ('cash','midtrans')",
  );
  await db.exec("begin");
  const ledgerBeforeLifecycle = (
    await db.query(
      "select count(*)::int n from stock_movements where product_id=$1",
      [product],
    )
  ).rows[0].n;
  await db.query("select set_dom_product_active($1,false,$2)", [
    product,
    admin,
  ]);
  assert.equal(
    (await db.query("select status from products where id=$1", [product]))
      .rows[0].status,
    "inactive",
  );
  await db.query("select set_dom_product_active($1,true,$2)", [product, admin]);
  assert.deepEqual(
    (await db.query("select stock,status from products where id=$1", [product]))
      .rows[0],
    { stock: 4, status: "low_stock" },
  );
  assert.equal(
    (
      await db.query(
        "select count(*)::int n from stock_movements where product_id=$1",
        [product],
      )
    ).rows[0].n,
    ledgerBeforeLifecycle,
  );
  await db.exec("savepoint rejected_admin");
  await assert.rejects(
    db.query("select set_dom_product_active($1,true,$2)", [product, cashier]),
    /admin/,
  );
  await db.exec("rollback to savepoint rejected_admin");
  const settings = ["cash", "transfer", "qris", "midtrans"].map((code) => ({
    code,
    enabled: code !== "qris",
    customer_enabled: code === "cash",
    bank_name: "QA Bank",
    account_name: "QA Holder",
    account_number: "000123",
    instructions: "Instruksi sintetis",
  }));
  await db.query("select save_dom_payment_settings($1,$2)", [
    JSON.stringify(settings),
    admin,
  ]);
  assert.equal(
    (
      await db.query(
        "select account_number from payment_method_settings where code='transfer'",
      )
    ).rows[0].account_number,
    "000123",
  );
  await db.query("select save_dom_payment_settings($1,$2)", [
    JSON.stringify(
      settings.map(({ code, enabled, customer_enabled }) => ({
        code,
        enabled,
        customer_enabled,
      })),
    ),
    admin,
  ]);
  assert.equal(
    (
      await db.query(
        "select account_number from payment_method_settings where code='transfer'",
      )
    ).rows[0].account_number,
    "000123",
  );
  await db.exec("savepoint bad_bank");
  await assert.rejects(
    db.query("select save_dom_payment_settings($1,$2)", [
      JSON.stringify(settings.map((row) => ({ ...row, account_number: "" }))),
      admin,
    ]),
    /rekening/,
  );
  await db.exec("rollback to savepoint bad_bank");
  assert.equal(
    (
      await db.query(
        "select account_number from payment_method_settings where code='transfer'",
      )
    ).rows[0].account_number,
    "000123",
  );
  await db.exec("rollback");
  console.log(
    "PASS: product lifecycle preserves stock/ledger; manual settings atomic, legacy payload compatible and admin-only",
  );
  const makeOrder = async (
    items,
    method = "cash",
    source = "customer",
    pager = null,
  ) =>
    (
      await db.query(
        "select create_dom_order('QA',$1,$2,null,$3::jsonb,$4,$5,$6) value",
        [
          source,
          method,
          JSON.stringify(items),
          pager,
          "a".repeat(64),
          source === "cashier" ? cashier : null,
        ],
      )
    ).rows[0].value;
  const order = await makeOrder([
    { product_id: product, variant_id: variant, quantity: 2, price: 1 },
  ]);
  assert.equal(order.total_amount, 50000);
  assert.equal(
    (await db.query("select stock from products where id=$1", [product]))
      .rows[0].stock,
    2,
  );
  assert.equal(
    (
      await db.query(
        "select product_name,variant_name,price from order_items where order_id=$1",
        [order.id],
      )
    ).rows[0].price,
    25000,
  );
  await assert.rejects(
    makeOrder([{ product_id: product, quantity: 3 }]),
    /Stok/,
  );
  assert.equal(
    (
      await db.query("select count(*)::int n from orders where id<>$1", [
        legacyOrderId,
      ])
    ).rows[0].n,
    1,
  );
  await assert.rejects(
    db.query("select advance_dom_order($1,'processing',$2)", [
      order.id,
      cashier,
    ]),
    /belum dibayar/,
  );
  for (const received of [null, 49999]) {
    await assert.rejects(
      db.query("select confirm_manual_payment($1,'cash',$2,$3)", [
        order.id,
        received,
        cashier,
      ]),
      /Nominal tunai/,
    );
    assert.deepEqual(
      (
        await db.query(
          "select payment_status,cash_received,recorded_by from payments where order_id=$1",
          [order.id],
        )
      ).rows[0],
      { payment_status: "pending", cash_received: null, recorded_by: null },
    );
    assert.equal(
      (
        await db.query("select payment_status from orders where id=$1", [
          order.id,
        ])
      ).rows[0].payment_status,
      "pending",
    );
  }
  await db.query("select confirm_manual_payment($1,'cash',60000,$2)", [
    order.id,
    cashier,
  ]);
  assert.deepEqual(
    (
      await db.query(
        "select cash_received,recorded_by,amount from payments where order_id=$1",
        [order.id],
      )
    ).rows[0],
    { cash_received: 60000, recorded_by: cashier, amount: 50000 },
  );
  await assert.rejects(
    db.query("select confirm_manual_payment($1,'cash',50000,$2)", [
      order.id,
      cashier,
    ]),
    /sudah dibayar/,
  );
  await db.query("select advance_dom_order($1,'processing',$2)", [
    order.id,
    cashier,
  ]);
  await assert.rejects(
    db.query("select advance_dom_order($1,'completed',$2)", [
      order.id,
      cashier,
    ]),
    /tahap/,
  );
  console.log(
    "PASS: server prices, variant snapshots, stock rollback, paid-only workflow, insufficient cash rollback, tender/actor preserved, duplicate payment rejected",
  );
  const online = await makeOrder(
    [{ product_id: product, quantity: 1 }],
    "midtrans",
  );
  const reserve = (
    await db.query("select reserve_dom_sandbox_payment($1) value", [online.id])
  ).rows[0].value;
  assert.equal(reserve.reserved, true);
  assert.equal(
    (await db.query("select is_test from orders where id=$1", [online.id]))
      .rows[0].is_test,
    true,
  );
  for (const role of ["anon", "authenticated"])
    assert.equal(
      (
        await db.query(
          "select has_function_privilege($1,'public.reserve_dom_sandbox_payment(uuid)','EXECUTE') allowed",
          [role],
        )
      ).rows[0].allowed,
      false,
    );
  assert.equal(
    (await db.query("select reserve_midtrans_payment($1) value", [online.id]))
      .rows[0].value.reserved,
    false,
  );
  const apply = async (status, providerStatus, amount = 20000) =>
    db.query("select apply_midtrans_status($1,$2,$3,$4,'tx-qa','qris')", [
      reserve.provider_order_id,
      amount,
      status,
      providerStatus,
    ]);
  await assert.rejects(apply("paid", "settlement", 1), /Nominal/);
  await apply("failed", "expire");
  await apply("failed", "expire");
  assert.equal(
    (await db.query("select stock from products where id=$1", [product]))
      .rows[0].stock,
    2,
  );
  await apply("paid", "settlement");
  await apply("pending", "pending");
  await apply("failed", "expire");
  const verified = (
    await db.query(
      "select payment_status,requires_review from payments where order_id=$1",
      [online.id],
    )
  ).rows[0];
  assert.equal(verified.payment_status, "paid");
  assert.equal(verified.requires_review, true);
  assert.equal(
    (await db.query("select stock from products where id=$1", [product]))
      .rows[0].stock,
    2,
  );
  // Decisions are append-only and replay-safe; resolving a case never changes paid/stock.
  await db.exec("begin");
  const decisionStock = (
    await db.query("select stock from products where id=$1", [product])
  ).rows;
  const decide = (
    id,
    actor,
    action,
    key,
    reason = "Synthetic verified handling",
    reference = "QA-REFERENCE",
  ) =>
    db.query("select record_dom_order_decision($1,$2,$3,$4,$5,$6) id", [
      id,
      actor,
      action,
      reason,
      reference,
      key,
    ]);
  const decisionKey = "70000000-0000-4000-8000-000000000001";
  const firstDecision = (await decide(online.id, admin, "resolve", decisionKey))
    .rows[0].id;
  assert.equal(
    (await decide(online.id, admin, "resolve", decisionKey)).rows[0].id,
    firstDecision,
  );
  assert.equal(
    (await db.query("select count(*)::int n from dom_order_decisions")).rows[0]
      .n,
    1,
  );
  assert.deepEqual(
    (
      await db.query(
        "select payment_status,requires_review from payments where order_id=$1",
        [online.id],
      )
    ).rows[0],
    { payment_status: "paid", requires_review: false },
  );
  await decide(
    online.id,
    admin,
    "reopen",
    "70000000-0000-4000-8000-000000000002",
  );
  assert.equal(
    (
      await db.query("select requires_review from payments where order_id=$1", [
        online.id,
      ])
    ).rows[0].requires_review,
    true,
  );
  for (const [actor, action, key, reason, reference, pattern] of [
    [
      cashier,
      "note",
      "70000000-0000-4000-8000-000000000003",
      "Synthetic attempted access",
      "",
      /admin/,
    ],
    [
      admin,
      "resolve",
      decisionKey,
      "Changed decision payload",
      "QA-REFERENCE",
      /berbeda/,
    ],
    [
      admin,
      "classify_operational",
      "70000000-0000-4000-8000-000000000004",
      "Synthetic classification",
      "",
      /sandbox/,
    ],
    [
      admin,
      "resolve",
      "70000000-0000-4000-8000-000000000005",
      "Synthetic handling",
      "",
      /referensi/,
    ],
  ]) {
    await db.exec("savepoint denied_decision");
    await assert.rejects(
      decide(online.id, actor, action, key, reason, reference),
      pattern,
    );
    await db.exec("rollback to denied_decision");
  }
  await decide(
    order.id,
    admin,
    "classify_test",
    "70000000-0000-4000-8000-000000000006",
  );
  assert.equal(
    (await db.query("select is_test from orders where id=$1", [order.id]))
      .rows[0].is_test,
    true,
  );
  await decide(
    order.id,
    admin,
    "classify_operational",
    "70000000-0000-4000-8000-000000000007",
  );
  assert.equal(
    (await db.query("select is_test from orders where id=$1", [order.id]))
      .rows[0].is_test,
    false,
  );
  assert.deepEqual(
    (await db.query("select stock from products where id=$1", [product])).rows,
    decisionStock,
  );
  assert.equal(
    (
      await db.query(
        "select has_table_privilege('service_role','dom_order_decisions','UPDATE') n",
      )
    ).rows[0].n,
    false,
  );
  assert.equal(
    (
      await db.query(
        "select has_function_privilege('authenticated','record_dom_order_decision(uuid,uuid,text,text,text,uuid)','EXECUTE') n",
      )
    ).rows[0].n,
    false,
  );
  await db.exec("rollback");
  console.log(
    "PASS: case resolve/reopen, cash QA classification, audit replay, role/grants and sandbox classification protection; stock and paid unchanged",
  );
  console.log(
    "PASS: single gateway reservation, amount mismatch rejected, expiry idempotent, late paid retained and flagged, no downgrade",
  );
  const pos = await makeOrder(
    [{ product_id: product, quantity: 1 }],
    "pending",
    "cashier",
    12,
  );
  await assert.rejects(
    makeOrder([{ product_id: product, quantity: 1 }], "pending", "cashier", 12),
    /duplicate key/,
  );
  await db.query("select delete_pending_order($1)", [pos.id]);
  await assert.rejects(
    db.query("select delete_pending_order($1)", [pos.id]),
    /ditemukan/,
  );
  assert.equal(
    (await db.query("select stock from products where id=$1", [product]))
      .rows[0].stock,
    2,
  );
  await assert.rejects(
    db.query("select adjust_product_stock($1,-10,'QA stock',$2)", [
      product,
      admin,
    ]),
    /negatif|constraint/,
  );
  await db.query("select adjust_product_stock($1,3,'QA masuk',$2)", [
    product,
    admin,
  ]);
  assert.equal(
    (await db.query("select stock from products where id=$1", [product]))
      .rows[0].stock,
    5,
  );
  const requestKey = "20000000-0000-4000-8000-000000000001";
  const requestArgs = [
    JSON.stringify([{ product_id: product, quantity: 1 }]),
    "a".repeat(64),
    requestKey,
    "synthetic-fingerprint",
  ];
  const checkoutSql =
    "select create_dom_order('QA','customer','cash',null,$1::jsonb,null,$2,null,$3,$4) value";
  const first = (await db.query(checkoutSql, requestArgs)).rows[0].value;
  const stockAfterFirst = (
    await db.query("select stock from products where id=$1", [product])
  ).rows[0].stock;
  const replay = (await db.query(checkoutSql, requestArgs)).rows[0].value;
  assert.equal(first.id, replay.id);
  assert.equal(
    (await db.query("select stock from products where id=$1", [product]))
      .rows[0].stock,
    stockAfterFirst,
  );
  await assert.rejects(
    db.query(checkoutSql, [...requestArgs.slice(0, 3), "different"]),
    /Kunci checkout/,
  );
  await db.query("select delete_pending_order($1)", [first.id]);
  console.log(
    "PASS: checkout replay returns same order, stock deducted once, changed payload rejected",
  );
  console.log(
    "PASS: pager exclusivity, safe deletion restores once, adjustment rejects negative balance",
  );
  // Exercise actual Postgres grants and RLS with separate roles.
  await db.exec("set role anon");
  await assert.rejects(db.query("select * from orders"), /permission denied/);
  await assert.rejects(
    db.query("update products set price=1"),
    /permission denied/,
  );
  await assert.rejects(
    db.query(
      "select create_dom_order('QA','customer','cash',null,'[]',null,null)",
    ),
    /permission denied/,
  );
  await assert.rejects(
    db.query("insert into storage.objects(bucket_id) values('product-images')"),
    /row-level security/,
  );
  await db.exec("reset role; set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
    guest,
  ]);
  assert.equal(
    (await db.query("select count(*)::int n from orders")).rows[0].n,
    0,
  );
  assert.equal(
    (await db.query("select count(*)::int n from profiles")).rows[0].n,
    1,
  );
  await assert.rejects(
    db.query("update profiles set role='admin'"),
    /permission denied/,
  );
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
    cashier,
  ]);
  assert.equal(
    (
      await db.query(
        "update product_variants set price_adjustment=0 where id=$1 returning id",
        [variant],
      )
    ).rows.length,
    0,
  );
  assert.equal(
    (await db.query("update products set price=1 returning id")).rows.length,
    0,
  );
  await assert.rejects(
    db.query("insert into storage.objects(bucket_id) values('product-images')"),
    /row-level security/,
  );
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
    admin,
  ]);
  const oldSnapshot = (
    await db.query(
      "select product_name,variant_name,price,subtotal from order_items where order_id=$1",
      [order.id],
    )
  ).rows[0];
  const stockBeforeVariant = (
    await db.query("select stock from products where id=$1", [product])
  ).rows[0].stock;
  assert.equal(
    (
      await db.query(
        "update product_variants set name='Ukuran besar baru',price_adjustment=7000 where id=$1 returning id",
        [variant],
      )
    ).rows.length,
    1,
  );
  assert.deepEqual(
    (
      await db.query(
        "select product_name,variant_name,price,subtotal from order_items where order_id=$1",
        [order.id],
      )
    ).rows[0],
    oldSnapshot,
  );
  assert.equal(
    (await db.query("select stock from products where id=$1", [product]))
      .rows[0].stock,
    stockBeforeVariant,
  );
  await assert.rejects(
    db.query("update product_variants set price_adjustment=-1 where id=$1", [
      variant,
    ]),
    /constraint/,
  );
  await db.query("update product_variants set active=false where id=$1", [
    variant,
  ]);
  await db.exec("reset role");
  await assert.rejects(
    makeOrder([{ product_id: product, variant_id: variant, quantity: 1 }]),
    /Varian/,
  );
  assert.equal(
    (await db.query("select stock from products where id=$1", [product]))
      .rows[0].stock,
    stockBeforeVariant,
  );
  await db.exec("set role authenticated");
  await db.query("update product_variants set active=true where id=$1", [
    variant,
  ]);
  console.log(
    "PASS: cashier variant edits denied; admin rename/reprice and deactivate preserve sale snapshots and stock; inactive checkout rejected",
  );
  assert.equal(
    (
      await db.query(
        "insert into storage.objects(bucket_id) values('product-images') returning id",
      )
    ).rows.length,
    1,
  );
  const managed = (
    await db.query(
      "insert into categories(name,slug) values('QA managed','qa-managed') returning id",
    )
  ).rows[0].id;
  assert.equal(
    (
      await db.query(
        "update categories set name='QA updated' where id=$1 returning name",
        [managed],
      )
    ).rows[0].name,
    "QA updated",
  );
  await db.query("delete from categories where id=$1", [managed]);
  const beforeMetadata = (
    await db.query("select * from products where id=$1", [product])
  ).rows[0];
  const beforeLedger = (
    await db.query(
      "select count(*)::int n from stock_movements where product_id=$1",
      [product],
    )
  ).rows[0].n;
  const metadata = productMetadataSchema.parse({
    ...beforeMetadata,
    name: "Kopi setelah edit",
    stock: 100,
    status: "available",
  });
  const fields = Object.entries(metadata);
  await db.query(
    `update products set ${fields.map(([key], index) => `"${key}"=$${index + 1}`).join(",")} where id=$${fields.length + 1}`,
    [...fields.map(([, value]) => value), product],
  );
  const afterMetadata = (
    await db.query("select stock,status from products where id=$1", [product])
  ).rows[0];
  assert.deepEqual(afterMetadata, {
    stock: beforeMetadata.stock,
    status: beforeMetadata.status,
  });
  assert.equal(
    (
      await db.query(
        "select count(*)::int n from stock_movements where product_id=$1",
        [product],
      )
    ).rows[0].n,
    beforeLedger,
  );
  assert.equal(
    (
      await db.query("select product_name from order_items where order_id=$1", [
        order.id,
      ])
    ).rows[0].product_name,
    "Kopi",
  );
  console.log(
    "PASS: stale catalogue form cannot restore stock or rewrite inventory status, ledger and sale snapshots",
  );
  await assert.rejects(
    db.query("insert into categories(name,slug) values('   ','qa-empty')"),
    /constraint/,
  );
  await db.exec("reset role");
  console.log(
    "PASS: anonymous cannot enumerate orders, mutate products or call privileged RPC; unassigned user cannot self-promote",
  );
  await db.query("delete from auth.sessions where user_id=$1", [cashier]);
  await db.exec("set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
    cashier,
  ]);
  assert.equal(
    (await db.query("select private.staff_role() role")).rows[0].role,
    null,
  );
  assert.equal(
    (await db.query("select count(*)::int n from orders")).rows[0].n,
    0,
  );
  await assert.rejects(
    db.query("select staff_session_active($1,$1)", [cashier]),
    /permission denied/,
  );
  await db.exec("reset role");
  console.log(
    "PASS: revoked staff session loses RLS access even with stale JWT claims",
  );
  const seed = await readFile(
    new URL("../supabase/seed/product_seed.sql", import.meta.url),
    "utf8",
  );
  await db.exec(seed);
  await db.exec(seed);
  assert.equal(
    (
      await db.query(
        "select count(*)::int n from products where name like 'Contoh · %'",
      )
    ).rows[0].n,
    20,
  );
  assert.equal(
    (await db.query("select count(*)::int n from restaurant_tables")).rows[0].n,
    20,
  );
  console.log("PASS: synthetic seed repeatable; 20 menu and 20 unique tables");
  console.log(
    "DATABASE TESTS PASSED (isolated PostgreSQL; not external OAuth/payment/Realtime proof)",
  );
} finally {
  await db.close();
}
