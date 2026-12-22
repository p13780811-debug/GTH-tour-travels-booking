import test from "node:test";
import assert from "node:assert/strict";
import {savedVenues,matchReminder} from "../src/lib/sports/fan.ts";
import {filterStadiums,stadiums} from "../src/lib/travel/stadiums.ts";

test("fan search keeps venue, city and sport together",()=>{
  assert.deepEqual(filterStadiums(stadiums,"Mumbai","Cricket").map(v=>v.slug),["wankhede-stadium"]);
  assert.equal(filterStadiums(stadiums,"Mumbai","Football").length,0);
  assert.ok(filterStadiums(stadiums,"London","Football").some(v=>v.slug==="wembley-stadium"));
});

test("only locally known stadium IDs are restored",()=>{
  for(const raw of [null,"{","{}",'["fake"]',"a".repeat(4097)]) assert.deepEqual(savedVenues(raw,["abc"]),[]);
  assert.deepEqual(savedVenues('["xyz","abc","abc",42]',["abc"]),["abc"]);
});

const now=new Date("2026-12-22T03:00:00Z");
const reminder=(date,title="Fixture")=>matchReminder("match",title,date,"https://www.gthproglobal.com/predictions/match",now);
test("fixture dates never invent a kick-off time or export expired starts",()=>{
  assert.match(reminder("2026-12-26"),/DTSTART;VALUE=DATE:20261226\r\n/);
  assert.match(reminder("2026-12-26T10:00:00+05:30"),/DTSTART:20261226T043000Z/);
  for(const date of ["2026-12-21","invalid","2027-02-30","2026-12-22T02:00:00Z"])assert.equal(reminder(date),null);
});
test("calendar escapes text, blocks line injection and folds UTF-8",()=>{
  const ics=reminder("2027-01-01","A, B; C\r\nATTENDEE:invalid"+"⚽".repeat(80));
  assert.ok(!ics.includes("\nATTENDEE:"));
  assert.ok(ics.includes("A\\, B\\; C"));
  assert.ok(ics.split("\r\n").every(line=>Buffer.byteLength(line)<=75));
});
