"use client";
import {useState} from "react";
import AppSheet from "./AppSheet";
import {APP_LANGUAGES} from "@/lib/mobile/display-preferences";
import {HOTEL_CURRENCY_OPTIONS} from "@/lib/travel/hotel-currency";
import useAppDisplay from "./useAppDisplay";

/** The exact same global glass control as ThemeToggle. The native select
 * provides its keyboard/menu behavior; no second button palette or stylesheet.
 */
export default function AppDisplayPicker(){
 const {currency,language,ready,update}=useAppDisplay();
 const [panel,setPanel]=useState<"currency"|"language"|null>(null);
 const selectedLanguage=APP_LANGUAGES.find(item=>item.code===language)!;
 const control="gth-glass relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--gold)]";
 return <>
  <button type="button" aria-label="App currency" aria-haspopup="dialog" aria-expanded={panel==="currency"} onClick={()=>setPanel("currency")} disabled={!ready} className={control} title={`Currency: ${currency}`}>
   <span aria-hidden="true" className="text-[11px] font-semibold">{currency}</span>
  </button>
  <button type="button" aria-label="App language" aria-haspopup="dialog" aria-expanded={panel==="language"} onClick={()=>setPanel("language")} disabled={!ready} className={control} title={`Navigation language: ${selectedLanguage.name}`}>
   <span aria-hidden="true" className="text-[11px] font-semibold">{selectedLanguage.short}</span>
  </button>
  <AppSheet title={panel==="currency"?"Your currency":"Navigation language"} open={panel!==null} onClose={()=>setPanel(null)}>
   {panel==="currency"?<label className="block text-sm font-semibold">Choose currency<select aria-label="Choose currency" value={currency} onChange={event=>update({currency:event.target.value})} className="gth-input mt-2 min-h-12 w-full scheme-light dark:scheme-dark">{HOTEL_CURRENCY_OPTIONS.map(option=><option key={option.code} value={option.code}>{option.code} · {option.name}</option>)}</select></label>:<label className="block text-sm font-semibold">Choose navigation language<select aria-label="Choose navigation language" value={language} onChange={event=>update({language:event.target.value as typeof language})} className="gth-input mt-2 min-h-12 w-full scheme-light dark:scheme-dark">
    {APP_LANGUAGES.map(option=><option key={option.code} value={option.code}>{option.name}</option>)}
   </select></label>}
   <p className="mt-4 text-xs leading-5 text-[var(--text-soft)]">Preferences are saved on this device. Supplier checkout and source records keep their supported languages and currencies.</p>
   <button type="button" className="gth-btn-gold mt-4 min-h-11 w-full" onClick={()=>setPanel(null)}>Done</button>
  </AppSheet>
 </>;
}
