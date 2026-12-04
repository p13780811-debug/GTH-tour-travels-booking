"use client";

import {useEffect,useId,useRef,type ReactNode} from "react";
import {X} from "lucide-react";

/** Native modal focus containment, Escape and focus return; shared token surface. */
export default function AppSheet({title,open,onClose,children,keepMounted=false}:{title:string;open:boolean;onClose:()=>void;children:ReactNode;keepMounted?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null);
 const titleId=useId();
 useEffect(()=>{
  const node=dialog.current;if(!open||!node)return;
  const locked=document.documentElement.classList.contains("overflow-hidden");
  document.documentElement.classList.add("overflow-hidden");node.showModal();
  return ()=>{node.close();if(!locked)document.documentElement.classList.remove("overflow-hidden");};
 },[open]);
 return <dialog ref={dialog} aria-labelledby={titleId} onCancel={event=>{event.preventDefault();onClose();}}
  onClick={event=>{if(event.target===event.currentTarget){const box=event.currentTarget.getBoundingClientRect();if(event.clientY<box.top||event.clientY>box.bottom||event.clientX<box.left||event.clientX>box.right)onClose();}}}
  className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border border-[var(--border)] bg-[var(--card)] p-4 pb-[calc(24px+env(safe-area-inset-bottom))] text-[var(--text)] shadow-[var(--shadow)] transition-[transform,opacity,display] transition-discrete duration-150 starting:translate-y-3 starting:opacity-0 motion-reduce:transition-none backdrop:bg-[var(--bg)]/70 sm:inset-0 sm:m-auto sm:max-w-lg sm:rounded-3xl">
  <header className="mb-4 flex items-center justify-between gap-4"><h2 id={titleId} className="min-w-0 break-words text-lg! font-semibold!">{title}</h2><button type="button" aria-label="Close panel" onClick={onClose} className="gth-glass flex size-11 shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-[var(--gold)]"><X size={20} aria-hidden="true"/></button></header>
  {open||keepMounted?children:null}
 </dialog>;
}
