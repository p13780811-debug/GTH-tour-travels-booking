import test from "node:test";
import assert from "node:assert/strict";
import { assertHostnameRecords, catalogueSignature, HOST } from "../scripts/thali-edge-activate.mjs";
import { WORKER } from "../scripts/thali-edge-bootstrap.mjs";
test("activation never replaces an existing unrelated hostname or DNS record", () => {
  assert.throws(() => assertHostnameRecords([{ type: "CNAME", name: HOST }], null));
  assert.throws(() => assertHostnameRecords([], { hostname: HOST, service: "somebody-else" }));
  assert.throws(() => assertHostnameRecords(null, null));
  assert.doesNotThrow(() => assertHostnameRecords([], null));
});
test("the already accepted exact Worker mapping is idempotent", () => assert.doesNotThrow(() => assertHostnameRecords([{ type: "CNAME" }], { hostname: HOST, service: WORKER })));
test("original menu comparison checks actual IDs, names, prices and capture availability", () => {
  const menu = { items: [{ id: "veg-thali", name: "Veg Thali", price_paise: 15000 }], addons: [], requestCaptureEnabled: true };
  assert.notEqual(catalogueSignature(menu), catalogueSignature({ ...menu, items: [{ ...menu.items[0], price_paise: 10000 }] }));
  assert.notEqual(catalogueSignature(menu), catalogueSignature({ ...menu, requestCaptureEnabled: false }));
  assert.throws(() => catalogueSignature({ items: [], addons: [] }));
});
