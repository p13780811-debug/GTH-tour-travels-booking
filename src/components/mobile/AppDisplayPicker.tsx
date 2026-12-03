"use client";
import {APP_LANGUAGES} from "@/lib/mobile/display-preferences";
import {HOTEL_CURRENCY_OPTIONS} from "@/lib/travel/hotel-currency";
import useAppDisplay from "./useAppDisplay";

/** The exact same global glass control as ThemeToggle. The native select
 * provides its keyboard/menu behavior; no second button palette or stylesheet.
 */
export default function AppDisplayPicker(){
 const {currency,language,ready,update}=useAppDisplay();
 const selectedLanguage=APP_LANGUAGES.find(item=>item.code===language)!;
 const control="gth-glass relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--gold)]";
 const native="absolute inset-0 h-full w-full cursor-pointer rounded-full opacity-0 scheme-light dark:scheme-dark";
 return <>
  <label className={control} title={`Currency: ${currency}`}>
   <span aria-hidden="true" className="text-[11px] font-semibold">{currency}</span>
   <select aria-label="App currency" value={currency} disabled={!ready} onChange={event=>update({currency:event.target.value})} className={native}>
    {HOTEL_CURRENCY_OPTIONS.map(option=><option key={option.code} value={option.code}>{option.code} · {option.name}</option>)}
   </select>
  </label>
  <label className={control} title={`Navigation language: ${selectedLanguage.name}`}>
   <span aria-hidden="true" className="text-[11px] font-semibold">{selectedLanguage.short}</span>
   <select aria-label="App language" value={language} disabled={!ready} onChange={event=>update({language:event.target.value as typeof language})} className={native}>
    {APP_LANGUAGES.map(option=><option key={option.code} value={option.code}>{option.name}</option>)}
   </select>
  </label>
 </>;
}
