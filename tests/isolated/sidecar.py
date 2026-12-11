"""Loopback Auth fixture, real PostgREST proxy and deterministic gateway fixture.

No production credential, user, network target, OAuth or provider call is used.
"""
import base64
import hashlib
import hmac
import http.client
import json
import threading
import time
import sys
import traceback
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse
from pathlib import Path


def b64(data):
    return base64.urlsafe_b64encode(data).decode().rstrip("=")


def token(config, payload):
    head = b64(json.dumps({"alg": "HS256", "typ": "JWT"}).encode())
    body = b64(json.dumps(payload).encode())
    signature = b64(hmac.new(config["jwt_secret"].encode(), (head + "." + body).encode(), hashlib.sha256).digest())
    return head + "." + body + "." + signature


def claims(config, value):
    try:
        head, body, signature = value.split(".")
        expected = b64(hmac.new(config["jwt_secret"].encode(), (head + "." + body).encode(), hashlib.sha256).digest())
        if not hmac.compare_digest(signature, expected):
            return None
        data = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))
        return data if data.get("exp", 0) > time.time() else None
    except (ValueError, TypeError):
        return None


def auth_user(config, role):
    identity = config["staff"][role]
    uid = identity["id"]
    return {"id": uid, "aud": "authenticated", "role": "authenticated", "email": role + "@isolated.example.test",
            "app_metadata": {"provider": "google", "providers": ["google"]}, "user_metadata": {},
            "created_at": "2026-01-01T00:00:00Z",
            "identities": [{"id": uid, "identity_id": uid, "user_id": uid, "provider": "google", "identity_data": {"sub": uid}}]}


def cookie(config, role):
    user = auth_user(config, role)
    payload = {"sub": user["id"], "role": "authenticated", "aud": "authenticated", "iss": config["supabase_url"] + "/auth/v1",
               "session_id": config["staff"][role]["session"], "iat": int(time.time()), "exp": int(time.time()) + 7200}
    session = {"access_token": token(config, payload), "refresh_token": "synthetic-local-refresh", "token_type": "bearer",
               "expires_in": 7200, "expires_at": payload["exp"], "user": user}
    return "sb-127-auth-token=base64-" + b64(json.dumps(session, separators=(",", ":")).encode())


def start(config):
    assert config["kind"] == "synthetic-local-only"
    assert urlparse(config["supabase_url"]).hostname == "127.0.0.1"
    transactions = {}
    lock = threading.Lock()
    counters = {"snap_creates": 0, "status_reads": 0, "auth_reads": 0, "rest_requests": 0, "client_disconnects": 0, "fixture_errors": 0}

    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, *_):
            pass  # No headers, cookies, tokens or request bodies in logs.

        def send_json(self, status, body):
            data = json.dumps(body).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def handle_request(self):
            length = int(self.headers.get("Content-Length", 0))
            raw = self.rfile.read(length) if length else b""
            path = urlparse(self.path).path
            if path.startswith("/rest/v1/"):
                with lock:
                    counters["rest_requests"] += 1
                conn = http.client.HTTPConnection("127.0.0.1", config["rest_port"], timeout=30)
                try:
                    headers = {k: v for k, v in self.headers.items() if k.lower() not in ("host", "connection", "transfer-encoding", "content-length")}
                    conn.request(self.command, self.path[len("/rest/v1"):], body=raw or None, headers=headers)
                    response = conn.getresponse()
                    body = response.read()
                    self.send_response(response.status)
                    for key, value in response.getheaders():
                        if key.lower() not in ("content-length", "transfer-encoding", "connection", "server", "date"):
                            self.send_header(key, value)
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                finally:
                    conn.close()
                return
            if path == "/auth/v1/user":
                value = self.headers.get("Authorization", "").removeprefix("Bearer ")
                data = claims(config, value)
                role = next((role for role, staff in config["staff"].items() if data and staff["id"] == data.get("sub")), None)
                with lock:
                    counters["auth_reads"] += 1
                self.send_json(200 if role else 401, auth_user(config, role) if role else {"msg": "Invalid fixture identity"})
                return
            if path.startswith("/__control/"):
                if not hmac.compare_digest(self.headers.get("X-Isolated-Control", ""), config["control_secret"]):
                    self.send_json(403, {"message": "Forbidden"})
                    return
                if path == "/__control/metrics":
                    with lock:
                        snapshot = dict(counters)
                    self.send_json(200, snapshot)
                    return
                data = json.loads(raw)
                with lock:
                    transaction = transactions[data["order_id"]]
                    transaction.update(transaction_status=data["status"], status_code="200", fraud_status="accept")
                    result = dict(transaction)
                self.send_json(200, result)
                return
            if path.startswith("/__gateway/"):
                expected = "Basic " + base64.b64encode((config["server_key"] + ":").encode()).decode()
                if not hmac.compare_digest(self.headers.get("Authorization", ""), expected):
                    self.send_json(401, {"message": "Fixture gateway authentication failed"})
                    return
                if path == "/__gateway/app/snap/v1/transactions" and self.command == "POST":
                    details = json.loads(raw)["transaction_details"]
                    reference = details["order_id"]
                    with lock:
                        if reference in transactions:
                            self.send_json(409, {"message": "Duplicate transaction"})
                            return
                        counters["snap_creates"] += 1
                        transactions[reference] = {"order_id": reference, "gross_amount": str(details["gross_amount"]) + ".00", "currency": "IDR",
                                                   "transaction_id": str(uuid.uuid4()), "transaction_status": "pending", "status_code": "201", "payment_type": "qris"}
                    self.send_json(201, {"token": "synthetic-" + reference, "redirect_url": "https://app.sandbox.midtrans.com/snap/v2/vtweb/synthetic-" + reference})
                    return
                if path.startswith("/__gateway/api/v2/") and path.endswith("/status"):
                    reference = path.split("/")[-2]
                    with lock:
                        result = transactions.get(reference)
                        counters["status_reads"] += 1
                        result = dict(result) if result else None
                    self.send_json(200 if result else 404, result or {"message": "Not found"})
                    return
            self.send_json(404, {"message": "No fixture endpoint"})

        do_GET = handle_request
        do_POST = handle_request
        do_PATCH = handle_request
        do_DELETE = handle_request
        do_HEAD = handle_request

    class FixtureServer(ThreadingHTTPServer):
        request_queue_size = 128

        def handle_error(self, *_):
            error = sys.exc_info()[1]
            # Closing our Next process resets idle keep-alive clients on Windows.
            # Keep these distinct from failed proxy/database/gateway operations.
            with lock:
                if isinstance(error, (ConnectionResetError, BrokenPipeError)):
                    counters["client_disconnects"] += 1
                    return
                counters["fixture_errors"] += 1
            with Path(config["run_dir"], "fixture-errors.log").open("a", encoding="utf-8") as log:
                traceback.print_exception(*sys.exc_info(), file=log)

    server = FixtureServer(("127.0.0.1", config["proxy_port"]), Handler)
    server.daemon_threads = True
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server
