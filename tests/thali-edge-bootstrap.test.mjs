import test from "node:test";
import assert from "node:assert/strict";
import { existingKey, connection } from "../scripts/thali-edge-bootstrap.mjs";
test("bootstrap permits an unused placeholder only", () => assert.equal(existingKey([]), null));
test("bootstrap rejects every existing business-data binding", () => {
  for (const type of ["d1", "r2_bucket", "kv_namespace", "service", "ratelimit"]) {
    assert.throws(() => existingKey([{ type, name: "THALI_DB" }]), /must not be overwritten/);
  }
});
test("bootstrap never replaces existing owner credentials", () => assert.throws(() => existingKey([{ type: "secret_text", name: "THALI_ADMIN_PASSWORD" }]), /must not be overwritten/));
test("an existing edge key is reused rather than rotated", () => {
  const bindings = [{ name: "THALI_EDGE_PRIVATE_KEY", type: "secret_text" }, { name: "THALI_EDGE_PUBLIC_KEY", type: "plain_text", text: "A".repeat(59) }, { name: "THALI_EDGE_PROTOCOL", type: "plain_text", text: "1" }];
  assert.equal(existingKey(bindings), "A".repeat(59));
  assert.throws(() => existingKey(bindings.map(b => b.name === "THALI_EDGE_PROTOCOL" ? { ...b, text: "2" } : b)));
});
test("the existing source account cannot be used as the edge account", () => assert.throws(() => connection({ CLOUDFLARE_ACCOUNT_ID: "eae966aa6c9723ad22a8599f7af37923", CLOUDFLARE_API_TOKEN: "fixture" })));
test("missing or malformed Cloudflare connections fail before any request", () => {
  assert.throws(() => connection({}));
  assert.throws(() => connection({ CLOUDFLARE_ACCOUNT_ID: "wrong", CLOUDFLARE_API_TOKEN: "fixture" }));
});
