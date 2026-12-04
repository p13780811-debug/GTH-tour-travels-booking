"use client";
import {useEffect,useRef,useState} from "react";
import {contextualGroundBookingHref} from "@/lib/router/deepLinkFactory";
import {emptyMatchDayDraft,matchDayConfig,matchDayDirections,matchDayHotelHref,matchDayShareHref,nextDay,readMatchDayDraft,resolveMatchDayPlan,venueToday,type MatchDayDraft} from "@/lib/travel/match-day-plan";

type Venue = {slug:string;name:string;city:string;countryCode:string;timeZone:string;schedule:{url:string;label:string};tickets?:{url:string;label:string};seatMap?:{url:string;label:string}};
const fieldStyle="mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--text)]";
function record(action:"plan_created"|"plan_shared"|"booking_link_opened",slug:string,service?:string){
  try {
    const gtag=(window as Window & {gtag?:(...args:unknown[])=>void}).gtag;
    gtag?.("event","match_day_"+action,{venue:slug,...(service?{service}:{})});
  } catch { /* Never block a user's action on analytics. */ }
}

export default function MatchDayPlanner({venue}:{venue:Venue}){
  const config=matchDayConfig(venue.slug);
  const [draft,setDraft]=useState<MatchDayDraft>(emptyMatchDayDraft);
  const [today,setToday]=useState("");
  const [plan,setPlan]=useState<ReturnType<typeof resolveMatchDayPlan>>(null);
  const [status,setStatus]=useState("");
  const loaded=useRef(false);
  useEffect(()=>{
    if(loaded.current)return;
    loaded.current=true;
    const min=venueToday(venue.timeZone);
    const parsed=readMatchDayDraft(new URLSearchParams(window.location.search));
    const resolved=resolveMatchDayPlan(parsed,venue.slug,min);
    setToday(min);
    if(resolved){setDraft(parsed);setPlan(resolved);}
  },[venue.slug,venue.timeZone]);
  if(!config)return null;
  const venueName=venue.name+", "+venue.city;
  const change=(key:keyof MatchDayDraft,value:string)=>{
    setDraft(previous=>key==="date"
      ? {...previous,date:value,arrival:previous.arrival===previous.date||!previous.arrival?value:previous.arrival,
           return:previous.return===nextDay(previous.date)||!previous.return?nextDay(value):previous.return}
      : {...previous,[key]:value});
    setPlan(null);setStatus("");
  };
  const stay=plan&&matchDayHotelHref(venue.city,venue.countryCode,plan);
  const transfer=(from:string,to:string,date:string)=>plan&&contextualGroundBookingHref({mode:"transfer",from,to,date,people:plan.people});
  const arrival=plan&&transfer(plan.airport,venueName,plan.input.arrival);
  const back=plan&&transfer(venueName,plan.airport,plan.input.return);
  const sharePath=plan&&matchDayShareHref(venue.slug,plan);
  async function share(){
    if(!sharePath)return;
    const url=new URL(sharePath,window.location.origin).href;
    try{
      if(navigator.share) await navigator.share({title:venue.name+" match-day plan",url});
      else await navigator.clipboard.writeText(url);
      record("plan_shared",venue.slug);setStatus("Plan shared or copied.");
    }catch(err){if(!(err instanceof DOMException&&err.name==="AbortError"))setStatus("Copy the share link below to send your plan.");}
  }
  function printPlan(){
    if(!plan)return;
    const printable=window.open("","_blank","width=800,height=900");
    if(!printable){setStatus("Allow pop-ups, or share the plan link and print it from your browser.");return;}
    const doc=printable.document;
    doc.title=venue.name+" match-day plan";
    function line(tag:string,text:string){const item=doc.createElement(tag);item.textContent=text;doc.body.append(item);}
    line("h1",venue.name+" match-day plan");
    line("p","Event date: "+plan.input.date+". Arrival: "+plan.input.arrival+". Return: "+plan.input.return+".");
    line("p",plan.people+" adult(s), "+plan.rooms+" room(s), "+plan.airport+".");
    line("p",config?.metro||"Check official transport advice.");
    line("p","Confirm ticket seller, seat and gate; check last service and event pickup restrictions.");
    line("p","This guide is not proof of an event, reservation or available ticket.");
    if(sharePath){
      const link=doc.createElement("a");link.href=new URL(sharePath,window.location.origin).href;
      link.textContent="Reopen this plan and booking links";doc.body.append(link);
    }
    printable.focus();printable.print();
  }
  return <section id="match-day-plan" className="gth-glass mt-6 scroll-mt-24 rounded-2xl border border-[var(--border)] p-5 sm:p-7" aria-labelledby="match-day-title">
    <p className="text-xs font-bold uppercase tracking-widest text-[var(--gold)]">Airport to stadium</p>
    <h2 id="match-day-title" className="mt-2 text-2xl font-bold">Plan your {venue.name} match day</h2>
    <p className="mt-2 text-sm text-[var(--text-soft)]">One plan for your tickets, airport transfer, stay and return. Your dates are for planning, not evidence of a scheduled match.</p>
    <form className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={event=>{
      event.preventDefault();
      const resolved=resolveMatchDayPlan(draft,venue.slug,today||venueToday(venue.timeZone));
      setPlan(resolved);
      setStatus(resolved?"Plan ready. Check each option below.":"Use a valid trip within the next year. Arrival must be on or before the event, return on or after it, and rooms cannot exceed adults.");
      if(resolved)record("plan_created",venue.slug);
    }}>
      <label>Event date<input required type="date" min={today||undefined} className={fieldStyle} value={draft.date} onChange={e=>change("date",e.target.value)}/></label>
      <label>Arrival date<input required type="date" min={today||undefined} className={fieldStyle} value={draft.arrival} onChange={e=>change("arrival",e.target.value)}/></label>
      <label>Return date<input required type="date" min={draft.date||today||undefined} className={fieldStyle} value={draft.return} onChange={e=>change("return",e.target.value)}/></label>
      <label>Arrival and return airport<select required className={fieldStyle} value={draft.pickup} onChange={e=>change("pickup",e.target.value)}>
        <option value="">Choose your airport or terminal</option>{Object.entries(config.options).map(([code,label])=><option key={code} value={code}>{code} · {label}</option>)}
      </select></label>
      <label>Adults<select aria-label="Adults" className={fieldStyle} value={draft.people} onChange={e=>change("people",e.target.value)}>{Array.from({length:8},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label>
      <label>Rooms<select aria-label="Rooms" className={fieldStyle} value={draft.rooms} onChange={e=>change("rooms",e.target.value)}>{Array.from({length:8},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label>
      <button type="submit" className="gth-btn-gold min-h-11 rounded-xl px-4">Build my match-day plan</button>
    </form>
    <p role="status" className="mt-3 text-sm">{status}</p>
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      <section className="rounded-xl border border-[var(--border)] p-4">
        <h3 className="font-semibold">1. Check the event and ticket source</h3>
        <p className="mt-1 text-sm text-[var(--text-soft)]">Open the organizer’s listing for your date. This planner does not verify that tickets are on sale.</p>
        <a className="mt-2 block underline" href={venue.schedule.url} onClick={()=>record("booking_link_opened",venue.slug,"ticket_source")}>{venue.schedule.label}</a>
        {venue.tickets&&<a className="mt-2 block underline" href={venue.tickets.url}>{venue.tickets.label}</a>}
        {venue.seatMap&&<a className="mt-2 block underline" href={venue.seatMap.url}>{venue.seatMap.label}</a>}
      </section>
      <section className="rounded-xl border border-[var(--border)] p-4">
        <h3 className="font-semibold">2. Airport to stadium</h3>
        <p className="mt-1 text-sm text-[var(--text-soft)]">{config.metro}</p>
        <a className="mt-2 block underline" href={config.source}>Official travel information</a>
        <a className="mt-2 block underline" href={matchDayDirections(config.transit,venueName,"walking")}>Walking directions from {config.transit}</a>
        {plan&&<a className="mt-2 block underline" href={matchDayDirections(plan.airport,venueName,"transit")}>Transit directions from your airport</a>}
        {arrival&&<a className="mt-2 block underline" href={arrival} onClick={()=>record("booking_link_opened",venue.slug,"arrival_transfer")}>Open prefilled arrival transfer</a>}
      </section>
      <section className="rounded-xl border border-[var(--border)] p-4">
        <h3 className="font-semibold">3. Stay</h3>
        {!plan?<p className="mt-1 text-sm">Build a plan to open your stay dates and party size.</p>:stay?
          <><p className="mt-1 text-sm">{plan.input.arrival} to {plan.input.return} · {plan.people} adults · {plan.rooms} room(s). Check the map and cancellation terms before booking.</p>
          {venue.slug==="eden-gardens"&&<p className="mt-1 text-sm">Dates and guests are carried; choose Kolkata in the provider picker if it is not set.</p>}
          <a className="mt-2 block underline" href={stay} rel="sponsored" onClick={()=>record("booking_link_opened",venue.slug,"hotel")}>Check stays for these dates</a></>:
          <p className="mt-1 text-sm">Same-day return selected, so no room dates were added.</p>}
      </section>
      <section className="rounded-xl border border-[var(--border)] p-4">
        <h3 className="font-semibold">4. Plan your return</h3>
        <p className="mt-1 text-sm">Check the last train, official road restrictions, and the pickup point permitted after the event. If staying overnight, route from your confirmed hotel instead.</p>
        {plan&&<a className="mt-2 block underline" href={matchDayDirections(venueName,plan.airport,"transit")}>Transit directions back to your airport</a>}
        {back&&<a className="mt-2 block underline" href={back} onClick={()=>record("booking_link_opened",venue.slug,"return_transfer")}>Open prefilled return transfer</a>}
      </section>
    </div>
    {sharePath&&<div className="mt-4 flex flex-wrap items-center gap-4">
      <button type="button" onClick={share} className="gth-btn min-h-11 rounded-xl px-4">Share this plan</button>
      <a className="underline" href={sharePath}>Open shareable plan link</a>
      <button type="button" onClick={printPlan} className="gth-btn min-h-11 rounded-xl px-4">Print or save plan as PDF</button>
    </div>}
  </section>;
}
