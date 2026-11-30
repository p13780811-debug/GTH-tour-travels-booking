import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("customer booking copy stays concise with clear attribution and unchanged actions",()=>{
 const widget=read("src/components/travel/GTHTransportSearchWidget.tsx");
 assert.doesNotMatch(widget,/public affiliate tracking|Choose 12Go transport type/);
 assert.match(widget,/Powered by 12Go/);
 assert.match(widget,/GTH PRO may earn a commission on eligible bookings/);
 assert.match(widget,/href="\/affiliate-disclosure"/);
 assert.match(widget,/action="\/go\/marketplace"/);
 assert.match(widget,/Find flights <ArrowRight/);
 assert.match(widget,/action="\/go\/transport\/search"/);
 assert.match(widget,/formAction="\/go\/transport\/bookaway"/);
 const transport=read("src/components/travel/FlagshipTransportConsole.tsx");
 assert.match(transport,/Powered by 12Go/);
 assert.match(transport,/referral commission/);
});
