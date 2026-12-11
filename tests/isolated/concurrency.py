"""Actual PostgreSQL backends, committed transactions and observed lock waits."""
import concurrent.futures
import hashlib
import threading
import time
import uuid

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb


class Database:
    def __init__(self, config):
        self.config = config

    def connect(self, application="dom-isolated", service=False):
        c = psycopg.connect(self.config["dsn"], autocommit=True, row_factory=dict_row, application_name=application,
                            options="-c statement_timeout=20000 -c lock_timeout=15000")
        marker = c.execute("select run_id::text,kind from dom_isolated_environment").fetchone()
        if marker != {"run_id": self.config["run_id"], "kind": "synthetic-local-only"}:
            c.close()
            raise PermissionError("Wrong database marker")
        identity = c.execute("select current_database() db,host(inet_server_addr()) host").fetchone()
        if not identity["db"].startswith("dom_isolated_") or identity["host"] != "127.0.0.1":
            c.close()
            raise PermissionError("Nonisolated target refused")
        if service:
            c.execute("set role service_role")
        return c

    def row(self, sql, params=()):
        with self.connect() as c:
            return c.execute(sql, params).fetchone()

    def product(self, name, stock=100, station="bar"):
        return self.row("insert into products(category_id,name,price,stock,status,station) values(%s,%s,10000,%s,'available',%s) returning id",
                        (self.config["category"], name, stock, station))["id"]

    def order(self, c, items, method="cash", source="customer", pager=None, request=None, fingerprint=None, device=None):
        device = device or hashlib.sha256(str(uuid.uuid4()).encode()).hexdigest()
        actor = self.config["staff"]["cashier"]["id"] if source == "cashier" else None
        return c.execute("select create_dom_order(%s,%s,%s,null,%s,%s,%s,%s,%s,%s) value",
                         ("Synthetic isolated order", source, method, Jsonb(items), pager, device if source == "customer" else None,
                          actor, request, fingerprint)).fetchone()["value"]

    def race(self, name, n, operation, gate_sql=None, gate_params=()):
        barrier = threading.Barrier(n + 1)
        app = "dom-race-" + name
        def worker(index):
            with self.connect(app, service=True) as c:
                pid = c.execute("select pg_backend_pid() pid").fetchone()["pid"]
                barrier.wait(timeout=30)
                started = time.perf_counter()
                try:
                    value = operation(c, index)
                    return {"ok": True, "value": value, "pid": pid, "ms": round((time.perf_counter() - started) * 1000, 2)}
                except psycopg.Error as e:
                    return {"ok": False, "code": e.sqlstate, "message": e.diag.message_primary, "pid": pid,
                            "ms": round((time.perf_counter() - started) * 1000, 2)}
        with self.connect() as gate, concurrent.futures.ThreadPoolExecutor(max_workers=n) as pool:
            if gate_sql:
                gate.execute("begin")
                gate.execute(gate_sql, gate_params)
            futures = [pool.submit(worker, i) for i in range(n)]
            barrier.wait(timeout=30)
            observed = 0
            if gate_sql:
                for _ in range(60):
                    observed = max(observed, self.row("select count(*)::int n from pg_stat_activity where application_name=%s and wait_event_type='Lock'", (app,))["n"])
                    if observed >= n:
                        break
                    time.sleep(0.05)
                gate.execute("commit")
            rows = [f.result(timeout=40) for f in futures]
        assert len({r["pid"] for r in rows}) == n, "Not separate PostgreSQL sessions"
        if gate_sql:
            assert observed >= n // 2, "No convincing overlap/lock-wait evidence"
        return {"case": name, "clients": n, "distinct_backends": n, "observed_lock_waiters": observed,
                "successes": sum(r["ok"] for r in rows), "errors": sum(not r["ok"] for r in rows), "results": rows}


def run(db):
    reports = []
    # Repeat scarce-stock contention with fresh products; preserve every committed result.
    for iteration in range(3):
        product = db.product("Isolated scarce " + str(iteration), stock=5)
        result = db.race("scarce-" + str(iteration), 30,
                         lambda c, _: db.order(c, [{"product_id": str(product), "quantity": 1}]),
                         "select 1 from products where id=%s for update", (product,))
        assert result["successes"] == 5 and result["errors"] == 25, result
        assert all("Stok" in r["message"] for r in result["results"] if not r["ok"]), result
        state = db.row("select stock,(select count(*) from order_items where product_id=p.id) sold from products p where id=%s", (product,))
        assert state == {"stock": 0, "sold": 5}, state
        reports.append(result)

    product = db.product("Isolated shared variant stock", stock=5)
    variants = [db.row("insert into product_variants(product_id,name,price_adjustment) values(%s,%s,2000) returning id", (product, "Variant " + str(i)))["id"] for i in range(2)]
    result = db.race("shared-variant-stock", 30,
                     lambda c, i: db.order(c, [{"product_id": str(product), "variant_id": str(variants[i % 2]), "quantity": 1}]),
                     "select 1 from products where id=%s for update", (product,))
    assert result["successes"] == 5 and all("Stok" in r["message"] for r in result["results"] if not r["ok"])
    assert db.row("select stock from products where id=%s", (product,))["stock"] == 0
    reports.append(result)

    product = db.product("Isolated replay", stock=10)
    key = uuid.uuid4()
    device = hashlib.sha256(b"synthetic replay device").hexdigest()
    result = db.race("same-request", 30,
                     lambda c, _: db.order(c, [{"product_id": str(product), "quantity": 1}], request=key, fingerprint="same-payload", device=device),
                     "select pg_advisory_xact_lock(hashtextextended(%s,0))", (str(key),))
    assert result["successes"] == 30 and len({r["value"]["id"] for r in result["results"]}) == 1
    assert db.row("select stock from products where id=%s", (product,))["stock"] == 9
    reports.append(result)

    product = db.product("Isolated conflicting request", stock=10)
    key = uuid.uuid4()
    result = db.race("same-key-different-payload", 30,
                     lambda c, i: db.order(c, [{"product_id": str(product), "quantity": 1}], request=key, fingerprint="payload-" + str(i % 2), device=device),
                     "select pg_advisory_xact_lock(hashtextextended(%s,0))", (str(key),))
    assert result["successes"] == 15 and all("Kunci checkout" in r["message"] for r in result["results"] if not r["ok"])
    assert len({r["value"]["id"] for r in result["results"] if r["ok"]}) == 1
    assert db.row("select stock from products where id=%s", (product,))["stock"] == 9
    reports.append(result)

    a, b = db.product("Isolated inverse A"), db.product("Isolated inverse B")
    def inverse(c, index):
        pair = [a, b] if index % 2 else [b, a]
        return db.order(c, [{"product_id": str(p), "quantity": 1} for p in pair])
    result = db.race("inverse-product-order", 30, inverse,
                     "select 1 from products where id=any(%s) order by id for update", ([a, b],))
    assert result["successes"] == 30, result
    assert db.row("select min(stock) stock from products where id=any(%s)", ([a, b],))["stock"] == 70
    reports.append(result)

    # Multi-item failure must roll back every line, not just the unavailable product.
    empty = db.product("Isolated unavailable", stock=0)
    before = db.row("select stock from products where id=%s", (a,))["stock"]
    result = db.race("multi-item-rollback", 20,
                     lambda c, _: db.order(c, [{"product_id": str(a), "quantity": 1}, {"product_id": str(empty), "quantity": 1}]))
    assert result["successes"] == 0 and all("Stok" in r["message"] for r in result["results"])
    assert db.row("select stock from products where id=%s", (a,))["stock"] == before
    reports.append(result)

    product = db.product("Isolated pager", stock=10)
    result = db.race("same-active-pager", 20,
                     lambda c, _: db.order(c, [{"product_id": str(product), "quantity": 1}], source="cashier", pager=777))
    assert result["successes"] == 1 and all(r["code"] == "23505" for r in result["results"] if not r["ok"]), result
    assert db.row("select stock from products where id=%s", (product,))["stock"] == 9
    reports.append(result)

    product = db.product("Isolated gateway race", stock=1)
    with db.connect(service=True) as c:
        online = db.order(c, [{"product_id": str(product), "quantity": 1}], method="midtrans")
    result = db.race("single-gateway-reservation", 30, lambda c, _: c.execute("select reserve_dom_sandbox_payment(%s) value", (online["id"],)).fetchone()["value"])
    assert result["successes"] == 30 and sum(bool(r["value"]["reserved"]) for r in result["results"]) == 1
    reference = result["results"][0]["value"]["provider_order_id"]
    reports.append(result)
    def payment(c, index):
        paid = index % 2 == 0
        return c.execute("select apply_midtrans_status(%s,10000,%s,%s,'synthetic-tx','qris') value",
                         (reference, "paid" if paid else "failed", "settlement" if paid else "expire")).fetchone()["value"]
    result = db.race("paid-expiry-replay", 30, payment, "select 1 from orders where id=%s for update", (online["id"],))
    assert result["successes"] == 30, result
    state = db.row("select o.payment_status,o.status,o.stock_restored_at is not null restored,p.requires_review,x.stock from orders o join payments p on p.order_id=o.id cross join products x where o.id=%s and x.id=%s", (online["id"], product))
    assert state["payment_status"] == "paid"
    assert (state["stock"], state["requires_review"], state["status"]) == ((1, True, "cancelled") if state["restored"] else (0, False, "pending")), state
    result["final_state"] = state
    reports.append(result)

    for first in ("paid", "failed"):
        product = db.product("Isolated payment first " + first, stock=1)
        with db.connect(service=True) as c:
            online = db.order(c, [{"product_id": str(product), "quantity": 1}], method="midtrans")
            reserved = c.execute("select reserve_dom_sandbox_payment(%s) value", (online["id"],)).fetchone()["value"]
            reference = reserved["provider_order_id"]
            c.execute("select apply_midtrans_status(%s,10000,%s,%s,'synthetic-tx','qris')", (reference, first, "settlement" if first == "paid" else "expire"))
        result = db.race("replay-after-" + first, 30, payment)
        assert result["successes"] == 30
        state = db.row("select o.payment_status,o.status,p.requires_review,x.stock from orders o join payments p on p.order_id=o.id cross join products x where o.id=%s and x.id=%s", (online["id"], product))
        assert state == ({"payment_status": "paid", "status": "pending", "requires_review": False, "stock": 0} if first == "paid" else {"payment_status": "paid", "status": "cancelled", "requires_review": True, "stock": 1}), state
        result["final_state"] = state
        reports.append(result)

    product = db.product("Isolated manual confirm", stock=3)
    with db.connect(service=True) as c:
        cash = db.order(c, [{"product_id": str(product), "quantity": 1}])
    result = db.race("manual-confirm-once", 20, lambda c, _: c.execute("select confirm_manual_payment(%s,'cash',12000,%s)", (cash["id"], db.config["staff"]["cashier"]["id"])).fetchone())
    assert result["successes"] == 1 and all("sudah dibayar" in r["message"] for r in result["results"] if not r["ok"])
    assert db.row("select cash_received from payments where order_id=%s", (cash["id"],))["cash_received"] == 12000
    reports.append(result)

    product = db.product("Isolated stock adjustment", stock=5)
    result = db.race("adjust-nonnegative", 20, lambda c, _: c.execute("select adjust_product_stock(%s,-1,'Synthetic concurrent adjustment',%s)", (product, db.config["staff"]["admin"]["id"])).fetchone())
    assert result["successes"] == 5 and all(r["code"] == "23514" and "dom_product_stock_nonnegative" in r["message"] for r in result["results"] if not r["ok"]), result
    assert db.row("select stock from products where id=%s", (product,))["stock"] == 0
    reports.append(result)
    assert_integrity(db)
    return reports


def assert_integrity(db):
    state = db.row("""select
      (select count(*) from products where stock<0) negative,
      (select count(*) from (select order_id from payments group by order_id having count(*)<>1) x) duplicate_payments,
      (select count(*) from orders o where not exists(select 1 from payments p where p.order_id=o.id) or not exists(select 1 from order_items i where i.order_id=o.id)) partial_orders,
      (select count(*) from products p where p.stock<>(select coalesce(sum(case when m.type='in' then m.quantity else -m.quantity end),0) from stock_movements m where m.product_id=p.id)) ledger_mismatch,
      (select count(*) from orders o join payments p on p.order_id=o.id where p.payment_status is distinct from o.payment_status or p.amount<>o.total_amount) payment_mismatch,
      (select count(*) from orders o where total_amount<>(select sum(subtotal) from order_items i where i.order_id=o.id)) total_mismatch""")
    assert all(value == 0 for value in state.values()), state
    return state
