import {railBookingChoices} from "@/lib/travel/rail-booking-choices";
import type {RailStation} from "@/lib/travel/rail-stations";
const button="gth-btn inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold";

export default function RailBookingOptions(props:{from:string;to:string;date:string;people:number;stations:readonly RailStation[]}){
 const r=railBookingChoices(props,undefined,props.stations);
 if(!r)return <p role="alert" className="mt-4 text-sm">Check the stations, country codes and departure date before searching for trains.</p>;
 return <section className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4" aria-labelledby="rail-results-title">
  <h3 id="rail-results-title" className="text-lg font-bold">Train booking options</h3>
  <p className="mt-1 break-words text-sm font-semibold">{r.from} → {r.to} · {r.date} · {r.people} {r.people===1?"traveler":"travelers"}</p>
  <p className="mt-2 text-sm text-[var(--text-soft)]">GTH PRO does not show live seats here. If one booking site finds no trains, check the railway directly or try another date.</p>
  {r.official&&<div className="mt-4 border-t border-[var(--border)] pt-3">
   <h4 className="font-semibold">{r.official.name}</h4>
   {r.official.stations&&<p className="mt-1 text-sm">Suggested stations: <strong>{r.official.stations[0]} → {r.official.stations[1]}</strong>.</p>}
   <p className="mt-1 text-sm text-[var(--text-soft)]">Enter the stations, selected date and group again on the official site; this link does not prefill them.</p>
   <div className="mt-2 flex flex-wrap gap-3"><a href={r.official.href} target="_blank" rel="noopener noreferrer" className={button}>Check trains on IRCTC ↗</a>
   {r.official.timetable&&<a href={r.official.timetable} target="_blank" rel="noopener noreferrer" className={button}>View published Konkan Railway services ↗</a>}</div>
  </div>}
  {r.partner&&<div className="mt-4 border-t border-[var(--border)] pt-3">
   <a href={r.partner} target="_blank" rel="noopener noreferrer sponsored" className={button}>Check 12Go train search ↗</a>
   <p className="mt-2 text-sm text-[var(--text-soft)]">Date and passenger count are passed to the train search. When the partner shows no trains, it may list other transport separately. Powered by 12Go.</p>
  </div>}
  {!r.partner&&<p className="mt-3 text-sm">No verified partner link for this station pair. Use IRCTC to search the selected stations. We won’t send you to a bus or flight search.</p>}
 </section>;
}
