"use client";
import {useState} from "react";
import Link from "next/link";

type Brief={notes:string[];channels:{name:string;href:string}[]};
export default function MemberAccess({slug}:{slug?:string}){
  const [busy,setBusy]=useState(false);
  const [login,setLogin]=useState(false);
  const [message,setMessage]=useState("");
  const [brief,setBrief]=useState<Brief|null>(null);
  async function open(email?:string){
    if(busy)return;
    setBusy(true);setMessage("");setBrief(null);
    try{
      const {supabase}=await import("@/lib/supabase");
      if(email!==undefined){
        if(email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)){setMessage("Enter a valid email.");return;}
        const {error}=await supabase.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:window.location.origin+window.location.pathname}});
        setMessage(error?"Sign-in unavailable. Check your address or try later.":"Check your inbox, then open VIP again.");
        return;
      }
      const token=(await supabase.auth.getSession()).data.session?.access_token;
      if(!token){setLogin(true);return;}
      const res=await fetch("/api/sports/members",{method:"POST",cache:"no-store",redirect:"error",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({slug})});
      if(res.status===401){setLogin(true);return;}
      if(!res.ok){setMessage(res.status===403?"An active Sports VIP membership is required.":res.status===404?"This fixture is no longer available.":"Please try again later.");return;}
      setLogin(false);setBrief(await res.json());
    }catch{setMessage("Member access is temporarily unavailable.");}
    finally{setBusy(false);}
  }
  return <section className="gth-glass min-w-0 space-y-3 rounded-3xl border border-[var(--border)] p-5">
    <h2 className="text-xl font-bold">Sports VIP</h2>
    <p className="text-sm">Match-day analysis and private Telegram or WhatsApp alerts. Channel access requires approval.</p>
    <div className="flex flex-wrap gap-3"><button type="button" className="gth-btn gth-btn-gold" disabled={busy} onClick={()=>open()}>{busy?"Checking…":slug?"Open VIP analysis":"Open VIP alerts"}</button>
      <Link href="/contact" prefetch={false} className="inline-flex min-h-11 items-center underline">Ask about VIP membership</Link></div>
    {login&&<form className="grid gap-2" onSubmit={e=>{e.preventDefault();void open(String(new FormData(e.currentTarget).get("email")||"").trim());}}>
      <label>Member email<input className="block min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-[var(--text)]" name="email" type="email" autoComplete="email" required maxLength={254}/></label>
      <button className="gth-btn" disabled={busy}>Email my sign-in link</button>
    </form>}
    <div role="status" className="space-y-2 text-sm">{message}
      {brief?.notes.map(note=><p key={note}>{note}</p>)}
      {brief?.channels.map(c=><a className="gth-btn mr-2 inline-flex" key={c.name} href={c.href} target="_blank" rel="noopener noreferrer">Request {c.name} access</a>)}
      {brief&&!brief.channels.length&&<p>Private channel invitations are currently unavailable.</p>}
    </div>
  </section>;
}
