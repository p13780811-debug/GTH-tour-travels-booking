"use client";
import {useState} from "react";


type Brief={notes:string[];source:string};
export default function MemberAccess({slug,requestHref}:{slug:string;requestHref:string}){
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
        setMessage(error?"Sign-in unavailable. Check your address or try later.":"Check your inbox, then open this briefing again.");
        return;
      }
      const token=(await supabase.auth.getSession()).data.session?.access_token;
      if(!token){setLogin(true);return;}
      const res=await fetch("/api/sports/members",{method:"POST",cache:"no-store",redirect:"error",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({slug})});
      if(res.status===401){setLogin(true);return;}
      if(!res.ok){setMessage(res.status===403?"You need a research pass for this match.":res.status===404?"This fixture is no longer available.":"Please try again later.");return;}
      setLogin(false);setBrief(await res.json());
    }catch{setMessage("Member access is temporarily unavailable.");}
    finally{setBusy(false);}
  }
  return <section className="gth-glass min-w-0 space-y-3 rounded-3xl border border-[var(--border)] p-5">
    <h2 className="text-xl font-bold">Single-match research pass</h2>
    <p className="text-sm">Read the full statistical briefing for this fixture. Research cannot guarantee an outcome.</p>
    <div className="flex flex-wrap gap-3"><button type="button" className="gth-btn gth-btn-gold" disabled={busy} onClick={()=>open()}>{busy?"Checking…":"Read my briefing"}</button>
      <a href={requestHref} className="inline-flex min-h-11 items-center underline">Request this match pass</a></div>
    {login&&<form className="grid gap-2" onSubmit={e=>{e.preventDefault();void open(String(new FormData(e.currentTarget).get("email")||"").trim());}}>
      <label>Member email<input className="block min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-[var(--text)]" name="email" type="email" autoComplete="email" required maxLength={254}/></label>
      <button className="gth-btn" disabled={busy}>Email my sign-in link</button>
    </form>}
    <div role="status" className="space-y-2 text-sm">{message}
      {brief?.notes.map(note=><p key={note}>{note}</p>)}
      {brief&&<a className="underline" href={brief.source} target="_blank" rel="noopener noreferrer">Research source</a>}
    </div>
  </section>;
}
