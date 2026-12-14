import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {experienceProgramHref} from "../src/lib/router/deepLinkFactory.ts";

const source = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");

// Assert independent publisher host/path fixtures as exact canonical HTTPS
// destinations, including absence of credentials, port, query and fragment.
const expectedPrograms={
  wegotrip:["wegotrip.tpo.lv","/ZQjE9yR2"],
  klook:["klook.tpo.lv","/IKb6eSUe"],
  gocity:["gocity.tpo.lv","/NdfDWRGS"],
  kkday:["kkday.tpo.lv","/ytfvDLam"],
};
function assertPublisherDestination(actual,expected){
  const target=new URL(actual);
  assert.equal(target.href,actual);
  assert.equal(target.protocol,"https:");
  assert.equal(target.hostname,expected[0]);
  assert.equal(target.pathname,expected[1]);
  assert.equal(target.username+target.password+target.port+target.search+target.hash,"");
}

test("tour partner marketplace includes actual publisher-provided affiliate handoffs", () => {
  const content = source("src/components/tours/TourAffiliateMarketplace.tsx");
  for(const [program,expected] of Object.entries(expectedPrograms)){
    const actual=experienceProgramHref(program,"",null);
    assert.equal(actual.external,true);
    assert.deepEqual(Object.keys(actual).sort(),["external","href"]);
    assertPublisherDestination(actual.href,expected);
    assert.ok(content.includes('experienceProgramHref("'+program+'"'));
    const selected=experienceProgramHref(program,"London","GBP");
    assert.equal(selected.external,false);
    const target=new URL(selected.href,"https://gthproglobal.com");
    assert.equal(target.searchParams.get("city"),"London");assert.equal(target.searchParams.get("currency"),"GBP");
  }
  assert.match(content,/item=\{imageCard\(partnerCard\(item\),"partner"\)\}/);
  assert.match(content, /rel="noopener noreferrer sponsored"/);
  assert.match(content, /href="\/affiliate-disclosure"[^>]*>Booking information<\/Link>/);
  assert.match(source("src/app/affiliate-disclosure/page.tsx"), /process payments, issue bookings and handle changes, cancellations and refunds under its own terms/);
  assert.doesNotMatch(content, /Math\.random|guaranteed price|instant booking/i);
});

test("ticket tabs use real supplier links instead of blank product-less embeds", () => {
  const widget = source("src/components/tours/TiqetsPartnerWidgets.tsx");
  for(const [program,target] of Object.entries({tiqets:["www.tiqets.com","/"],...expectedPrograms})){
    assertPublisherDestination(experienceProgramHref(program,"",null).href,target);
    assert.ok(widget.includes('program: "'+program+'"'));
    const selected=experienceProgramHref(program,"Mumbai","INR");
    assert.equal(selected.external,false);
    assert.equal(new URL(selected.href,"https://gthproglobal.com").searchParams.get("city"),"Mumbai");
  }
  assert.match(widget,/experienceProgramHref\(option\.program as ExperienceProgram,city,currency\)/);
  assert.match(widget,/href=\{route\.href\}/);
  assert.match(widget, /cards:/);
  assert.match(widget, /product:/);
  assert.match(widget, /More ticket options/);
  assert.match(widget, /aria-pressed=\{selected === tab\}/);
  assert.match(widget, /aria-controls="tiqets-ticket-results"/);
  assert.match(widget, /rel=\{route\.external\?\(option\.sponsored \? "noopener noreferrer sponsored"/);
  assert.doesNotMatch(widget, /tpwidg\.com|promo_id=3948|product=&|<iframe|createElement\("script"\)|dangerouslySetInnerHTML|eval\(/);
});

test("changing tabs always has actual destination links without network-dependent iframe states", () => {
  const widget = source("src/components/tours/TiqetsPartnerWidgets.tsx");
  assert.match(widget, /panel\.options\.map\(option =>/);
  assert.match(widget, /setSelected\(tab\)/);
  assert.match(widget, /<div id="tiqets-ticket-results"/);
  assert.doesNotMatch(widget, /mountRef|mount\.replaceChildren|script\.onload|script\.onerror/);
  assert.doesNotMatch(source("src/app/layout.tsx"), /tpwidg\.com/);
  assert.doesNotMatch(source("src/app/flights/page.tsx"), /tpwidg\.com/);
});

test("source-backed tour search and detail routes are preserved", () => {
  const tours = source("src/components/tours/ToursExplorer.tsx");
  const activities = source("src/app/activities/page.tsx");
  const landing=source("src/components/tours/TourLanding.tsx");
  assert.match(landing, /import TourAffiliateMarketplace/);
  assert.match(landing, /<TourAffiliateMarketplace search=\{filters\}/);
  assert.match(tours, /searchTours\(/);
  assert.match(tours, /String\(tour\.id\)/);
  assert.match(activities, /<TourLanding searchParams=\{searchParams\} basePath="\/activities"/);
  assert.doesNotMatch(tours, /Guaranteed Price|Instant Booking|Math\.random/);
});
