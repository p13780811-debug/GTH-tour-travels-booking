import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
function load(path,imports={}){
 const mod={exports:{}};
 vm.runInNewContext(ts.transpileModule(read(path),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:mod,exports:mod.exports,URL,URLSearchParams,Date,atob,btoa,require:name=>{if(name in imports)return imports[name];throw Error(name);}},{timeout:3000});return mod.exports;
}
const rentumi=load("src/lib/travel/rentumi-demo-handoff.ts"),wl=load("src/lib/travel/hotel-whitelabel.ts"),m=load("src/lib/travel/direct-property-marketplace.ts",{"./rentumi-demo-handoff":rentumi,"./hotel-whitelabel":wl}),a=load("src/lib/travel/owner-direct-checkout.ts",{"./direct-property-marketplace":m});
const good={checkout_url:"https://booking.example.org/reserve",arrival_param:"arrival",departure_param:"departure",guests_param:"guests"};
test("reviewed generic adapter forwards only validated stay values",()=>{
 assert.equal(a.ownerDirectBookingHref(good,new URLSearchParams({checkin:"2027-01-15",checkout:"2027-01-18",adults:"2",children:"3",email:"private@example.org"})),"https://booking.example.org/reserve?arrival=2027-01-15&departure=2027-01-18&guests=5");
 assert.equal(a.ownerDirectBookingHref(good,new URLSearchParams({checkin:"2027-02-30",checkout:"2027-03-01"})),good.checkout_url);
});
test("unsafe origins, query strings, duplicate keys and commercial keys rejected",()=>{
 for(const checkout_url of ["javascript:alert(1)","http://booking.example.org","https://127.0.0.1/reserve","https://a.local/reserve","https://user@booking.example.org","https://booking.example.org/reserve?redirect=x","https://booking.example.org:444/reserve"])assert.equal(a.validateDirectCheckout({...good,checkout_url}),null);
 for(const guests_param of ["utm_source","redirect","arrival","email","token","ref"])assert.equal(a.validateDirectCheckout({...good,guests_param}),null);
 assert.equal(a.validateDirectCheckout({...good,departure_param:null}),null);
});
test("server role and exact published owner identity guard, no owner self-publication",()=>{
 const route=read("src/app/api/hotels/partner/direct-checkout/route.ts");
 assert.match(route,/user.app_metadata\?\.role!=="admin"/);assert.match(route,/\.eq\("status","approved"\)/);assert.match(route,/\.eq\("media_rights_verified",true\)/);assert.match(route,/input.identity_verified!==true\|\|input.checkout_verified!==true/);
 const sql=read("supabase/migrations/20261207122000_hotel_direct_booking_connections.sql");
 assert.match(sql,/enable row level security/);assert.match(sql,/grant select\(hotel_id,checkout_url,arrival_param,departure_param,guests_param,enabled\)/);assert.match(sql,/enabled and exists/);
});
