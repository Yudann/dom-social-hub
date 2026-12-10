// Opt-in read-only local burst. This does not replace the SRS mixed-flow load test.
import assert from "node:assert/strict";
const base = new URL(process.env.LOAD_TEST_BASE_URL || "http://localhost:3191");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname), "Load probe only permits a local server; do not load production");
const paths = ["/menu", "/api/health", "/login"];
for (const path of paths) await fetch(new URL(path, base)).then(response => response.arrayBuffer());
const started = performance.now();
const samples = await Promise.all(Array.from({ length: 30 }, async (_, index) => {
  const path = paths[index % paths.length];
  const before = performance.now();
  try {
    const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(15000) });
    await response.arrayBuffer();
    return { path, status: response.status, ms: Math.round(performance.now() - before) };
  } catch { return { path, status: 0, ms: Math.round(performance.now() - before) }; }
}));
const times = samples.map(sample => sample.ms).sort((a, b) => a - b);
const result = {
  scope: "LOCAL_READ_ONLY_BURST_NOT_FULL_SRS_ACCEPTANCE",
  concurrentRequests: 30, writes: 0,
  errors: samples.filter(sample => sample.status !== 200).length,
  elapsedMs: Math.round(performance.now() - started),
  p50Ms: times[14], p95Ms: times[28], maxMs: times[29],
  allWithinThreeSeconds: times[29] <= 3000,
  perPath: paths.map(path => ({ path, samples: samples.filter(sample => sample.path === path) })),
};
console.log(JSON.stringify(result, null, 2));
assert.equal(result.errors, 0, "Local read requests failed; inspect results, not production data");
