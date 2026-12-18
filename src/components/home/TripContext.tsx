"use client";
import {createContext,useCallback,useContext,useEffect,useState,type ReactNode} from "react";
import {readTrip,restoreTrip,tripKey,type Trip} from "./trip";

const Context=createContext<{trip:Trip|null;save:(input:URLSearchParams|null)=>boolean;temporary:boolean}>({
  trip:null,save:()=>false,temporary:false
});
export const useTrip=()=>useContext(Context);
export function TripProvider({children}:{children:ReactNode}){
  const [trip,setTrip]=useState<Trip|null>(null);
  const [temporary,setTemporary]=useState(false);
  const save=useCallback((input:URLSearchParams|null)=>{
    const next=input&&readTrip(input);
    if(input&&!next)return false;
    setTrip(next);
    try{
      if(next)localStorage.setItem(tripKey,new URLSearchParams(next).toString());
      else localStorage.removeItem(tripKey);
      setTemporary(false);
    }catch{setTemporary(true)}
    return true;
  },[]);
  useEffect(()=>{
    function restore(){
      // Fragments never reach the server, edge key or referrer.
      if(location.hash.startsWith("#trip?")){
        const shared=restoreTrip(location.hash.slice(6));
        history.replaceState(history.state,"",location.pathname+location.search);
        if(shared){save(new URLSearchParams(shared));return;}
      }
      try{
        const raw=localStorage.getItem(tripKey);
        const saved=restoreTrip(raw);
        setTrip(saved);
        if(raw&&!saved)localStorage.removeItem(tripKey);
        if(saved&&raw!==new URLSearchParams(saved).toString())localStorage.setItem(tripKey,new URLSearchParams(saved).toString());
      }catch{setTemporary(true)}
    }
    restore();
    window.addEventListener("pageshow",restore);
    window.addEventListener("hashchange",restore);
    return ()=>{window.removeEventListener("pageshow",restore);window.removeEventListener("hashchange",restore)};
  },[save]);
  return <Context.Provider value={{trip,save,temporary}}>{children}</Context.Provider>;
}
