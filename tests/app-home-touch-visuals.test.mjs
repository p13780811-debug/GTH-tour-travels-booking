import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";

const read=(path)=>readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("app Home leads with one enlarged native search and then presents optional category filters",()=>{
 const page=read("src/app/app/page.tsx");
 const hero=read("src/components/mobile/AppHomeHero.tsx");
 const command=read("src/components/mobile/AppCommandSearch.tsx");
 assert.equal((command.match(/role="search"/g)||[]).length,1);
 assert.match(command,/action="\/app\/search" method="get"/);
 assert.ok(command.indexOf('role="search"')<command.indexOf('aria-label="Search service"'));
 assert.match(command,/className="h-13 min-w-0 flex-1/);
 assert.match(command,/size-13 min-h-13!/);
 assert.equal((hero.match(/<EcosystemUnifiedSearch appHome\/>/g)||[]).length,1);
 assert.ok(page.indexOf("<AppHomeHero/>")<page.indexOf("<MarketplaceServices/>"));
 assert.ok(page.indexOf("<AppDestinationRail area={area}/>")<page.indexOf("<MobileSupplierShowcase area={area}"));
});

test("app Home exposes four direct primary travel service links and keeps its reviewed photo allocator",()=>{
 const cards=read("src/components/mobile/AppEssentials.tsx");
 const discovery=read("src/components/mobile/AppHomeDiscovery.tsx");
 const primary=cards.slice(cards.indexOf("const primary="),cards.indexOf("const more="));
 for (const path of ["/app/flights","/app/hotels","/app/services/tours","/app/services/activities"]) assert.ok(primary.includes('path:"'+path+'"'),path);
 assert.match(cards,/aria-label="Travel shortcuts"/);
 assert.match(cards,/min-h-\[4\.25rem\]/);
 assert.match(discovery,/createMediaResolverSession\(\[APP_HOME_PHOTO\]\)/);
 assert.match(discovery,/h-52 min-w-0 shrink-0 basis-\[78%\]/);
 assert.match(discovery,/claimAppCityPhoto\(session,/);
});
