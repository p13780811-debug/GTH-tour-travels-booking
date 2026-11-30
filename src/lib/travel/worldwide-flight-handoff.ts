// Official Aviasales search encoding: IATA + DDMM + IATA + optional
// return DDMM + passenger count. No runtime fare API or arbitrary URL input.
// https://support.travelpayouts.com/hc/en-us/articles/5711895629714
export function worldwideFlightHandoff(from:string,to:string,start:string,people:string,marker:string|undefined,end?:string,now=new Date()):string|null{
 const day=(v:string)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return NaN;const t=Date.parse(v+"T00:00:00Z");return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===v?t:NaN;};
 const today=day(now.toISOString().slice(0,10)),departure=day(start);
 if(!/^[A-Z]{3}$/.test(from)||! /^[A-Z]{3}$/.test(to)||from===to||! /^[1-8]$/.test(people)||!Number.isFinite(departure)||departure<today||departure>=today+365*86400000)return null;
 if(end&&(!Number.isFinite(day(end))||day(end)<=departure||day(end)>=today+365*86400000))return null;
 const ddmm=(v:string)=>v.slice(8,10)+v.slice(5,7);
 const url=new URL("https://www.aviasales.com/search/"+from+ddmm(start)+to+(end?ddmm(end):"")+people);
 // Existing deployment publisher marker, not API token. No guessed campaign ID.
 if(!marker||! /^\d{1,20}$/.test(marker))return null;
 url.searchParams.set("marker",marker);
 return url.href;
}
