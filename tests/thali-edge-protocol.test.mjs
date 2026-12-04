import test from "node:test";
import assert from "node:assert/strict";
import { createRelayRequest, restoreRelayRequest, THALI_ORIGIN, CONTEXT_HEADER, SIGNATURE_HEADER } from "../scripts/thali-edge-protocol.mjs";
const b64 = (bytes) => Buffer.from(bytes).toString("base64url");
const keys = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
const privateKey = b64(await crypto.subtle.exportKey("pkcs8", keys.privateKey));
const publicKey = b64(await crypto.subtle.exportKey("spki", keys.publicKey));
const now = 1796389000000;
const request = (extra = {}) => new Request("https://thali.gthproglobal.com/api/owner/login?q=1", {
  method: "POST", headers: { "cf-connecting-ip": "203.0.113.5", origin: "https://thali.gthproglobal.com", "sec-fetch-site": "same-origin", "content-type": "application/x-www-form-urlencoded", cookie: "__Host-thali_admin=example", ...extra.headers }, body: extra.body ?? "password=existing-owner-password", ...Object.fromEntries(Object.entries(extra).filter(([k]) => !["headers", "body"].includes(k))),
});
const relay = () => createRelayRequest(request(), privateKey, now);
async function modified(change) {
  const original = await relay(), bytes = await original.arrayBuffer();
  const headers = new Headers(original.headers);
  const state = { url: original.url, method: original.method, headers, body: bytes };
  change(state);
  return new Request(state.url, { method: state.method, headers: state.headers, ...(state.method === "GET" || state.method === "HEAD" ? {} : { body: state.body }) });
}
test("direct existing app requests remain the original object without configuration", async () => {
  const original = new Request(THALI_ORIGIN + "/admin");
  assert.equal(await restoreRelayRequest(original, ""), original);
});
test("signed forwarding preserves original URL, origin, cookies, body and real client IP", async () => {
  const forwarded = await relay();
  assert.equal(new URL(forwarded.url).origin, THALI_ORIGIN);
  forwarded.headers.set("cf-connecting-ip", "2a06:98c0:3600::103");
  const restored = await restoreRelayRequest(forwarded, publicKey, now);
  assert.ok(restored);
  assert.equal(restored.url, "https://thali.gthproglobal.com/api/owner/login?q=1");
  assert.equal(restored.headers.get("cf-connecting-ip"), "203.0.113.5");
  assert.equal(restored.headers.get("host"), "thali.gthproglobal.com");
  assert.equal(restored.headers.get("origin"), "https://thali.gthproglobal.com");
  assert.equal(restored.headers.get("cookie"), "__Host-thali_admin=example");
  assert.equal(restored.headers.get(CONTEXT_HEADER), null);
  assert.equal(await restored.text(), "password=existing-owner-password");
});
for (const [name, change] of [
  ["method", s => { s.method = "PUT"; }],
  ["path", s => { s.url = THALI_ORIGIN + "/api/owner/logout?q=1"; }],
  ["query", s => { s.url = THALI_ORIGIN + "/api/owner/login?q=2"; }],
  ["body", s => { s.body = new TextEncoder().encode("password=changed"); }],
  ["origin", s => { s.headers.set("origin", "https://evil.example"); }],
  ["cookie", s => { s.headers.set("cookie", "__Host-thali_admin=changed"); }],
  ["content type", s => { s.headers.set("content-type", "application/json"); }],
  ["fetch site", s => { s.headers.set("sec-fetch-site", "cross-site"); }],
  ["authorization", s => { s.headers.set("authorization", "Bearer changed"); }],
  ["unsigned context", s => { s.headers.set(CONTEXT_HEADER, s.headers.get(CONTEXT_HEADER).slice(0, -1) + "A"); }],
  ["signature", s => { s.headers.set(SIGNATURE_HEADER, "A".repeat(86)); }],
  ["missing signature", s => { s.headers.delete(SIGNATURE_HEADER); }],
]) test("rejects changed " + name, async () => assert.equal(await restoreRelayRequest(await modified(change), publicKey, now), null));
test("rejects expired and future-dated contexts", async () => {
  assert.equal(await restoreRelayRequest(await relay(), publicKey, now + 91_000), null);
  assert.equal(await restoreRelayRequest(await relay(), publicKey, now - 91_000), null);
});
test("rejects unconfigured and unrelated verification keys", async () => {
  assert.equal(await restoreRelayRequest(await relay(), "", now), null);
  const other = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
  assert.equal(await restoreRelayRequest(await relay(), b64(await crypto.subtle.exportKey("spki", other.publicKey)), now), null);
});
test("caller forwarding and signature headers cannot replace Cloudflare client identity", async () => {
  const forwarded = await createRelayRequest(request({ headers: { "x-forwarded-for": "198.51.100.77", "x-real-ip": "198.51.100.77", [CONTEXT_HEADER]: "forged", [SIGNATURE_HEADER]: "forged" } }), privateKey, now);
  assert.equal(forwarded.headers.get("x-forwarded-for"), null);
  const restored = await restoreRelayRequest(forwarded, publicKey, now);
  assert.equal(restored.headers.get("cf-connecting-ip"), "203.0.113.5");
});
test("cross-site origin is preserved for existing backend CSRF rejection", async () => {
  const restored = await restoreRelayRequest(await createRelayRequest(request({ headers: { origin: "https://evil.example", "sec-fetch-site": "cross-site" } }), privateKey, now), publicKey, now);
  assert.equal(restored.headers.get("origin"), "https://evil.example");
  assert.equal(restored.headers.get("sec-fetch-site"), "cross-site");
});
test("rejects unrelated public destinations and missing client identity", async () => {
  await assert.rejects(createRelayRequest(new Request("https://unrelated.example/"), privateKey, now));
  await assert.rejects(createRelayRequest(new Request("https://thali.gthproglobal.com/"), privateKey, now));
});
test("IPv6 visitors retain their own limiter identity", async () => {
  const restored = await restoreRelayRequest(await createRelayRequest(request({ headers: { "cf-connecting-ip": "2001:db8::1234" } }), privateKey, now), publicKey, now);
  assert.equal(restored.headers.get("cf-connecting-ip"), "2001:db8::1234");
});
test("streaming body cap prevents unbounded buffering", async () => {
  await assert.rejects(createRelayRequest(request({ body: "x".repeat(1024 * 1024 + 1) }), privateKey, now), /too large/);
});
