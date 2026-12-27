"use client";
import {useEffect,useState} from "react";
import {useLocation} from "@/context/LocationContext";
import {resolveCampus} from "@/actions/location";
import CampusSelector from "@/components/ui/CampusSelector";
export default function PostingCampusField({initialId}:{initialId?:string}){
 const {selectedCampus}=useLocation();const [campus,setCampus]=useState<{id:string;name:string}|null>(null),[change,setChange]=useState(false);
 useEffect(()=>{let current=true;resolveCampus(initialId||selectedCampus).then(c=>{if(current)setCampus(c);});return()=>{current=false;};},[initialId,selectedCampus]);
 return <div className="rounded-lg border border-border-subtle p-3"><input type="hidden" name="campusId" value={campus?.id||""}/><div className="flex items-center justify-between gap-3"><div><p className="text-xs text-muted-foreground">Campus</p><p className="font-semibold">{campus?.name||"Choose campus"}</p></div><button type="button" onClick={()=>setChange(v=>!v)} className="text-sm text-primary underline">{change?"Close":"Change"}</button></div>{(change||!campus)&&<div className="mt-3"><CampusSelector selectedId={campus?.id} onSelect={async id=>{const c=await resolveCampus(id);if(c){setCampus(c);setChange(false);}}}/></div>}</div>;
}
