"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import JourneyNav from "@/components/real-estate/JourneyNav";
import BottomNav from "@/components/mobile/BottomNav";
import LoginModal from "@/components/real-estate/auth/LoginModal";
import { supabase } from "@/lib/supabase";
import { readApiJson } from "@/lib/api-response";

type Claim = { id: string; project_id: number; rera_reference: string; status: string; created_at?: string };


async function token() {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) throw new Error("Sign in to view your history.");
  return data.session.access_token;
}

export default function ClaimProjectPage() {
  const [login,setLogin]=useState(false)
  const [claims,setClaims]=useState<Claim[]>([])
  const [message,setMessage]=useState("Loading history…")
  useEffect(()=>{
    let active=true
    token().then(async access=>{
      const rows=await readApiJson<Claim[]>(await fetch("/api/property-claims",{
        headers:{Authorization:"Bearer "+access},cache:"no-store"
      }))
      if(active){
        setClaims(rows)
        setMessage(rows.length?"":"No previous requests.")
      }
    }).catch(()=>{if(active){setClaims([]);setMessage("Sign in to view your history or try again later.")}})
    return ()=>{active=false}
  },[login])
  return <main className="gth-container px-4 pt-10 pb-28">
    <JourneyNav/>
    <h1 className="mt-3 text-3xl font-bold">Project review history</h1>
    <p role="status">{message}</p>
    {claims.map(item=><p key={item.id}>{item.rera_reference} · {item.status}</p>)}
    <div className="mt-5 flex flex-wrap gap-3">
      <button className="gth-btn" onClick={()=>setLogin(true)}>Sign in</button>
      <Link className="gth-btn-gold" href="/real-estate/post-property">Post an independent property</Link>
    </div>
    {login && <LoginModal onClose={()=>setLogin(false)}/>}
    <BottomNav/>
  </main>
}
