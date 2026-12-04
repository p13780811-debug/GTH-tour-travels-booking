import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {matchDayDirections,matchDayHotelHref,matchDayShareHref,matchDayTransferHref,nextDay,readMatchDayDraft,resolveMatchDayPlan,venueToday} from "../src/lib/travel/match-day-plan.ts";

const mumbai={date:"2027-01-13",arrival:"2027-01-12",return:"2027-01-14",people:"3",rooms:"2",pickup:"BOM-T2"};
const now="2027-01-01";
test("plan uses exact venue and respects airport, calendar, and group", ()=>{
 const result=resolveMatchDayPlan(mumbai,"wankhede-stadium",now);
 assert.match(result.airport,/Terminal 2/);
 assert.equal(resolveMatchDayPlan(mumbai,"eden-gardens",now),null);
 assert.equal(resolveMatchDayPlan({...mumbai,pickup:"CCU"},"eden-gardens",now).airport,"Netaji Subhas Chandra Bose International Airport");
 assert.equal(resolveMatchDayPlan({...mumbai,pickup:"LGW"},"wembley-stadium",now).airport,"Gatwick Airport");
 for(const invalid of [{arrival:"2027-02-31"},{date:"2027-01-15"},{people:"09"},{rooms:"4"},{return:"2028-01-10"},{pickup:"__proto__"}])
  assert.equal(resolveMatchDayPlan({...mumbai,...invalid},"wankhede-stadium",now),null);
});
test("dates increment without local DST and venue day follows timezone",()=>{
 assert.equal(nextDay("2028-02-29"),"2028-03-01");
 assert.equal(nextDay("2027-02-29"),"");
 assert.equal(venueToday("Asia/Kolkata",new Date("2027-01-01T19:30:00Z")),"2027-01-02");
});
test("same-day plan avoids phantom hotel; dated handoff preserves dates, people and rooms",()=>{
 const plan=resolveMatchDayPlan(mumbai,"wankhede-stadium",now);
 const booking=new URL(matchDayHotelHref("Mumbai","IN",plan),"https://example.test");
 assert.equal(booking.pathname,"/api/hotels/booking");
 assert.deepEqual(Object.fromEntries(booking.searchParams),{city:"Mumbai",country:"IN",checkin:"2027-01-12",checkout:"2027-01-14",adults:"3",rooms:"2",currency:"INR"});
 const day=resolveMatchDayPlan({...mumbai,arrival:mumbai.date,return:mumbai.date},"wankhede-stadium",now);
 assert.equal(matchDayHotelHref("Mumbai","IN",day),null);
});
test("share only carries bounded itinerary, directions have a fixed host and correct mode",()=>{
 const plan=resolveMatchDayPlan(mumbai,"wankhede-stadium",now);
 const url=new URL(matchDayShareHref("wankhede-stadium",plan),"https://example.test");
 assert.equal(url.hash,"#match-day-plan");
 assert.deepEqual(readMatchDayDraft(url.searchParams),mumbai);
 assert.equal(readMatchDayDraft(new URLSearchParams("pickup=BOM-T1&pickup=BOM-T2")).pickup,"");
 const dir=new URL(matchDayDirections("Churchgate","Wankhede Stadium","walking"));
 assert.equal(dir.origin,"https://www.google.com");
 assert.equal(dir.searchParams.get("travelmode"),"walking");
});
test("stadium public entry renders fan planner above group enquiries without changing route", ()=>{
 const page=readFileSync(new URL("../src/app/stadiums/[slug]/page.tsx",import.meta.url),"utf8");
 assert.ok(page.indexOf("<MatchDayPlanner ")<page.indexOf("<EventShockwave "));
});

test("transfer handoff presents the complete itinerary on the first-party hub",()=>{
 const url=new URL(matchDayTransferHref("Mumbai Airport Terminal 2","Wankhede Stadium, Mumbai","2027-01-12",3),"https://example.test");
 assert.equal(url.pathname,"/transfers");
 assert.equal(url.hash,"#planned-transfer");
 assert.deepEqual(Object.fromEntries(url.searchParams),{from:"Mumbai Airport Terminal 2",to:"Wankhede Stadium, Mumbai",date:"2027-01-12",people:"3"});
 const transferPage=readFileSync(new URL("../src/app/transfers/page.tsx",import.meta.url),"utf8");
 assert.match(transferPage,/<PlannedAirportTransfer\/>/);
});
