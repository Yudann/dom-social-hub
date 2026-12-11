# Native PostgreSQL concurrency and isolated mixed HTTP load

This harness never reads `.env.local`, uses LSP credentials, connects to a cloud database, calls a real payment provider, or deletes an existing database/history. It creates a new loopback-only PostgreSQL cluster per execution under ignored `tmp/isolated-runs`. Synthetic data, failed attempts, reports and cluster files are retained after shutdown.

## Architecture and evidence boundary

1. Native PostgreSQL 17.12, independent backend connections, real migrations/functions/constraints/row locks. This is not PGlite.
2. Native PostgREST 16.8 with JWT verification and a 40-connection pool. Real PostgreSQL Auth/Storage contract tables are synthetic fixtures; they are not the Supabase Auth or Storage services.
3. A private app copy built with loopback Supabase URL and fresh synthetic keys. Only tracked source is copied; `.env.local`, `.vercel` and private data are excluded. Installed node_modules are shared via a junction; no JavaScript dependency is added.
4. The application's real Next.js HTTP routes run against that PostgREST instance. The local Auth fixture verifies synthetic JWTs and provides staff identity; the application still executes session/profile/role checks. Google OAuth itself is not tested.
5. Runtime network preload refuses non-loopback sockets/fetch. The two hardcoded Midtrans sandbox origins are redirected in **this test process only** to a deterministic local gateway. A negative self-test must prove both fetch and socket denial. The gateway verifies fixture authorization, rejects duplicate references and supplies authoritative pending/settlement/expire responses. It is not Midtrans sandbox/provider SLA proof.

## Windows reproduction

Python 3.12+ and Node.js 24, plus installed repository dependencies are required. The host used psycopg 3.3.4 already installed. On another host, install the pinned **test-only** driver using `python -m pip install -r tests/isolated/requirements.txt` (prefer a virtual environment).

```powershell
python -X utf8 tests/isolated/prepare_tools.py
python -X utf8 tests/isolated/run.py --pg-bin tmp/isolated-tools/postgresql/pgsql/bin --postgrest tmp/isolated-tools/postgrest/postgrest.exe --users 30 --rounds 3
```

Portable archives download roughly 383 MiB compressed in total and use additional space when extracted. SHA256 is pinned. PostgreSQL is distributed by EDB through the [official PostgreSQL Windows download page](https://www.postgresql.org/download/windows/); PostgREST is from its [official releases](https://github.com/PostgREST/postgrest/releases).

Ports 55439 (PG), 55432 (PostgREST), 55431 (fixture gateway/Auth proxy), and 3197 (Next) must be free. The runner refuses occupied ports; it does not stop the owner's processes. No service is installed and no system PATH change persists. Run `--database-only` for only the native SQL races. Every SQL test connection verifies both database prefix and run-specific marker before use. Database grants and production migrations are not relaxed for the fixture. RPCs execute as service_role after the target check.

## Workload

- Three rounds of 30 competing checkout sessions, stock 5: exactly 5 committed orders per round, 25 stock rejections, zero negative balance or partial order.
- Thirty requests sharing a replay key: one order and one stock deduction.
- Thirty carts with inverse product ordering: deterministic lock order, no deadlocks.
- Multi-item rollback, one active pager, one gateway reservation, settlement-versus-expiry/replay, duplicate manual payment and concurrent negative-stock adjustments.
- Barrier releases separate native PostgreSQL clients together. Several cases hold a deliberate lock until pg_stat_activity shows competing sessions actually waiting; the report records distinct backend PIDs and maximum observed waiters. Those forced waits are evidence of overlap, not latency benchmarks.
- Mixed HTTP virtual users repeat customer cash, POS cash, online settlement, online expiry and manual cancellation. Includes variants, server pricing against malicious client fields, checkout replay, token reuse, webhook replay, verify before/after webhook, paid station transitions, owner/other-device reads, menu, admin report and cashier list rendering.
- Final assertions reconcile orders/payments/item totals, stock against ledger, terminal paid/release-once, expected completed/cancelled counts, QA classification and gateway session count.

Clients are closed-loop workers (30 overlapping virtual users by default), not a fixed arrival-rate generator. They use real HTTP rather than browser rendering. Staff fixtures are four shared actors; customer device cookies are independent per worker. Synthetic Secure cookies are deliberately sent over loopback HTTP by the harness; this does not prove browser cookie behavior or Google OAuth. Client sockets connect to IPv4 loopback while retaining Host localhost, avoiding Windows dual-stack fallback skew.

Reports record endpoint count/p50/p95/max, expected rejections versus unexpected errors, throughput and completed-flow durations. Warm-up checks are labeled separately. A long multi-step user journey is not the SRS per-checkout latency. Local timing cannot establish Vercel/Supabase/Midtrans latency, Realtime delivery, browser rendering, 30-user sustained production capacity, or availability SLA.

## Retained artifacts and shutdown

`tmp/last-isolated-run.txt` points to the last run directory. `report.json` is the summary; `mixed-progress.json` preserves request-level timings and errors; pgdata retains all synthetic orders and ledger entries. `private-config.json` contains **synthetic test keys/tokens only** and stays ignored. Never upload private runtime folders to Git or include cookies/tokens in chat. `network.jsonl` stores only event kind/host and whether it was a self-probe.

The runner terminates only its Next/PostgREST children, shuts down its fixture server and stops its own pg_ctl cluster in finally. On failure, inspect logs and preserve evidence. Do not delete a database or disable a constraint to make tests pass. A retained cluster can be inspected through pg_ctl/psql only after verifying its absolute path and run marker.
