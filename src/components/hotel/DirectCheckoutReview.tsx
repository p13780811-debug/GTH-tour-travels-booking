"use client";
import {useState} from "react";
export default function DirectCheckoutReview({id,token}:{id:string;token:string}){
 const [status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 const field="mt-1 block min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm";
 async function save(form:FormData,action:"enable"|"disable"){
  if(busy)return;setBusy(true);setStatus("");
  try{
   const r=await fetch("/api/hotels/partner/direct-checkout",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({hotel_id:id,action,checkout_url:form.get("checkout_url"),arrival_param:form.get("arrival_param"),departure_param:form.get("departure_param"),guests_param:form.get("guests_param"),identity_verified:form.get("identity_verified")==="on",checkout_verified:form.get("checkout_verified")==="on"})});
   const result=await r.json();if(!r.ok)throw Error(result.error||"Unable to save direct checkout");
   setStatus(result.enabled?"Direct checkout enabled. Commission remains inactive.":"Direct checkout disabled.");
  }catch(e){setStatus(e instanceof Error?e.message:"Unable to save direct checkout");}finally{setBusy(false);}
 }
 return <form className="mt-4 space-y-3" onSubmit={event=>{event.preventDefault();void save(new FormData(event.currentTarget),"enable");}}>
  <label className="block text-sm">Verified property checkout HTTPS URL<input className={field} name="checkout_url" type="url" maxLength={1000} required placeholder="https://property.example.com/book"/></label>
  <div className="grid gap-3 sm:grid-cols-3">
   <label className="text-sm">Arrival parameter<input className={field} name="arrival_param" maxLength={40} placeholder="Optional"/></label>
   <label className="text-sm">Departure parameter<input className={field} name="departure_param" maxLength={40} placeholder="Optional"/></label>
   <label className="text-sm">Total guest parameter<input className={field} name="guests_param" maxLength={40} placeholder="Optional"/></label>
  </div>
  <p className="text-xs text-[var(--text-soft)]">Optional parameters must accept YYYY-MM-DD and a total guest count. Leave both date fields empty for a link-only checkout. No attribution or payment data is added.</p>
  <label className="flex gap-2 text-sm"><input type="checkbox" name="identity_verified" required/>I verified the exact property and owner authorization.</label>
  <label className="flex gap-2 text-sm"><input type="checkbox" name="checkout_verified" required/>I tested the approved checkout and parameter contract without creating a reservation.</label>
  <div className="flex flex-wrap gap-2"><button type="submit" disabled={busy} className="gth-btn gth-btn-gold min-h-11 px-4">Enable reviewed direct checkout</button><button type="button" disabled={busy} onClick={()=>void save(new FormData(),"disable")} className="gth-btn min-h-11 px-4">Disable direct checkout</button></div>
  <p role="status" className="text-sm">{status}</p>
 </form>;
}
