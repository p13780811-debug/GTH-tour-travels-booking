/** Bootstrap only the existing unused Thali edge Worker. Never creates D1 or attaches a domain. */
import fs from "node:fs/promises";
import { pathToFileURL } from "node:url";
export const WORKER = "thali-domain-edge";
export function existingKey(bindings) {
  if (!Array.isArray(bindings)) throw new Error("Worker bindings unavailable");
  if (bindings.length === 0) return null;
  const allowed = new Set(["THALI_EDGE_PRIVATE_KEY", "THALI_EDGE_PUBLIC_KEY", "THALI_EDGE_PROTOCOL"]);
  if (bindings.length !== 3 || bindings.some(b => !allowed.has(b.name))) throw new Error("Existing app bindings must not be overwritten");
  const secret = bindings.find(b => b.name === "THALI_EDGE_PRIVATE_KEY");
  const pub = bindings.find(b => b.name === "THALI_EDGE_PUBLIC_KEY");
  const version = bindings.find(b => b.name === "THALI_EDGE_PROTOCOL");
  if (secret.type !== "secret_text" || pub.type !== "plain_text" || version.type !== "plain_text" || version.text !== "1" || !/^[A-Za-z0-9_-]{59}$/.test(pub.text)) throw new Error("Existing proxy identity could not be verified");
  return pub.text;
}
export function connection(env) {
  const account = env.CLOUDFLARE_ACCOUNT_ID, token = env.CLOUDFLARE_API_TOKEN;
  if (!/^[a-f0-9]{32}$/i.test(account || "") || !token || account === "eae966aa6c9723ad22a8599f7af37923") throw new Error("Expected the separate GTH domain account connection");
  return { account, token };
}
export async function bootstrap(env = process.env) {
  const { account, token } = connection(env);
  const api = async (method, path, body, allowMissing = false) => {
    const form = body instanceof FormData;
    const response = await fetch("https://api.cloudflare.com/client/v4" + path, {
      method, headers: { Authorization: "Bearer " + token, ...(body && !form ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { body: form ? body : JSON.stringify(body) } : {}), signal: AbortSignal.timeout(30_000),
    });
    const result = await response.json();
    if (allowMissing && response.status === 404) return null;
    if (!response.ok || result.success !== true) throw new Error("Cloudflare " + method + " failed: HTTP " + response.status + "; codes=" + JSON.stringify((result.errors || []).map(e => e.code)));
    return result.result;
  };
  const zones = await api("GET", "/zones?name=gthproglobal.com&account.id=" + account);
  if (zones.length !== 1 || zones[0].name !== "gthproglobal.com" || zones[0].account?.id !== account || zones[0].status !== "active") throw new Error("Active domain account not verified");
  const base = "/accounts/" + account + "/workers/scripts/" + WORKER;
  const settings = await api("GET", base + "/settings", undefined, true);
  let publicKey = existingKey(settings?.bindings || []);
  const routes = await api("GET", "/zones/" + zones[0].id + "/workers/routes");
  const domains = await api("GET", "/accounts/" + account + "/workers/domains");
  if (!publicKey && (routes.some(r => r.script === WORKER) || domains.some(d => d.service === WORKER))) throw new Error("The supposed placeholder Worker is already routed; no overwrite");
  const subdomain = await api("GET", base + "/subdomain", undefined, true) || { enabled: false, previews_enabled: false };
  const deployments = await api("GET", base + "/deployments", undefined, true) || { deployments: [] };
  const snapshot = { worker: WORKER, subdomain, deployments: (deployments.deployments || []).map(d => ({ id: d.id, versions: d.versions })), routes: routes.map(r => ({ id: r.id, pattern: r.pattern, script: r.script })), domainAttached: false };
  await fs.mkdir("thali-edge-state", { recursive: true });
  await fs.writeFile("thali-edge-state/before.json", JSON.stringify(snapshot, null, 2));
  const metadata = { main_module: "proxy.mjs", compatibility_date: "2026-12-03", compatibility_flags: [], bindings: [], keep_bindings: ["secret_text"] };
  if (!publicKey) {
    const pair = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
    publicKey = Buffer.from(await crypto.subtle.exportKey("spki", pair.publicKey)).toString("base64url");
    const secret = Buffer.from(await crypto.subtle.exportKey("pkcs8", pair.privateKey)).toString("base64url");
    metadata.bindings.push({ type: "secret_text", name: "THALI_EDGE_PRIVATE_KEY", text: secret });
  }
  metadata.bindings.push({ type: "plain_text", name: "THALI_EDGE_PUBLIC_KEY", text: publicKey }, { type: "plain_text", name: "THALI_EDGE_PROTOCOL", text: "1" });
  await fs.writeFile("thali-edge-state/public-key.json", JSON.stringify({ algorithm: "Ed25519", publicKey, worker: WORKER, origin: "https://thali-treats-preview.gaminggaming93039.workers.dev", createdBy: "owner-authorized-subdomain-bridge" }, null, 2));
  const form = new FormData();
  form.set("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  for (const [name, path] of [["proxy.mjs", "scripts/thali-edge-proxy.mjs"], ["thali-edge-protocol.mjs", "scripts/thali-edge-protocol.mjs"]]) {
    const source = await fs.readFile(path, "utf8");
    form.set(name, new File([source], name, { type: "application/javascript+module" }));
  }
  await api("PUT", base, form);
  await api("POST", base + "/subdomain", { enabled: true, previews_enabled: false });
  const after = await api("GET", base + "/settings");
  if (existingKey(after.bindings) !== publicKey) throw new Error("Proxy identity verification failed");
  const finalRoutes = await api("GET", "/zones/" + zones[0].id + "/workers/routes");
  if (JSON.stringify(finalRoutes) !== JSON.stringify(routes)) throw new Error("Unexpected route inventory change");
  console.log("Thali edge staged with an encrypted signing key. No custom domain, D1, admin password or CRM changes.");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await bootstrap();
