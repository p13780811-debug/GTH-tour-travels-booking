"use client";

import {useState,useSyncExternalStore} from "react";
import {estimate,records,seasons,type Pool} from "@/lib/sports/forecast";
import type {Sport} from "@/lib/sports/core";

type Result=NonNullable<ReturnType<typeof estimate>>;

export function ForecastPanel({result}:{result:Result}){
  return <section aria-label="Match forecast" className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 text-[var(--text)]">
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-soft)]">Historical estimate</p>
      <h3 className="mt-1 break-words text-xl font-semibold">{result.leader===null?"Too close to call":result.leader==="Draw"?"Most likely outcome · Draw":"Projected winner · "+result.leader}</h3>
    </div>
    {result.outcomes.map(o=><div key={o.name}>
      <div className="flex justify-between gap-2 text-sm"><span>{o.name}</span><strong className="tabular-nums">{o.percent}%</strong></div>
      <progress className="block h-2 w-full accent-[var(--text)]" value={o.percent} max={100} aria-label={o.name+" estimate"}/>
    </div>)}
    <p className="text-xs leading-5 text-[var(--text-soft)]">{result.season} · Estimates can change with form and conditions.</p>
    <details className="text-sm leading-6">
      <summary className="cursor-pointer font-semibold">Records, sources and calculation</summary>
      {result.sides.map(([name,w,l,d,url])=><p key={name} className="mt-2">
        <a href={url} target="_blank" rel="noopener noreferrer" className="underline">{name}</a> · {w} wins · {l} losses{result.draws?" · "+d+" draws":""}
      </p>)}
      <p className="mt-3">Each side’s estimate averages its win rate and its opponent’s loss rate. We add one result per possible outcome to each record to soften extremes. Where a draw is possible, we average both draw rates. Rounded shares total 100%.</p>
      <p className="mt-2">A gap under three percentage points is too close to call. This simple comparison has no measured accuracy record. It omits opponent strength, current line-ups, surface and venue.</p>
    </details>
  </section>;
}

const subscribe=()=>()=>{};
const field="mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-[var(--text)]";
export function CompareForm({scope}:{scope?:Sport}){
  const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
  const [sport,setSport]=useState<Pool>(scope??"cricket");
  const [first,setFirst]=useState(0);
  const [second,setSecond]=useState(1);
  const pool=records[sport];
  const result=estimate(sport,pool[first][0],pool[second][0]);
  return <section id="compare-form" className="gth-glass grid min-w-0 scroll-mt-24 gap-5 rounded-3xl border border-[var(--border)] p-5 md:grid-cols-2">
    <div className="min-w-0 space-y-3">
      <h2 className="text-2xl font-bold">Compare win chances</h2>
      <p className="text-sm">Try a hypothetical matchup. Scheduled games appear in the match centre below.</p>
      {(!scope||scope==="tennis")&&<label className="block text-sm">Competition<select disabled={!ready} className={field} value={sport} onChange={e=>{
        const v=e.target.value;
        if(v==="cricket"||v==="football"||v==="tennis"||v==="atp"){setFirst(0);setSecond(1);setSport(v);}
      }}>{(scope==="tennis"?["tennis","atp"] as const:["cricket","football","tennis","atp"] as const).map(s=><option key={s} value={s}>{seasons[s]}</option>)}</select></label>}
      {[first,second].map((value,i)=><label key={i} className="block text-sm">{(sport==="tennis"||sport==="atp")?"Player":"Team"} {i+1}
        <select disabled={!ready} className={field} value={value} onChange={e=>{
          const n=Number(e.target.value);
          if(!Number.isInteger(n)||!pool[n])return;
          if(i===0){if(n===second)setSecond(first);setFirst(n);}
          else {if(n===first)setFirst(second);setSecond(n);}
        }}>{pool.map(([name],index)=><option key={name} value={index}>{name}</option>)}</select>
      </label>)}
    </div>
    <div aria-live="polite" className="min-w-0">{result&&<ForecastPanel result={result}/>}</div>
  </section>;
}
