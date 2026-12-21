"use client";
import Link from "next/link";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {supabase} from "@/lib/supabase";
import {desks,keys,total,active,exportRows,type Desk,type Entry,type Snapshot,type Order} from "@/lib/business/model";

const input="block mt-1 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-[var(--text)]";
const panel="gth-glass min-w-0 rounded-3xl border border-[var(--border)] p-5 sm:p-6";
const button="gth-btn min-h-11 px-4";
const primary="gth-btn-gold min-h-11 px-4";
const currencies=Intl.supportedValuesOf("currency");
const dateKey=()=>{const now=new Date();return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)};
function download(items:Entry[],desk:Desk) {
  const href=URL.createObjectURL(new Blob(["\uFEFF",exportRows(items,desk)],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");
  link.download="gth-"+desk+".csv";link.href=href;link.click();
  setTimeout(()=>URL.revokeObjectURL(href),1000);
}
async function request(token:string,page:number,body?:object){
  const res=await fetch("/api/business?page="+page,{cache:"no-store",method:body?"POST":"GET",
    headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:body?JSON.stringify(body):undefined});
  const data=await res.json().catch(()=>null);
  if(!res.ok||!data)throw new Error(data?.error||"Could not reach your workspace.");
  return data;
}
export default function BusinessDesk(){
  const [desk,select]=useState<Desk>("estate");
  const [session,setSession]=useState<string|null>(null);
  const [demo,preview]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,say]=useState("");
  const [error,fail]=useState("");
  const [email,setEmail]=useState("");
  const [rows,setRows]=useState<Snapshot|null>(null);
  const [page,setPage]=useState(0);
  const [editing,edit]=useState<Entry|null>(null);
  const [filter,search]=useState("");
  const [step,filterStage]=useState("");
  const [reload,refresh]=useState(0);
  const generation=useRef(0);
  useEffect(()=>{
    const {data}=supabase.auth.onAuthStateChange((_event,s)=>{
      generation.current++;
      preview(false);setRows(null);edit(null);setPage(0);search("");filterStage("");say("");fail("");setBusy(false);
      setSession(s?.access_token||"");
    });
    return ()=>{generation.current++;data.subscription.unsubscribe()};
  },[]);
  useEffect(()=>{
    if(!session)return;
    const id=++generation.current;
    setBusy(true);fail("");
    request(session,page).then(data=>{if(id===generation.current)setRows(data)})
      .catch(()=>{if(id===generation.current)fail("Could not load your desk. Please retry or sign in again.")})
      .finally(()=>{if(id===generation.current)setBusy(false)});
  },[session,page,reload]);
  async function signIn(e:FormEvent){
    e.preventDefault();setBusy(true);fail("");say("");
    try{
      const {error}=await supabase.auth.signInWithOtp({email:email.trim(),options:{emailRedirectTo:window.location.origin+"/business"}});
      if(error)throw error;
      say("Check your email for the secure sign-in link.");
    }catch{fail("Unable to send the sign-in link. Check your email address and try again later.")}
    finally{setBusy(false)}
  }
  function exitDemo(){
    preview(false);setRows(null);edit(null);search("");filterStage("");say("");fail("");
  }
  async function send(body:Record<string,unknown>,success:string){
    if(demo&&rows){
      const {parse}=await import("@/lib/business/input");
      try{
        const action=parse(body,false);
        const entries=rows.entries;
        if(action.action==="save"){
          if(!action.previous&&entries.filter(x=>x.desk===desk).length>=5){
            fail("Demo limit reached. Remove a record to try another.");return false;
          }
          const record={...action.row,id:action.previous?.id||crypto.randomUUID(),version:(action.previous?.version||0)+1};
          setRows({...rows,entries:[...entries.filter(x=>x.id!==record.id),record].sort((a,b)=>a.due.localeCompare(b.due))});
        }else if(action.action==="remove"){
          setRows({...rows,entries:entries.filter(x=>x.id!==action.id)});
        }else return false;
        edit(null);fail("");say("Demo updated in this tab only.");return true;
      }catch{fail("Check the supplied fields.");return false}
    }
    if(!session||busy)return false;
    const id=generation.current;
    setBusy(true);fail("");say("");
    try{
      await request(session,page,body);
      if(id!==generation.current)return false;
      say(success);edit(null);refresh(n=>n+1);return true;
    }catch(e){
      if(id===generation.current){fail(e instanceof Error?e.message:"Could not save changes.");setBusy(false)}
      return false;
    }
  }
  const d=desks[desk];
  const items=rows?.entries.filter(x=>x.desk===desk)||[];
  const plan=rows?.orders.find(x=>x.desk===desk&&(active(x)||x.status==="requested"||x.status==="invoiced"));
  const paid=plan&&active(plan);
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
        <Link className={button} href={d.link}>{d.action}</Link>
        {session&&<button className={button} onClick={async()=>{
          const result=await supabase.auth.signOut({scope:"local"});
          if(result.error)fail("Could not sign out. Please retry.");
        }}>Sign out</button>}
      </div>
    </div>
    <div aria-live="polite">{busy&&<p>Working…</p>}{message&&<p className="mb-4 font-medium">{message}</p>}</div>
    {error&&<p role="alert" className="mb-4">{error} {session&&<button className="underline" onClick={()=>refresh(n=>n+1)}>Reload</button>}</p>}
    {session===null&&<p>Checking your session…</p>}
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      {session===""&&!demo&&<form className={panel} onSubmit={signIn}>
        <h3 className="text-xl font-semibold">Start a private desk</h3>
        <p className="my-3 text-sm leading-6">Track {d.title.toLowerCase()}, {d.date.toLowerCase()} and {d.amount.toLowerCase()}. Export your records anytime. No card needed.</p>
        <label>Work email<input className={input} type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>
        <button disabled={busy} className={primary+" mt-4"}>Email my sign-in link</button>
        <button type="button" disabled={busy} className={button+" mt-4"} onClick={()=>{
          setRows({entries:[],orders:[],admin:false,queue:[]});preview(true);fail("");say("");
        }}>Try a temporary demo</button>
      </form>}
      {rows&&<section className="min-w-0 space-y-5">
        {demo&&<div className={panel}><strong>Temporary demo</strong>
          <p className="my-2 text-sm">Use sample data only. Your demo records disappear when you leave or refresh. Export a copy before leaving.</p>
          <button className={button} onClick={()=>{if(!items.length&&!rows.entries.length||confirm("Clear all demo records and sign in?"))exitDemo()}}>Exit demo and sign in</button>
        </div>}
        <div className="grid grid-cols-3 gap-2">
          {[[items.length+"/"+(paid?200:5),"Records"],[items.filter(x=>x.step<3&&x.due<=today).length,"Due now"],[items.filter(x=>x.step===3).length,"Closed"]].map(([count,label])=>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3" key={label}><strong className="block text-xl">{count}</strong>{label}</div>)}
        </div>
        <form id="entry" className={panel} key={desk+(editing?.id||"")} onSubmit={async e=>{
          e.preventDefault();
          const form=e.currentTarget;
          const data=Object.fromEntries(new FormData(form));
          const ok=await send({action:"save",desk,...data,step:Number(data.step),amount:Number(data.amount),units:Number(data.units||1),
            ...(editing?{id:editing.id,version:editing.version}:{})},"Saved to your private desk.");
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
          <button className={button} disabled={!filtered.length} onClick={()=>download(filtered,desk)}>Export CSV</button>
        </div>
        {!filtered.length&&<p>{items.length?"No matching records.":"Add your first record above. Only you can see this list."}</p>}
        {filtered.map(x=><article className={panel+" break-words"} key={x.id}>
          <p className="text-sm">{d.steps[x.step]} · {d.date} {x.due} {x.step<3&&x.due<today&&"· Overdue"}</p>
          <h3 className="mt-2 text-xl font-semibold">{x.title}</h3>
          <p>{x.place} · {x.currency} {total(x).toLocaleString("en-IN",{maximumFractionDigits:2})}{desk==="travel"&&" · "+x.units+" travellers"}</p>
          <p className="my-3">{x.notes}</p>
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} className={button} onClick={()=>{edit(x);document.getElementById("entry")?.scrollIntoView()}}>Edit</button>
            {desk==="travel"&&<button className={button} onClick={async()=>{
              try{await navigator.clipboard.writeText([x.title,x.place,x.units+" × "+x.currency+" "+x.amount,"Estimate "+x.currency+" "+total(x),"Subject to availability. No booking has been made."].join("\n"));say("Quote copied without private notes.")}
              catch{fail("Clipboard unavailable. Use CSV export instead.")}
            }}>Copy quote</button>}
            <button disabled={busy} className={button} onClick={()=>{if(confirm("Delete this private record permanently?"))void send({action:"remove",id:x.id,version:x.version},"Record deleted.")}}>Delete</button>
          </div>
        </article>)}
      </section>}
      <aside className={panel}>
        <p className="text-xs font-semibold uppercase tracking-widest">{d.name} Pro</p>
        <h3 className="my-3 text-2xl font-semibold">₹{plan?.price_inr??d.price} <span className="text-sm">for 30 days</span></h3>
        <p className="text-sm leading-6">Keep up to 200 records in this desk. No automatic renewal. After expiry you can still read, edit, export and remove your records.</p>
        <p className="my-4 text-sm">Private software only. No listing publication, bid submission or travel booking.</p>
        {rows&&!demo&&(paid?<p>Active until {plan?.expires_at?.slice(0,10)} UTC</p>:plan?<p className="break-words">{plan.invoice?"Invoice "+plan.invoice+" issued. Awaiting payment verification.":"Request received. We will contact your account email."}</p>:
          <><button disabled={busy} className={primary} onClick={()=>void send({action:"order",desk},"Invoice requested. No payment taken.")}>Request an invoice</button>
          <p className="mt-3 text-sm">We use your account email for billing. Review the final terms before paying. Access starts after payment verification.</p></>)}
      </aside>
    </div>
    {rows?.admin&&<section className={panel+" mt-8"}>
      <h2 className="text-xl font-semibold">Billing review</h2>
      <p>Send invoices separately. Verify cleared funds against the invoice before activation. Enter a unique reference only.</p>
      {rows.queue.map(o=><Billing key={o.id+o.status} order={o} busy={busy} send={send}/>)}
      <button className={button} disabled={busy||!page} onClick={()=>setPage(page-1)}>Previous</button>
      <button className={button} disabled={busy||rows.queue.length<30} onClick={()=>setPage(page+1)}>Next</button>
    </section>}
  </>;
}

function Billing({order:o,busy,send}:{order:Order;busy:boolean;send:(b:Record<string,unknown>,m:string)=>Promise<boolean>}){
  const [reference,set]=useState("");
  const actions=o.status==="requested"?["invoiced","cancelled"]:o.status==="invoiced"?["paid","cancelled"]:active(o)?["revoked"]:[];
  return <article className="my-4 break-words border-t border-[var(--border)] py-4">
    <p>{o.email} · {desks[o.desk].name} · ₹{o.price_inr} · {o.status} {o.invoice} {o.expires_at?.slice(0,10)}</p>
    {actions.length>0&&<><label>Invoice, payment or decision reference<input className={input} value={reference} maxLength={64} onChange={e=>set(e.target.value)}/></label>
    {actions.map(status=><button key={status} disabled={busy||!reference.trim()} className={button+" mt-2"} onClick={()=>{
      if(confirm("Mark "+o.email+" "+desks[o.desk].name+" "+status+" for ₹"+o.price_inr+"?"))void send({action:"billing",id:o.id,status,reference},"Order updated.");
    }}>{status==="paid"?"Confirm payment and activate":"Mark "+status}</button>)}</>}
  </article>
}
