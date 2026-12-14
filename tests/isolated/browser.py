"""Run Playwright CLI against a retained synthetic run; never load .env.local."""
import json
import re
import os
from pathlib import Path
import subprocess
import sys
import time
import sidecar
from run import ROOT, available, safe_environment, wait_http
from concurrency import Database, assert_integrity


def main():
    directory = Path((ROOT / "tmp/last-isolated-run.txt").read_text()).resolve()
    assert directory.is_relative_to(ROOT / "tmp/isolated-runs")
    config = json.loads((directory / "private-config.json").read_text())
    assert config["kind"] == "synthetic-local-only"
    assert json.loads((directory / "report.json").read_text())["success"], "Complete HTTP run first"
    pg = ROOT / "tmp/isolated-tools/postgresql/pgsql/bin"
    rest = ROOT / "tmp/isolated-tools/postgrest/postgrest.exe"
    os.environ["PATH"] = str(pg) + os.pathsep + os.environ.get("PATH", "")
    for port in (55439, 55431, 55432, 3197): available(port)
    processes = []; server = None; started = False
    session = "dom-workflows-" + config["run_id"][:8]
    env = safe_environment(config)
    config["browser_cookie"] = sidecar.cookie(config, "admin")
    browser_config = directory / "private-browser.json"
    browser_config.write_text(json.dumps(config), encoding="utf-8")
    private_script = directory / "private-browser-check.cjs"
    cli = ["npx.cmd", "--yes", "--package", "@playwright/cli", "playwright-cli", "-s=" + session]
    try:
        subprocess.run([str(pg / "pg_ctl.exe"), "start", "-D", str(directory / "pgdata"), "-l", str(directory / "postgres.log"), "-o", "-h 127.0.0.1 -p 55439", "-w"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        started = True
        db = Database(config)
        before = assert_integrity(db)
        config["case_order"] = str(db.row("select id from orders where payment_method='cash' and payment_status='paid' order by id limit 1")["id"])
        config["table_number"] = db.row("select min(n) n from generate_series(900,9999) n where not exists(select 1 from restaurant_tables where table_number=n)")["n"]
        config["category"] = str(config["category"])
        settings = {key: config[key] for key in ("kind", "app_url", "browser_cookie", "case_order", "table_number", "category")}
        source = (ROOT / "tests/ui/workflows-check.cjs").read_text(encoding="utf-8").replace("JSON.parse('DOM_SYNTHETIC_CONFIG_PLACEHOLDER')", json.dumps(settings))
        source = source.replace('JSON.parse("DOM_SYNTHETIC_CONFIG_PLACEHOLDER")', json.dumps(settings))
        private_script.write_text(source.rstrip().removesuffix(";"), encoding="utf-8")
        log = (directory / "browser-services.log").open("w", encoding="utf-8")
        processes.append(subprocess.Popen([str(rest), str(directory / "postgrest.conf")], stdout=log, stderr=log))
        wait_http("http://127.0.0.1:55432/", processes)
        server = sidecar.start(config)
        env["NODE_OPTIONS"] = '--require="' + (ROOT / "tests/isolated/network-guard.cjs").as_posix() + '"'
        processes.append(subprocess.Popen(["node", str(ROOT / "node_modules/next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", "3197"], cwd=directory / "app", env=env, stdout=log, stderr=log))
        wait_http(config["app_url"] + "/api/health", processes)
        # CLI itself needs its own local browser transport; the guard protects the app process.
        env.pop("NODE_OPTIONS", None)
        with (directory / "browser-cli.log").open("w", encoding="utf-8") as log:
            subprocess.run(cli + ["open", "about:blank"], cwd=ROOT, env=env, check=True, stdout=log, stderr=log)
            tested = subprocess.run(cli + ["run-code", "--filename", str(private_script.relative_to(ROOT))], cwd=ROOT, env=env, stdout=log, stderr=log)
            if tested.returncode:
                subprocess.run(cli + ["snapshot"], cwd=ROOT, env=env, stdout=log, stderr=log)
                raise AssertionError("Browser scenario failed; inspect private log and snapshot")
        # CLI exit status alone does not prove run-code assertions passed.
        output = (directory / "browser-cli.log").read_text(encoding="utf-8", errors="replace")
        candidates = []
        for match in re.finditer(r'\{\s*"success"\s*:', output):
            try: candidates.append(json.JSONDecoder().raw_decode(output[match.start():])[0])
            except ValueError: pass
        assert candidates, "Browser assertions failed; inspect private browser-cli.log"
        result = candidates[-1]
        assert result["success"] and result["page_errors"] == []
        from mixed import Client
        session_id = config["staff"]["kitchen"]["session"]
        previous = db.row("select not_after from auth.sessions where id=%s", (session_id,))["not_after"]
        try:
            db.row("update auth.sessions set not_after=now()+interval '2 seconds' where id=%s returning id", (session_id,))
            Client(config, [], "kitchen").request("before-clock-expiry", "/api/auth/me")
            time.sleep(2.3)
            Client(config, [], "kitchen").request("after-clock-expiry", "/api/auth/me", expected=(401,))
            result["natural_clock_expiry_fixture"] = True
        finally:
            db.row("update auth.sessions set not_after=%s where id=%s returning id", (previous, session_id))
        assert_integrity(db)
        result["integrity_before"] = before
        result["limitations"] = ["Synthetic local Auth identity; not Google OAuth", "Real local SQL/RLS, browser Storage service intercepted", "No physical device/audio/print verification"]
        evidence = ROOT / "output/isolated" / directory.name
        (evidence / "browser-summary.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
        print(json.dumps(result))
    finally:
        subprocess.run(cli + ["close"], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
        for process in reversed(processes):
            process.terminate()
            try: process.wait(timeout=15)
            except subprocess.TimeoutExpired: process.kill(); process.wait(timeout=5)
        if server: server.shutdown(); server.server_close()
        if started: subprocess.run([str(pg / "pg_ctl.exe"), "stop", "-D", str(directory / "pgdata"), "-m", "fast", "-w"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)


if __name__ == "__main__": main()
