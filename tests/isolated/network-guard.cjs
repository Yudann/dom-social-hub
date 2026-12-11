// Loaded ONLY by the isolated runner in its private app copy, never by production.
/* eslint-disable @typescript-eslint/no-require-imports -- Node --require preload initializes synchronously. */
const fs = require("node:fs");
const net = require("node:net");
const config = JSON.parse(fs.readFileSync(process.env.DOM_ISOLATED_CONFIG, "utf8"));
if (config.kind !== "synthetic-local-only") throw new Error("Isolated marker required");
const loopback = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);
function record(kind, host) {
  fs.appendFileSync(config.network_log, JSON.stringify({ kind, host, self_probe: process.env.DOM_ISOLATED_SELF_PROBE === "1" }) + "\n");
}
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  const first = Array.isArray(args[0]) ? args[0][0] : args[0];
  const host = typeof first === "object" ? first?.host : typeof args[1] === "string" ? args[1] : undefined;
  if (host && !loopback.has(host)) {
    record("blocked_socket", host);
    throw new Error("External socket blocked in isolated test");
  }
  return connect.apply(this, args);
};
const nativeFetch = globalThis.fetch;
globalThis.fetch = function (input, init) {
  const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
  if (["https://app.sandbox.midtrans.com", "https://api.sandbox.midtrans.com"].includes(url.origin)) {
    const host = url.hostname.startsWith("app.") ? "app" : "api";
    record("fixture_gateway", url.hostname);
    const target = config.supabase_url + "/__gateway/" + host + url.pathname + url.search;
    return nativeFetch(typeof input === "object" && !(input instanceof URL) ? new Request(target, input) : target, init);
  }
  if (!loopback.has(url.hostname)) {
    record("blocked_fetch", url.hostname);
    return Promise.reject(new Error("External fetch blocked in isolated test"));
  }
  return nativeFetch(input, init);
};
