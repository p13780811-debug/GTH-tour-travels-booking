"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {desks,keys,total,exportRows,type Desk,type Entry} from "@/lib/business/model";
import {parse,restore,calendar,archive,limit} from "@/lib/business/input";

const input="block mt-1 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-[var(--text)]";
const panel="gth-glass min-w-0 rounded-3xl border border-[var(--border)] p-5 sm:p-6";
const button="gth-btn min-h-11 px-4";
const primary="gth-btn-gold min-h-11 px-4";
const currencies=Intl.supportedValuesOf("currency");
const dateKey=()=>{const now=new Date();return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)};
function saveFile(content:string,name:string,type:string){
  const href=URL.createObjectURL(new Blob([content],{type}));
  const link=document.createElement("a");
  link.download=name;link.href=href;link.click();
  setTimeout(()=>URL.revokeObjectURL(href),30000);
}
export default function BusinessDesk({support}:{support:string}){
  const [desk,select]=useState<Desk>("estate");
  const [entries,setEntries]=useState<Entry[]>([]);
  const [started,start]=useState(false);
  const [dirty,changed]=useState(false);
  const [busy,setBusy]=useState(true);
  // Keep controls inert until their click handlers are attached.
  useEffect(()=>{setBusy(false)},[]);
  const [message,say]=useState("");
  const [error,fail]=useState("");
  const [editing,edit]=useState<Entry|null>(null);
  const [filter,search]=useState("");
  const [step,filterStage]=useState("");
  useEffect(()=>{
    if(!dirty)return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true};
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[dirty]);
  function save(){
    saveFile(archive(entries),"gth-desks-"+dateKey()+".json","application/json");
    changed(false);say("Download requested. Check the file before leaving.");
  }
  async function open(file:File){
    setBusy(true);say("");fail("");
    try{
      if(file.size>4000000)throw Error();
      const records=restore(await file.text());
      if(entries.length&&!confirm("Replace the records in all three desks with this file?"))return;
      setEntries(records);edit(null);select(records[0]?.desk||"estate");search("");filterStage("");
      start(true);changed(false);say("Opened "+records.length+" records.");
    }catch{fail("Choose a valid GTH desk backup under 4 MB. Your current records are unchanged.")}
    finally{setBusy(false)}
  }
  function send(body:Record<string,unknown>,success:string){
    try{
      const action=parse(body);
        if(action.action==="save"){
          if(!action.previous&&entries.filter(x=>x.desk===desk).length>=limit){
            fail("This desk is full. Save a backup before removing any records.");return false;
          }
          const record={...action.row,id:action.previous?.id||crypto.randomUUID(),version:(action.previous?.version||0)+1};
          setEntries([...entries.filter(x=>x.id!==record.id),record].sort((a,b)=>a.due.localeCompare(b.due)));
        }else if(action.action==="remove"){
          setEntries(entries.filter(x=>x.id!==action.id));
        }else return false;
      edit(null);fail("");say(success+" Save a backup before closing.");changed(true);return true;
    }catch{fail("Check the supplied fields. Use plain text and a valid date.");return false}
  }
  const d=desks[desk];
  const items=entries.filter(x=>x.desk===desk);
  const filtered=items.filter(x=>(!step||String(x.step)===step)&&
    [x.title,x.place,x.notes].join(" ").toLowerCase().includes(filter.toLowerCase().trim()));
  const today=dateKey();
  return <>
    <div className="my-7 grid gap-3 md:grid-cols-3">
      {keys.map(key=><button key={key} type="button" aria-pressed={desk===key} disabled={busy}
        className={panel+" text-left "+(desk===key?"ring-2 ring-[var(--gold)]":"")}
        onClick={()=>{select(key);edit(null);search("");filterStage("");say("");fail("")}}>
        <span className="block text-xs uppercase tracking-widest">{desks[key].scope}</span>
        <strong className="my-2 block text-xl">{desks[key].name}</strong>
        <span className="block text-sm leading-6">{desks[key].pitch}</span>
      </button>)}
    </div>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl font-semibold">{d.name} desk</h2>
      <div className="flex flex-wrap items-center gap-3">
        <Link className={button} href={d.link} target="_blank" rel="noopener noreferrer">{d.action}</Link>
      </div>
    </div>
    <div aria-live="polite">{busy&&<p>Working…</p>}{message&&<p className="mb-4 font-medium">{message}</p>}</div>
    {error&&<p role="alert" className="mb-4">{error}</p>}
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section className="min-w-0 space-y-5">
        <div className={panel}>
          <strong>Work on this device</strong>
          <p className="my-3 text-sm leading-6">Records stay in this tab until you refresh or leave. Save all desks as one file and reopen it later. Files are unencrypted. Keep them private and use reference numbers instead of personal details.</p>
          <div className="flex flex-wrap gap-3">
            {!started&&<button disabled={busy} className={primary} onClick={()=>start(true)}>Open free desk</button>}
            {started&&<button className={primary} disabled={busy||!entries.length} onClick={save}>Save all desks</button>}
            <label className={button+" relative cursor-pointer overflow-hidden focus-within:ring-2"}>Open saved file<input type="file" className="sr-only" accept=".json,application/json" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void open(file)}}/></label>
          </div>
          {dirty&&<p className="mt-3 text-sm" role="status">Unsaved changes</p>}
        </div>
        {started&&<>
        <div className="grid grid-cols-3 gap-2">
          {[[items.length+"/"+limit,"Records"],[items.filter(x=>x.step<3&&x.due<=today).length,"Due now"],[items.filter(x=>x.step===3).length,"Closed"]].map(([count,label])=>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3" key={label}><strong className="block text-xl">{count}</strong>{label}</div>)}
        </div>
        <form id="entry" className={panel} key={desk+(editing?.id||"")} onSubmit={async e=>{
          e.preventDefault();
          const form=e.currentTarget;
          const data=Object.fromEntries(new FormData(form));
          const ok=send({action:"save",desk,...data,step:Number(data.step),amount:Number(data.amount),units:Number(data.units||1),
            ...(editing?{id:editing.id,version:editing.version}:{})},"Record saved in this tab.");
          if(ok)form.reset();
        }}>
          <h3 className="text-xl font-semibold">{editing?"Edit record":"New record"}</h3>
          <fieldset disabled={busy} className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2">
            <label>{d.title}<input className={input} required name="title" maxLength={100} defaultValue={editing?.title}/></label>
            <label>{d.place}<input className={input} required name="place" maxLength={80} defaultValue={editing?.place}/></label>
            <label>{d.date}<input className={input} type="date" name="due" min="2000-01-01" max="2099-12-31" defaultValue={editing?.due||today} required/></label>
            <label>Stage<select className={input} name="step" defaultValue={editing?.step||0}>{d.steps.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label>
            <label>{d.amount}<input className={input} type="number" min="0" max="99999999999" step="0.01" required name="amount" defaultValue={editing?.amount}/></label>
            <label>Currency<select className={input} name="currency" defaultValue={editing?.currency||"INR"}>{(desk==="estate"?["INR"]:currencies).map(c=><option key={c}>{c}</option>)}</select></label>
            {desk==="travel"&&<label>Travellers<input className={input} type="number" name="units" required defaultValue={editing?.units||1} min={1} max={500}/></label>}
            <label className="sm:col-span-2">Next action or notes<input className={input} name="notes" maxLength={500} defaultValue={editing?.notes}/></label>
            <div className="flex flex-wrap gap-2 sm:col-span-2"><button className={primary}>{editing?"Save changes":"Add record"}</button>
              {editing&&<button type="button" className={button} onClick={()=>edit(null)}>Cancel</button>}</div>
          </fieldset>
        </form>
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1">Search records<input type="search" value={filter} onChange={e=>search(e.target.value)} className={input}/></label>
          <label>Filter stage<select className={input} value={step} onChange={e=>filterStage(e.target.value)}><option value="">All stages</option>{d.steps.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label>
          <button className={button} disabled={!filtered.length} onClick={()=>saveFile("\uFEFF"+exportRows(filtered,desk),"gth-"+desk+".csv","text/csv;charset=utf-8")}>Export CSV</button>
        </div>
        {!filtered.length&&<p>{items.length?"No matching records.":"Add your first record above. Use a reference number."}</p>}
        {filtered.map(x=><article className={panel+" break-words"} key={x.id}>
          <p className="text-sm">{d.steps[x.step]} · {d.date} {x.due} {x.step<3&&x.due<today&&"· Overdue"}</p>
          <h3 className="mt-2 text-xl font-semibold">{x.title}</h3>
          <p>{x.place} · {x.currency} {total(x).toLocaleString("en-IN",{maximumFractionDigits:2})}{desk==="travel"&&" · "+x.units+" travellers"}</p>
          <p className="my-3">{x.notes}</p>
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} className={button} onClick={()=>{edit(x);document.getElementById("entry")?.scrollIntoView()}}>Edit</button>
            {x.step<3&&<button className={button} onClick={()=>saveFile(calendar(x),"gth-"+desk+".ics","text/calendar;charset=utf-8")}>Add to calendar</button>}
            {desk==="travel"&&<button className={button} onClick={async()=>{
              try{await navigator.clipboard.writeText([x.title,x.place,x.units+" × "+x.currency+" "+x.amount,"Estimate "+x.currency+" "+total(x),"Subject to availability. No booking has been made."].join("\n"));say("Quote copied without private notes.")}
              catch{fail("Clipboard unavailable. Use CSV export instead.")}
            }}>Copy quote</button>}
            <button disabled={busy} className={button} onClick={()=>{if(confirm("Delete this private record permanently?"))void send({action:"remove",id:x.id,version:x.version},"Record deleted.")}}>Delete</button>
          </div>
        </article>)}
      </>}
      </section>
      <aside className={panel}>
        <p className="text-xs font-semibold uppercase tracking-widest">{d.name} · Pilot</p>
        <h3 className="my-3 text-2xl font-semibold">Free for {limit} records per desk</h3>
        <p className="text-sm leading-6">Need help setting up your workflow? Request a walkthrough or ask about future team plans.</p>
        <a className={primary+" my-4"} href={"mailto:"+support+"?subject="+encodeURIComponent("GTH "+d.name+" desk walkthrough")}>Request a walkthrough</a>
        <p className="break-all text-sm">{support}</p>
        <p className="mt-3 text-sm">No account or payment required. This tool does not publish listings, submit bids or book travel.</p>
      </aside>
    </div>
  </>;
}
