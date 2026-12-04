"use client";
import {useEffect} from "react";
import {APP_TEXT,type AppTextKey} from "@/lib/mobile/display-preferences";
import useAppDisplay from "./useAppDisplay";
export default function AppText({id}:{id:AppTextKey}){const {language}=useAppDisplay();return <>{APP_TEXT[language][id]}</>;}
export function AppDisplayDocument(){
 const {language}=useAppDisplay();
 useEffect(()=>{const previous=document.documentElement.lang;document.documentElement.lang=language;return ()=>{document.documentElement.lang=previous;};},[language]);
 return null;
}
