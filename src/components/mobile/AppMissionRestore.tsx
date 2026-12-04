"use client";
import {useEffect,useRef} from "react";
import {useAppExperience} from "./AppExperienceProvider";
/** An explicit continuation URL may reopen its planner, never book or price. */
export default function AppMissionRestore({purpose}:{purpose?:string}){
 const experience=useAppExperience(),opened=useRef(false);
 useEffect(()=>{
  if(opened.current||!experience?.area.country||!experience.area.city||!purpose||!["stay","matchday","business"].includes(purpose))return;
  opened.current=true;experience.mission(purpose as "stay"|"matchday"|"business");
 },[experience,purpose]);
 return null;
}
