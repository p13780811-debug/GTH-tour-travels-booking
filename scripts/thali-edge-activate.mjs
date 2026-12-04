/** Attach one exact hostname only after the unchanged live Thali app passes through the bridge. */
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { connection, WORKER } from "./thali-edge-bootstrap.mjs";
import { THALI_ORIGIN, THALI_PUBLIC_ORIGINS } from "./thali-edge-protocol.mjs";
export const HOST = "thali.gthproglobal.com";
export function assertHostnameRecords(records, domain) {
  if (!Array.isArray(records)) throw new Error("Incomplete DNS inventory");
  if (domain && domain.hostname === HOST && domain.service === WORKER) return;
  if (domain || records.length) throw new Error("Existing exact hostname mapping requires review; no overwrite");
}
export function catalogueSignature(value) {
  if (!value || !Array.isArray(value.items) || !value.items.length || !Array.isArray(value.addons)) throw new Error("Existing menu is unavailable");
  return JSON.stringify({
    items: value.items.map(({ id, name, price_paise }) => ({ id, name, price_paise })).sort((a, b) => a.id.localeCompare(b.id)),
    addons: value.addons.map(({ id, name, price_paise }) => ({ id, name, price_paise })).sort((a, b) => a.id.localeCompare(b.id)),
    requestCaptureEnabled: value.requestCaptureEnabled,
  });
}
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
function http(base, path, extra = []) {
  const text = execFileSync("curl", ["--silent", "--show-error", "--max-time", "15", "--write-out", "\n%{http_code}", ...extra, base + path], { encoding: "utf8", maxBuffer: 2_000_000 });
  const split = text.lastIndexOf("\n");
  return { status: Number(text.slice(split + 1)), body: text.slice(0, split) };
}
function inspect(base, expected) {
  const home = http(base, "/");
  if (home.status !== 200 || !home.body.includes("Thali") || !home.body.includes("My Thali")) throw new Error("Existing app homepage is not ready");
  const menu = http(base, "/api/storefront/catalog");
  if (menu.status !== 200 || catalogueSignature(JSON.parse(menu.body)) !== expected) throw new Error("Existing published prices/menu do not match");
  const results = [{ path: "/", status: 200 }, { path: "/api/storefront/catalog", status: 200 }];
  for (const path of ["/api/owner/session", "/api/ops/catalog", "/api/ops/order-requests"]) {
    const response = http(base, path);
    if (response.status !== 401) throw new Error("Anonymous owner boundary failed");
    results.push({ path, status: 401 });
  }
  const admin = http(base, "/admin");
  if (admin.status !== 200 || !admin.body.includes("Owner sign in")) throw new Error("Existing owner sign-in unavailable");
  results.push({ path: "/admin", status: 200 });
  const csrf = http(base, "/api/owner/login", ["--request", "POST", "--header", "Origin: https://unrelated.example", "--header", "Sec-Fetch-Site: cross-site", "--data", ""]);
  if (csrf.status !== 403) throw new Error("Existing cross-site protection failed");
  results.push({ path: "/api/owner/login", status: 403, crossSiteRejected: true });
  return results;
}
export async function activate(env = process.env) {
  const started = Date.now();
  const { account, token } = connection(env);
  const api = async (method, path, body) => {
    const response = await fetch("https://api.cloudflare.com/client/v4" + path, { method, headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(30_000) });
    const data = await response.json();
    if (!response.ok || data.success !== true) throw new Error("Cloudflare " + method + " HTTP " + response.status + "; codes=" + JSON.stringify((data.errors || []).map(x => x.code)));
    return data.result;
  };
  const zones = await api("GET", "/zones?name=gthproglobal.com&account.id=" + account);
  if (zones.length !== 1 || zones[0].status !== "active" || zones[0].account?.id !== account) throw new Error("Expected active domain account");
  const zone = zones[0].id, base = "/accounts/" + account;
  const domains = await api("GET", base + "/workers/domains");
  const match = domains.find(d => d.hostname === HOST);
  const records = await api("GET", "/zones/" + zone + "/dns_records?name=" + HOST);
  assertHostnameRecords(records, match);
  const routes = await api("GET", "/zones/" + zone + "/workers/routes");
  const protectedRoutes = rows => JSON.stringify(rows.filter(r => !r.pattern.startsWith(HOST)).map(({ pattern, script }) => ({ pattern, script })).sort((a, b) => a.pattern.localeCompare(b.pattern)));
  const rootRecords = async () => {
    const rows = [];
    for (const name of ["gthproglobal.com", "www.gthproglobal.com"]) {
      const data = await api("GET", "/zones/" + zone + "/dns_records?name=" + name);
      rows.push(...data.filter(r => ["A", "AAAA", "CNAME"].includes(r.type)).map(({ name, type, content, proxied, ttl }) => ({ name, type, content, proxied, ttl })));
    }
    return JSON.stringify(rows.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))));
  };
  const beforeRoot = await rootRecords();
  const source = http(THALI_ORIGIN, "/api/storefront/catalog");
  if (source.status !== 200) throw new Error("Existing Thali origin is unavailable");
  const expected = catalogueSignature(JSON.parse(source.body));
  const staged = inspect(THALI_PUBLIC_ORIGINS[1], expected);
  await fs.mkdir("thali-domain-state", { recursive: true });
  await fs.writeFile("thali-domain-state/preflight.json", JSON.stringify({ host: HOST, worker: WORKER, originalOrigin: THALI_ORIGIN, staged, routes: protectedRoutes(routes), rootDns: beforeRoot, recordsBefore: records.map(({ id, type, name, content }) => ({ id, type, name, content })), existingDatabasePreserved: true }, null, 2));
  if (Date.now() - started > 120_000) throw new Error("Preflight exceeded its bounded window; no hostname change");
  let created;
  try {
    const domain = match || await api("PUT", base + "/workers/domains", { hostname: HOST, service: WORKER, environment: "production", zone_id: zone });
    if (!match) created = domain;
    if (domain.hostname !== HOST || domain.service !== WORKER || domain.zone_id !== zone) throw new Error("Native domain identity mismatch");
    let checks, failure;
    const deadline = Date.now() + 90_000;
    for (let attempt = 0; attempt < 18 && Date.now() < deadline; attempt++) {
      try { checks = inspect("https://" + HOST, expected); break; }
      catch (error) { failure = error; if (attempt !== 17) await pause(5000); }
    }
    if (!checks) throw failure;
    const after = await api("GET", "/zones/" + zone + "/workers/routes");
    if (protectedRoutes(after) !== protectedRoutes(routes) || await rootRecords() !== beforeRoot) throw new Error("Unrelated GTH routing changed");
    await fs.writeFile("thali-domain-state/accepted.json", JSON.stringify({ hostname: HOST, worker: WORKER, domainId: domain.id, origin: THALI_ORIGIN, checks, unchangedRootRouting: true, databaseWrites: false, newDatabase: false, ownerCredentialsUnchanged: true }, null, 2));
    console.log("Native Thali hostname accepted: public menu, original admin boundary, CSRF and unchanged GTH routing verified.");
  } catch (error) {
    if (created?.id) {
      const current = (await api("GET", base + "/workers/domains")).find(d => d.id === created.id);
      if (current?.hostname === HOST && current?.service === WORKER) {
        await api("DELETE", base + "/workers/domains/" + created.id);
        console.log("Removed only this run's new hostname attachment after acceptance failure; original app/database untouched.");
      }
    }
    throw error;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await activate();
