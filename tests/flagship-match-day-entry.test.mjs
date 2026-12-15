import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("flagship exposes Decision Desk and Wankhede planner without replacing basic search or pillars", () => {
  const home = read("src/components/home/FlagshipHome.tsx");
  const hero = home.slice(home.indexOf('<HomepageHero '), home.indexOf('id="pillars"'));
  assert.match(read("src/components/home/HomepageHero.tsx"), /aria-labelledby="flagship-heading"/);
  assert.match(hero, /action="\/search" method="get" role="search"/);
  assert.match(hero, /href="\/intelligence"[\s\S]*?Ask GTH AI/);
  assert.match(hero, /href=\{matchDayPlanPath\}[\s\S]*?aria-label="Plan Wankhede match day"[\s\S]*?Plan match day/);
  assert.match(home, /const matchDayPlanPath = "\/stadiums\/wankhede-stadium#match-day-plan";/);
  for (const name of ["Real Estate", "Travel", "Tender", "Worldwide Tickets"]) {
    assert.match(home, new RegExp('title:\\s*' + JSON.stringify(name)));
  }
  assert.match(read("src/lib/travel/stadiums.ts"), /slug:\s*"wankhede-stadium"/);
  assert.match(read("src/app/stadiums/[slug]/page.tsx"), /<MatchDayPlanner\b/);
  assert.match(read("src/components/travel/MatchDayPlanner.tsx"), /<section id="match-day-plan"/);
});
