import test from "node:test";
import assert from "node:assert/strict";
import {estimate,forecast,forecastSchedule,records} from "../src/lib/sports/forecast.ts";
import {validPredictionSlug} from "../src/lib/sports/core.ts";

const now=new Date("2026-12-26T12:00:00Z");
test("every pairing totals 100, respects draws and remains symmetric",()=>{
  for(const [sport,pool] of Object.entries(records)){
    for(const [a] of pool)for(const [b] of pool){
      const f=estimate(sport,a,b);
      if(a===b){assert.equal(f,null);continue;}
      const reverse=estimate(sport,b,a);
      assert.equal(f.leader,reverse.leader);
      assert.equal(f.outcomes.reduce((sum,o)=>sum+o.percent,0),100);
      assert.equal(f.outcomes.length,["tennis","atp"].includes(sport)?2:3);
      for(const o of f.outcomes)assert.equal(o.percent,reverse.outcomes.find(r=>r.name===o.name).percent);
      assert.ok(f.sides.every(row=>new URL(row[4]).protocol==="https:"));
    }
  }
  assert.equal(estimate("atp","Carlos Alcaraz","Jannik Sinner").leader,null);
  assert.equal(estimate("cricket","Australia","England").leader,"Australia");
  assert.equal(estimate("football","Arsenal","New club"),null);
  assert.equal(estimate("tennis","Jannik Sinner","Donna Vekic"),null);
});
test("published schedule has real source links, stable routes and time boundaries",()=>{
  const fixtures=forecastSchedule(now);
  assert.equal(new Set(fixtures.map(m=>m.id)).size,6);
  for(const m of fixtures){
    assert.ok(validPredictionSlug(m.id));
    assert.ok(m.sourceUrl.startsWith("https://"));
    const f=forecast(m,now);
    assert.ok(f);
    assert.equal(forecast({...m,status:"results"},now),null);
    assert.equal(forecast({...m,status:"live"},now),null);
    assert.equal(forecast({...m,scores:[{name:m.home,score:"0"}]},now),null);
    assert.equal(forecast({...m,league:"cricket_ipl",group:"cricket"},now),null);
    const cutoff=new Date(m.dateOnly?"2026-12-31T16:00:00Z":m.start);
    assert.equal(forecast(m,cutoff),null);
    assert.equal(forecastSchedule(cutoff).some(x=>x.id===m.id),false);
    assert.equal(forecastSchedule(cutoff,true).find(x=>x.id===m.id).status,"unknown");
    assert.deepEqual(forecast({...m,insight:{books:99,outcomes:[]}},now),f);
  }
});
