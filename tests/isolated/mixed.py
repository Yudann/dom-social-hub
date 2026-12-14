"""30 virtual users driving the application's real HTTP routes against local PG.

Auth identity and gateway responses are deterministic fixtures; all order/payment/
stock/report SQL is the real implementation served through native PostgREST.
"""
import collections
import concurrent.futures
import hashlib
import http.client
import json
import statistics
import threading
import time
import uuid
from pathlib import Path
from datetime import datetime, timedelta, timezone
from http.cookies import SimpleCookie
from urllib.parse import urlparse

from concurrency import assert_integrity
from sidecar import cookie


class Client:
    def __init__(self, config, metrics, role=None):
        self.config = config
        self.metrics = metrics
        self.cookies = SimpleCookie()
        if role:
            self.cookies.load(cookie(config, role))

    def request(self, label, path, method="GET", payload=None, expected=(200,)):
        assert path.startswith("/") and not path.startswith("//")
        target = urlparse(self.config["app_url"])
        assert target.hostname == "localhost"
        headers = {"Content-Type": "application/json", "Host": f"localhost:{target.port}"}
        if self.cookies:
            headers["Cookie"] = "; ".join(f"{key}={morsel.value}" for key, morsel in self.cookies.items())
        body = json.dumps(payload).encode() if payload is not None else None
        started = time.perf_counter()
        # Avoid Windows localhost IPv6 fallback skew; the app listens on IPv4 loopback.
        conn = http.client.HTTPConnection("127.0.0.1", target.port, timeout=40)
        status = 0
        try:
            conn.request(method, path, body, headers)
            response = conn.getresponse()
            status = response.status
            for name, value in response.getheaders():
                if name.lower() == "set-cookie":
                    self.cookies.load(value)
            raw = response.read()
            content_type = response.getheader("Content-Type", "")
            data = json.loads(raw) if "application/json" in content_type and raw else raw.decode("utf-8", errors="replace")
            assert status in expected, f"{label}: HTTP {status}; expected {expected}"
            return data
        finally:
            self.metrics.append({"operation": label, "ms": round((time.perf_counter() - started) * 1000, 2),
                                 "status": status, "expected": status in expected})
            conn.close()


def provider(config, path, payload=None):
    conn = http.client.HTTPConnection("127.0.0.1", config["proxy_port"], timeout=10)
    try:
        conn.request("POST" if payload else "GET", path, json.dumps(payload) if payload else None,
                     {"Content-Type": "application/json", "X-Isolated-Control": config["control_secret"]})
        response = conn.getresponse()
        data = json.loads(response.read())
        assert response.status == 200
        return data
    finally:
        conn.close()


def notify(client, transaction, config, label="webhook"):
    body = dict(transaction)
    body["signature_key"] = hashlib.sha512((body["order_id"] + body["status_code"] + body["gross_amount"] + config["signature_secret"]).encode()).hexdigest()
    return client.request(label, "/api/payments/midtrans/notification", "POST", body)


def run(db, config, users, rounds):
    metrics = []
    food = db.product("HTTP synthetic food", stock=100000, station="kitchen")
    drink = db.product("HTTP synthetic drink", stock=100000, station="bar")
    variant = db.row("insert into product_variants(product_id,name,price_adjustment) values(%s,'Synthetic large',2000) returning id", (drink,))["id"]
    fixtures = {"food": str(food), "drink": str(drink), "variant": str(variant)}
    # Warm compilation/data paths and assert real server-side staff identity checks.
    for role in ("admin", "cashier", "kitchen", "bar"):
        data = Client(config, metrics, role).request("identity-" + role, "/api/auth/me")
        assert data.get("role", data.get("user", {}).get("role")) == role, "Fixture session did not pass real app identity validation"
    guest = Client(config, metrics)
    guest.request("guest-identity-denied", "/api/auth/me", expected=(401,))
    guest.request("guest-manual-denied", "/api/payments/manual-confirm", "POST", {}, expected=(403,))
    guest.request("invalid-signature", "/api/payments/midtrans/notification", "POST", {}, expected=(401,))
    guest.request("menu-warmup", "/menu")
    admin_client = Client(config, metrics, "admin")
    cashier_client = Client(config, metrics, "cashier")
    guest.request("guest-decision-denied", "/api/admin/order-decisions", "POST", {}, expected=(403,))
    cashier_client.request("cashier-decision-denied", "/api/admin/order-decisions", "POST", {}, expected=(403,))
    guest.request("guest-active-denied", "/api/admin/products/" + str(food) + "/active", "PATCH", {"active": False}, expected=(403,))
    before_stock = db.row("select stock from products where id=%s", (food,))["stock"]
    admin_client.request("product-deactivate", "/api/admin/products/" + str(food) + "/active", "PATCH", {"active": False})
    html = admin_client.request("admin-inactive-catalogue", "/admin/products")
    assert "HTTP synthetic food" in html
    admin_client.request("product-reactivate", "/api/admin/products/" + str(food) + "/active", "PATCH", {"active": True})
    assert db.row("select stock from products where id=%s", (food,))["stock"] == before_stock
    settings = [{"code": code, "enabled": True, "customer_enabled": code in ("cash", "midtrans"), "instructions": "Synthetic instructions", "bank_name": "Synthetic Bank", "account_name": "QA synthetic", "account_number": "000123"} for code in ("cash", "transfer", "qris", "midtrans")]
    admin_client.request("manual-settings-save", "/api/admin/payment-settings", "PUT", settings)
    users_page = admin_client.request("users-page", "/api/admin/users?page=1&q=admin")
    assert users_page["total"] >= 1 and all("admin" in ((r.get("email") or "") + (r.get("name") or "")).lower() for r in users_page["rows"])
    assert admin_client.request("users-beyond-end", "/api/admin/users?page=999999")["rows"] == []
    for path in ("/admin/stocks?page=2", "/admin/reconciliation?state=all&page=2", "/admin/order-decisions", "/admin/orders?page=2", "/account/privacy"):
        admin_client.request("new-page-render", path)
    session = config["staff"]["kitchen"]["session"]
    previous_expiry = db.row("select not_after from auth.sessions where id=%s", (session,))["not_after"]
    db.row("update auth.sessions set not_after=now()-interval '1 second' where id=%s returning id", (session,))
    Client(config, metrics, "kitchen").request("expired-session-denied", "/api/auth/me", expected=(401,))
    db.row("update auth.sessions set not_after=%s where id=%s returning id", (previous_expiry, session))
    Client(config, metrics, "kitchen").request("restored-fixture-session", "/api/auth/me")
    warmup_requests = len(metrics)
    barrier = threading.Barrier(users)
    order_ids = []
    cases = collections.Counter()
    completed_flows = []
    lock = threading.Lock()

    def virtual_user(index):
        customer = Client(config, metrics)
        cashier = Client(config, metrics, "cashier")
        kitchen = Client(config, metrics, "kitchen")
        bar = Client(config, metrics, "bar")
        admin = Client(config, metrics, "admin")
        stranger = Client(config, metrics)
        barrier.wait(timeout=30)
        for iteration in range(rounds):
            flow_started = time.perf_counter()
            mode = (index + iteration) % 5
            client = cashier if mode == 1 else customer
            method = "midtrans" if mode in (2, 3) else "cash"
            key = str(uuid.uuid4())
            payload = {"request_key": key, "customer_name": "Synthetic mixed load", "source": "cashier" if mode == 1 else "customer",
                       "payment_method": method, "pager_number": 100 + index if mode == 1 else None, "table_number": "1",
                       "total_amount": 1, "payment_status": "paid", "is_test": True,
                       "items": [{"product_id": fixtures["food"], "quantity": 1, "price": 1},
                                 {"product_id": fixtures["drink"], "variant_id": fixtures["variant"], "quantity": 1, "price": 1}]}
            order = client.request("checkout-pos" if mode == 1 else "checkout-customer", "/api/orders", "POST", payload, expected=(201,))
            assert order["total_amount"] == 22000 and order["payment_status"] == "pending", "Client controlled amount/paid"
            order_id = order["id"]
            with lock:
                order_ids.append(order_id)
                cases[str(mode)] += 1
            if mode == 4:
                replay = client.request("checkout-replay", "/api/orders", "POST", payload, expected=(201,))
                assert replay["id"] == order_id
                cashier.request("cancel-cash", "/api/orders/" + order_id + "/status", "PATCH", {"status": "cancelled"})
                cashier.request("confirm-cancelled-denied", "/api/payments/manual-confirm", "POST", {"orderId": order_id, "method": "cash", "cashReceived": 25000}, expected=(409,))
            elif mode in (2, 3):
                result = client.request("snap-token", "/api/payments/midtrans/checkout", "POST", {"orderId": order_id})
                assert result.get("token", "").startswith("synthetic-"), "Not a local gateway response"
                same = client.request("snap-token-reuse", "/api/payments/midtrans/checkout", "POST", {"orderId": order_id})
                assert same["token"] == result["token"], "Second active session"
                client.request("provider-pending", "/api/payments/midtrans/status", "POST", {"orderId": order_id})
                reference = "DOM-" + order_id.replace("-", "")
                state = provider(config, "/__control/status", {"order_id": reference, "status": "settlement" if mode == 2 else "expire"})
                if (index + iteration) % 2:
                    client.request("verify-before-webhook", "/api/payments/midtrans/status", "POST", {"orderId": order_id})
                notify(guest, state, config)
                notify(guest, state, config, "webhook-replay")
                client.request("verify-after-webhook", "/api/payments/midtrans/status", "POST", {"orderId": order_id})
            else:
                cashier.request("manual-payment", "/api/payments/manual-confirm", "POST", {"orderId": order_id, "method": "cash", "cashReceived": 25000})
                cashier.request("manual-duplicate-denied", "/api/payments/manual-confirm", "POST", {"orderId": order_id, "method": "cash", "cashReceived": 25000}, expected=(409,))
            if mode in (0, 1, 2):
                kitchen.request("station-processing", "/api/orders/" + order_id + "/status", "PATCH", {"status": "processing"})
                bar.request("station-ready", "/api/orders/" + order_id + "/status", "PATCH", {"status": "ready"})
                cashier.request("station-completed", "/api/orders/" + order_id + "/status", "PATCH", {"status": "completed"})
            owner = client.request("tracking-read", "/api/customer/orders", "POST", {"ids": [order_id]})
            assert len(owner) == 1, "Owner/staff cannot read order"
            expected_status = "failed" if mode == 3 else "pending" if mode == 4 else "paid"
            assert owner[0]["payment_status"] == expected_status
            if mode != 1:
                assert stranger.request("device-isolation", "/api/customer/orders", "POST", {"ids": [order_id]}) == [], "Other device read the order"
            if index % 5 == 0:
                date = datetime.now(timezone(timedelta(hours=7))).strftime("%Y-%m-%d")
                admin.request("report-html", f"/admin/reports?from={date}&to={date}&scope=all")
                cashier.request("cashier-list-html", f"/cashier/orders?from={date}&to={date}&scope=all")
            customer.request("menu-read", "/menu")
            with lock:
                completed_flows.append(round((time.perf_counter() - flow_started) * 1000, 2))
                if len(completed_flows) % 30 == 0:
                    print(f"Mixed HTTP flows completed: {len(completed_flows)}/{users * rounds}", flush=True)
        return {"user": index, "completed_flows": rounds}

    started = time.perf_counter()
    errors = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=users) as pool:
        futures = {pool.submit(virtual_user, index): index for index in range(users)}
        completions = []
        for future in concurrent.futures.as_completed(futures):
            try:
                completions.append(future.result())
            except Exception as error:
                errors.append({"user": futures[future], "type": type(error).__name__, "message": str(error)[:250]})
    elapsed = time.perf_counter() - started
    Path(config["run_dir"], "mixed-progress.json").write_text(json.dumps({"completed_users": len(completions), "completed_flows": len(completed_flows), "errors": errors, "metrics": metrics}, indent=2), encoding="utf-8")
    assert not errors, f"Mixed flow failures: {len(errors)}; inspect retained mixed-progress.json"
    assert len(set(order_ids)) == users * rounds
    integrity = assert_integrity(db)
    expected_used = sum(cases[str(mode)] for mode in (0, 1, 2))
    for product in (food, drink):
        assert db.row("select stock from products where id=%s", (product,))["stock"] == 100000 - expected_used
    state = db.row("""select count(*)::int total,
      count(*) filter(where status='completed' and payment_status='paid')::int completed,
      count(*) filter(where status='cancelled')::int cancelled,
      count(*) filter(where payment_method='midtrans' and not is_test)::int unmarked_sandbox
      from orders where id=any(%s)""", ([uuid.UUID(value) for value in order_ids],))
    assert state["total"] == users * rounds and state["completed"] == expected_used
    assert state["cancelled"] == cases["3"] + cases["4"] and state["unmarked_sandbox"] == 0
    cash_order = db.row("select id from orders where id=any(%s) and payment_method='cash' and payment_status='paid' limit 1", ([uuid.UUID(value) for value in order_ids],))["id"]
    key = str(uuid.uuid4())
    decision = {"orderId": str(cash_order), "requestKey": key, "action": "classify_test", "reason": "Synthetic isolated QA classification", "reference": "SYNTHETIC"}
    first_decision = admin_client.request("decision-save", "/api/admin/order-decisions", "POST", decision)
    assert admin_client.request("decision-replay", "/api/admin/order-decisions", "POST", decision) == first_decision
    assert db.row("select count(*)::int n from dom_order_decisions where request_key=%s", (key,))["n"] == 1
    assert db.row("select is_test from orders where id=%s", (cash_order,))["is_test"]
    decision.update(requestKey=str(uuid.uuid4()), action="classify_operational")
    admin_client.request("decision-restore-classification", "/api/admin/order-decisions", "POST", decision)
    assert_integrity(db)
    summaries = {}
    for label in sorted({m["operation"] for m in metrics}):
        samples = [m for m in metrics if m["operation"] == label]
        times = sorted(m["ms"] for m in samples)
        summaries[label] = {"requests": len(samples), "unexpected_errors": sum(not m["expected"] for m in samples),
                            "p50_ms": round(statistics.median(times), 2), "p95_ms": times[max(0, int(len(times) * .95 + .9999) - 1)], "max_ms": times[-1]}
    assert all(s["unexpected_errors"] == 0 for s in summaries.values())
    gateway = provider(config, "/__control/metrics")
    assert gateway["snap_creates"] == cases["2"] + cases["3"], "Gateway session duplication"
    assert gateway["fixture_errors"] == 0, "Fixture service errors occurred"
    ordered_flows = sorted(completed_flows)
    return {"virtual_users": users, "rounds_each": rounds, "flows": len(order_ids), "completed_users": len(completions),
            "flow_duration_ms": {"p50": round(statistics.median(ordered_flows), 2), "p95": ordered_flows[max(0, int(len(ordered_flows) * .95 + .9999) - 1)], "max": ordered_flows[-1]},
            "elapsed_seconds": round(elapsed, 3), "requests": len(metrics), "warmup_requests": warmup_requests,
            "measured_requests": len(metrics) - warmup_requests, "requests_per_second": round((len(metrics) - warmup_requests) / elapsed, 2),
            "modes": dict(cases), "database_final": state, "integrity": integrity, "operations": summaries, "fixture_service_counts": gateway,
            "limitations": ["Synthetic local Auth, no Google OAuth", "Gateway fixture, no Midtrans service/network latency", "No Supabase Realtime/Storage service", "HTTP clients, not browser rendering", "Local machine is not Vercel capacity/SLA"]}
