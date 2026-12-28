"use client";
import {useEffect,useId,useRef,useState} from "react";
import {useRouter,usePathname} from "next/navigation";
import {Check,ChevronDown,MapPin} from "lucide-react";
import {useLocation} from "@/context/LocationContext";
import {CAMPUS_DIRECTORY} from "@/config/campuses";

export default function HeaderCampusPicker(){
 const {campusObj,setSelectedCampus}=useLocation();
 const router=useRouter(),pathname=usePathname(),id=useId();
 const [open,setOpen]=useState(false);
 const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),options=useRef<HTMLButtonElement[]>([]);
 useEffect(()=>{setOpen(false);},[pathname]);
 useEffect(()=>{
  if(!open)return;
  const selected=CAMPUS_DIRECTORY.findIndex(c=>c.id===campusObj.id);
  options.current[Math.max(0,selected)]?.focus();
  const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};
  document.addEventListener("pointerdown",outside);
  return()=>document.removeEventListener("pointerdown",outside);
 },[open,campusObj.id]);
 function close(){setOpen(false);trigger.current?.focus();}
 function choose(name:string){close();setSelectedCampus(name);router.refresh();}
 return <div className="exown-campus-picker" ref={root} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOpen(false);}} onKeyDown={e=>{
   if(e.key==="Escape"&&open){e.preventDefault();e.stopPropagation();close();}
   if(!open)return;
   const index=options.current.findIndex(el=>el===document.activeElement);
   if(["ArrowDown","ArrowUp","Home","End"].includes(e.key)){e.preventDefault();const last=CAMPUS_DIRECTORY.length-1;const next=e.key==="Home"?0:e.key==="End"?last:e.key==="ArrowDown"?(index+1)%(last+1):(index<=0?last:index-1);options.current[next]?.focus();}
 }}>
  <button type="button" ref={trigger} className="exown-campus-trigger" aria-label="Select campus" aria-expanded={open} aria-controls={open?id:undefined} onClick={()=>setOpen(v=>!v)}><MapPin size={16} aria-hidden="true"/><span>{campusObj.shortName}</span><ChevronDown size={14} aria-hidden="true" className={open?"is-open":""}/></button>
  {open&&<div id={id} className="exown-campus-options" role="group" aria-label="Choose your campus">
   <p>Choose campus</p>
   {CAMPUS_DIRECTORY.map((campus,index)=><button key={campus.id} ref={el=>{if(el)options.current[index]=el;}} type="button" aria-pressed={campus.id===campusObj.id} onClick={()=>choose(campus.name)}><span>{campus.shortName}</span>{campus.id===campusObj.id&&<Check size={17} aria-hidden="true"/>}</button>)}
  </div>}
 </div>;
}
