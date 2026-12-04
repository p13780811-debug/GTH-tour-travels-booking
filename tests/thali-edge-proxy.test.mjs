import test from "node:test";
import assert from "node:assert/strict";
import proxy from "../scripts/thali-edge-proxy.mjs";
import { restoreRelayRequest, THALI_ORIGIN } from "../scripts/thali-edge-protocol.mjs";
const pair = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
const privateKey = Buffer.from(await crypto.subtle.exportKey("pkcs8", pair.privateKey)).toString("base64url");
const publicKey = Buffer.from(await crypto.subtle.exportKey("spki", pair.publicKey)).toString("base64url");
test("proxy serves only the two fixed Thali hosts", async () => assert.equal((await proxy.fetch(new Request("https://unrelated.example/"), {})).status, 404));
test("unconfigured proxy fails closed", async () => assert.equal((await proxy.fetch(new Request("https://thali.gthproglobal.com/"), {})).status, 503));
test("HTTP preserves the branded path and query while upgrading to HTTPS", async () => {
  const response = await proxy.fetch(new Request("http://thali.gthproglobal.com/admin?q=1"), {});
  assert.equal(response.status, 308);
  assert.equal(response.headers.get("location"), "https://thali.gthproglobal.com/admin?q=1");
});
test("proxy streams the existing response, keeps owner cookie flags and public hostname", async () => {
  const before = globalThis.fetch;
  try {
    globalThis.fetch = async request => {
      assert.equal(new URL(request.url).origin, THALI_ORIGIN);
      const restored = await restoreRelayRequest(request, publicKey);
      assert.equal(restored.url, "https://thali.gthproglobal.com/admin");
      return new Response("Existing owner application", { status: 303, headers: { location: THALI_ORIGIN + "/admin-dashboard", "set-cookie": "__Host-thali_admin=signed; Path=/; HttpOnly; Secure; SameSite=Strict", "cache-control": "no-store", "x-thali-edge-context": "must not be exposed" } });
    };
    const response = await proxy.fetch(new Request("https://thali.gthproglobal.com/admin", { headers: { "cf-connecting-ip": "203.0.113.5" } }), { THALI_EDGE_PRIVATE_KEY: privateKey });
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), "https://thali.gthproglobal.com/admin-dashboard");
    assert.match(response.headers.get("set-cookie"), /HttpOnly; Secure; SameSite=Strict/);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("x-thali-edge-context"), null);
    assert.equal(await response.text(), "Existing owner application");
  } finally { globalThis.fetch = before; }
});
test("proxy does not replace legitimate external handoffs", async () => {
  const before = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response(null, { status: 302, headers: { location: "https://wa.me/" } });
    const response = await proxy.fetch(new Request("https://thali.gthproglobal.com/", { headers: { "cf-connecting-ip": "203.0.113.5" } }), { THALI_EDGE_PRIVATE_KEY: privateKey });
    assert.equal(response.headers.get("location"), "https://wa.me/");
  } finally { globalThis.fetch = before; }
});
