"""Provision a private local PG cluster, real PostgREST and an isolated Next build.

Requires Python psycopg[binary] and externally downloaded PostgreSQL/PostgREST.
Never reads .env.local, connects to hosted services or deletes a database/history.
"""
import argparse
import hashlib
import json
import os
import secrets
import shutil
import socket
import subprocess
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

import psycopg
from psycopg import sql

from concurrency import Database, run as concurrency_run
import sidecar

ROOT = Path(__file__).resolve().parents[2]
MIGRATIONS = [
    "001_product_module.sql", "order-migration.sql", "002_payment_integrity.sql",
    "004_hardy_operational_integrity.sql", "005_hardy_foreign_key_indexes.sql", "006_hardy_policy_cleanup.sql",
    "007_hardy_assign_product_stations.sql", "008_hardy_manage_restaurant_tables.sql",
    "20261019174301_payment_method_settings.sql", "20261029143000_xendit_gateway.sql", "20261029180000_payment_choice_cleanup.sql",
    "20261210013011_dom_auth_access.sql", "20261210021830_dom_staff_session_validation.sql",
    "20261210013030_dom_order_integrity.sql", "20261210013035_dom_midtrans_snap.sql",
    "20261210020241_dom_access_cutover.sql", "20261210161932_dom_validate_constraints.sql",
    "20261210224412_dom_reporting_test_orders.sql", "20261210225427_dom_sandbox_payment_classification.sql",
    "20261214091236_dom_admin_workflows.sql", "20261214095000_dom_case_decisions.sql",
]


def safe_environment(config):
    env = {k: v for k, v in os.environ.items() if not any(s in k.upper() for s in ("SUPABASE", "MIDTRANS", "XENDIT", "DATABASE_URL")) and k not in ("NODE_OPTIONS", "NEXT_PUBLIC_APP_URL", "DOM_MAINTENANCE_MODE")}
    env.update(NEXT_PUBLIC_SUPABASE_URL=config["supabase_url"], NEXT_PUBLIC_SUPABASE_ANON_KEY=config["anon_key"],
               SUPABASE_SERVICE_ROLE_KEY=config["service_key"], MIDTRANS_ENVIRONMENT="sandbox",
               MIDTRANS_SERVER_KEY=config["server_key"], MIDTRANS_SIGNATURE_SECRET_KEY=config["signature_secret"],
               NEXT_PUBLIC_MIDTRANS_CLIENT_KEY="synthetic-local-client-key", NEXT_PUBLIC_APP_URL=config["app_url"],
               DOM_MAINTENANCE_MODE="false", NEXT_TELEMETRY_DISABLED="1", XENDIT_SECRET_KEY="synthetic-disabled",
               XENDIT_WEBHOOK_TOKEN="synthetic-disabled", DOM_ISOLATED_CONFIG=config["config_file"])
    return env


def available(port):
    with socket.socket() as s:
        s.bind(("127.0.0.1", port))


def wait_http(url, processes=(), timeout=40):
    import urllib.request
    until = time.monotonic() + timeout
    while time.monotonic() < until:
        for process in processes:
            assert process.poll() is None, "Local process exited; inspect private runtime log"
        try:
            with urllib.request.urlopen(url, timeout=2) as r:
                if r.status == 200:
                    return
        except Exception:
            time.sleep(0.2)
    raise RuntimeError("Local HTTP readiness timeout")


def setup_database(config):
    with psycopg.connect(config["maintenance_dsn"], autocommit=True) as c:
        c.execute(sql.SQL("create database {}").format(sql.Identifier(config["database"])))
    with psycopg.connect(config["dsn"], autocommit=True) as c:
        assert c.execute("select count(*) from information_schema.tables where table_schema='public'").fetchone()[0] == 0
        c.execute((ROOT / "tests/isolated/bootstrap.sql").read_text(encoding="utf-8"))
        c.execute("insert into dom_isolated_environment values(%s,'synthetic-local-only')", (config["run_id"],))
        for name in MIGRATIONS:
            if name == "20261210020241_dom_access_cutover.sql":
                for role, actor in config["staff"].items():
                    c.execute("insert into auth.users(id,email,raw_user_meta_data) values(%s,%s,'{}')", (actor["id"], role + "@isolated.example.test"))
                    c.execute("insert into auth.identities(user_id,provider) values(%s,'google')", (actor["id"],))
                    c.execute("insert into auth.sessions(id,user_id,not_after) values(%s,%s,now()+interval '4 hours')", (actor["session"], actor["id"]))
                    c.execute("update profiles set role=%s,active=true where id=%s", (role, actor["id"]))
            c.execute((ROOT / "supabase/migrations" / name).read_text(encoding="utf-8"))
        category = c.execute("insert into categories(name,slug) values('Synthetic isolation','synthetic-isolation') returning id").fetchone()[0]
        config["category"] = str(category)
        c.execute("update payment_method_settings set enabled=true,customer_enabled=true where code in ('cash','midtrans','transfer','qris')")
        c.execute("insert into restaurant_tables(table_number) values(1)")
        c.execute("analyze")


def copy_app(config):
    target = Path(config["run_dir"]) / "app"
    target.mkdir()
    # Copy current tracked source. .env.local, .vercel, node_modules and private tmp are not tracked.
    names = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT).decode().split("\0")
    for name in filter(None, names):
        if name.startswith(".env") and name != ".env.example":
            continue
        source = (ROOT / name).resolve()
        destination = (target / name).resolve()
        assert source.is_relative_to(ROOT) and destination.is_relative_to(target.resolve())
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, destination)
    # A junction shares installed dependencies without changing package.json or installing a new JS library.
    subprocess.run(["node", "-e", "require('node:fs').symlinkSync(process.argv[1],process.argv[2],'junction')",
                    str(ROOT / "node_modules"), str(target / "node_modules")], check=True, capture_output=True)
    assert not (target / ".env.local").exists()
    return target


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--pg-bin", type=Path, required=True)
    parser.add_argument("--postgrest", type=Path, required=True)
    parser.add_argument("--database-only", action="store_true")
    parser.add_argument("--users", type=int, default=30)
    parser.add_argument("--rounds", type=int, default=3)
    args = parser.parse_args()
    assert 2 <= args.users <= 60 and 1 <= args.rounds <= 20
    pg_bin = args.pg_bin.resolve()
    postgrest = args.postgrest.resolve()
    assert pg_bin.is_relative_to(ROOT / "tmp") and postgrest.is_relative_to(ROOT / "tmp"), "Portable test tools must remain under workspace tmp"
    suffix = ".exe" if os.name == "nt" else ""
    assert all((pg_bin / (n + suffix)).is_file() for n in ("initdb", "pg_ctl", "postgres"))
    # The Windows PostgREST binary dynamically loads libpq from the PG runtime.
    os.environ["PATH"] = str(pg_bin) + os.pathsep + os.environ.get("PATH", "")
    run_id = str(uuid.uuid4())
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    run_dir = ROOT / "tmp/isolated-runs" / (stamp + "-" + run_id[:8])
    run_dir.mkdir(parents=True)
    assert run_dir.resolve().is_relative_to(ROOT / "tmp/isolated-runs")
    for port in (55439, 55431, 55432, 3197):
        available(port)
    database = "dom_isolated_" + run_id.replace("-", "")[:12]
    config = {"kind": "synthetic-local-only", "run_id": run_id, "run_dir": str(run_dir), "database": database,
              "dsn": f"host=127.0.0.1 port=55439 dbname={database} user=domtest", "maintenance_dsn": "host=127.0.0.1 port=55439 dbname=postgres user=domtest",
              "proxy_port": 55431, "rest_port": 55432, "supabase_url": "http://127.0.0.1:55431", "app_url": "http://localhost:3197",
              "jwt_secret": secrets.token_hex(32), "control_secret": secrets.token_hex(32), "server_key": secrets.token_hex(32),
              "signature_secret": secrets.token_hex(32), "network_log": str(run_dir / "network.jsonl"),
              "config_file": str(run_dir / "private-config.json"), "staff": {r: {"id": str(uuid.uuid4()), "session": str(uuid.uuid4())} for r in ("admin", "cashier", "kitchen", "bar")}}
    for role in ("anon", "service_role"):
        config["anon_key" if role == "anon" else "service_key"] = sidecar.token(config, {"role": role, "exp": int(time.time()) + 14400})
    data = run_dir / "pgdata"
    report = {"run_id": run_id, "started_at": datetime.now(timezone.utc).isoformat(), "kind": config["kind"],
              "postgres": subprocess.check_output([str(pg_bin / ("postgres" + suffix)), "--version"], text=True).strip(),
              "postgrest": subprocess.check_output([str(postgrest), "--version"], text=True).strip(),
              "source_commit": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip(),
              "source_dirty": bool(subprocess.check_output(["git", "status", "--porcelain"], cwd=ROOT).strip()),
              "application_changes": subprocess.check_output(["git", "diff", "HEAD", "--name-only", "--", "src", "supabase/migrations", "package.json", "package-lock.json", "next.config.ts"], cwd=ROOT, text=True).splitlines(),
              "migration_sha256": {name: hashlib.sha256((ROOT / "supabase/migrations" / name).read_bytes()).hexdigest() for name in MIGRATIONS},
              "harness_sha256": {path.name: hashlib.sha256(path.read_bytes()).hexdigest() for path in (ROOT / "tests/isolated").iterdir() if path.suffix in (".py", ".sql", ".cjs")},
              "production_access": False, "provider_access": False, "migration_files": MIGRATIONS}
    processes = []
    server = None
    started_pg = False
    try:
        with (run_dir / "initdb.log").open("w", encoding="utf-8") as log:
            subprocess.run([str(pg_bin / ("initdb" + suffix)), "-D", str(data), "-U", "domtest", "--auth=trust", "--encoding=UTF8", "--locale=C"], check=True, stdout=log, stderr=subprocess.STDOUT)
        # No service registration; bind only loopback. Preserve the cluster after stop.
        subprocess.run([str(pg_bin / ("pg_ctl" + suffix)), "start", "-D", str(data), "-l", str(run_dir / "postgres.log"), "-o",
                        "-h 127.0.0.1 -p 55439 -c max_connections=120 -c log_lock_waits=on -c deadlock_timeout=100ms", "-w"],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        started_pg = True
        setup_database(config)
        Path(config["config_file"]).write_text(json.dumps(config), encoding="utf-8")
        print("Isolated cluster ready; synthetic migrations applied; no production data loaded", flush=True)
        db = Database(config)
        report["concurrency"] = concurrency_run(db)
        print("Native multi-connection concurrency cases passed", flush=True)
        if not args.database_only:
            pgrst_config = run_dir / "postgrest.conf"
            pgrst_config.write_text('\n'.join([
                f'db-uri = "postgres://domtest@127.0.0.1:55439/{database}"', 'db-schemas = "public"', 'db-anon-role = "anon"',
                'db-pool = 40', 'server-host = "127.0.0.1"', 'server-port = 55432', f'jwt-secret = "{config["jwt_secret"]}"',
                'log-level = "crit"', 'db-config = false']), encoding="utf-8")
            log = (run_dir / "postgrest.log").open("w", encoding="utf-8")
            rest = subprocess.Popen([str(postgrest), str(pgrst_config)], stdout=log, stderr=log)
            processes.append(rest)
            wait_http("http://127.0.0.1:55432/", [rest])
            server = sidecar.start(config)
            app = copy_app(config)
            env = safe_environment(config)
            with (run_dir / "build.log").open("w", encoding="utf-8") as log:
                built = subprocess.run(["node", str(ROOT / "node_modules/next/dist/bin/next"), "build"], cwd=app, env=env, stdout=log, stderr=subprocess.STDOUT)
            assert built.returncode == 0, "Isolated Next build failed; inspect private build.log"
            env["NODE_OPTIONS"] = '--require="' + (ROOT / "tests/isolated/network-guard.cjs").as_posix() + '"'
            probe_env = {**env, "DOM_ISOLATED_SELF_PROBE": "1"}
            probe = subprocess.run(["node", "-e", """(async()=>{
              let denied=0;
              try { await fetch('https://example.invalid'); } catch(e) { if(e.message==='External fetch blocked in isolated test') denied++; }
              try { require('node:net').connect({host:'example.invalid',port:443}); } catch(e) { if(e.message==='External socket blocked in isolated test') denied++; }
              if(denied!==2) process.exit(1);
              console.log('ISOLATION_GUARD_OK');
            })();"""], cwd=app, env=probe_env, capture_output=True, text=True)
            assert probe.returncode == 0 and "ISOLATION_GUARD_OK" in probe.stdout, "Isolation guard self-test failed"
            log = (run_dir / "next.log").open("w", encoding="utf-8")
            next_app = subprocess.Popen(["node", str(ROOT / "node_modules/next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", "3197"], cwd=app, env=env, stdout=log, stderr=log)
            processes.append(next_app)
            wait_http(config["app_url"] + "/api/health", [rest, next_app])
            from mixed import run as mixed_run
            report["mixed_http"] = mixed_run(db, config, args.users, args.rounds)
            report["network"] = {"fixture_gateway_requests": 0, "blocked_external_requests": 0, "self_probes_denied": 0}
            network = Path(config["network_log"])
            for line in network.read_text().splitlines() if network.exists() else []:
                event = json.loads(line)
                if event.get("self_probe"):
                    report["network"]["self_probes_denied"] += 1
                elif event["kind"] == "fixture_gateway":
                    report["network"]["fixture_gateway_requests"] += 1
                else:
                    report["network"]["blocked_external_requests"] += 1
            assert report["network"]["blocked_external_requests"] == 0, "App attempted an external destination"
        from restore import run as restore_run
        report["restore"] = restore_run(config, pg_bin, suffix)
        print("Synthetic backup restored to a new retained database; schema/data/permissions match", flush=True)
        report["success"] = True
    except Exception as error:
        report["success"] = False
        report["failure"] = {"type": type(error).__name__, "message": str(error)[:500]}
        print("Isolated test FAILED:", type(error).__name__, "inspect retained report/logs", flush=True)
        raise
    finally:
        for process in reversed(processes):
            process.terminate()
            try:
                process.wait(timeout=15)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=5)
        if server:
            server.shutdown()
            server.server_close()
        if started_pg:
            subprocess.run([str(pg_bin / ("pg_ctl" + suffix)), "stop", "-D", str(data), "-m", "fast", "-w"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
        report["finished_at"] = datetime.now(timezone.utc).isoformat()
        (run_dir / "report.json").write_text(json.dumps(report, indent=2, default=str), encoding="utf-8")
        public = {key: report[key] for key in ("run_id", "kind", "postgres", "postgrest", "source_commit", "source_dirty", "application_changes", "migration_sha256", "harness_sha256", "started_at", "finished_at", "production_access", "provider_access")}
        public["success"] = report.get("success", False)
        public["concurrency"] = [{**{key: case[key] for key in ("case", "clients", "distinct_backends", "observed_lock_waiters", "successes", "errors")},
                                  **({"final_state": case["final_state"]} if "final_state" in case else {})} for case in report.get("concurrency", [])]
        if "mixed_http" in report:
            public["mixed_http"] = report["mixed_http"]
        if "network" in report:
            public["network"] = report["network"]
        if "restore" in report:
            public["restore"] = report["restore"]
        if not public["success"]:
            public["failure_type"] = report.get("failure", {}).get("type", "unknown")
        evidence = ROOT / "output/isolated" / run_dir.name
        evidence.mkdir(parents=True, exist_ok=True)
        (evidence / "summary.json").write_text(json.dumps(public, indent=2), encoding="utf-8")
        (ROOT / "tmp/last-isolated-run.txt").write_text(str(run_dir), encoding="utf-8")
        print("Evidence and synthetic database retained at", run_dir.relative_to(ROOT), flush=True)


if __name__ == "__main__":
    main()
