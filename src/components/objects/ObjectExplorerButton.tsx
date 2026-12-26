"use client";
import { useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { Box, ArrowUpRight, X } from "lucide-react";
import AccessibleDialog from "@/components/ui/AccessibleDialog";
import type { ObjectCollection } from "./catalog";
import LiveArtwork from "./LiveArtwork";
import styles from "./ObjectExplorerButton.module.css";

const ObjectStudio=dynamic(()=>import("@/components/home/ObjectStudio"),{ssr:false,loading:()=> <p className="p-8 text-center" role="status">Loading interactive objects…</p>});
export default function ObjectExplorerButton({collection,label,variant="section",children}:{collection:ObjectCollection;label?:string;variant?:"header"|"section"|"artwork"|"compact";children?:ReactNode}){
  const [open,setOpen]=useState(false);
  const name=label||"Explore "+collection+" in 3D";
  return <>
    <button type="button" className={styles[variant]} aria-label={name} aria-haspopup="dialog" onClick={()=>setOpen(true)}>
      {variant==="artwork"?<LiveArtwork collection={collection} paused={open}>{children}</LiveArtwork>:children}
      <span className={styles.tag}><Box size={16} aria-hidden="true"/><span>{variant==="header"?"3D / 8K":variant==="compact"?"3D": "Explore 3D"}</span>{variant==="artwork"&&<ArrowUpRight size={14} aria-hidden="true"/>}</span>
    </button>
    {open&&<AccessibleDialog label={name} onClose={()=>setOpen(false)} className="exown-object-dialog">
      <div className={styles.dialog}>
        <button type="button" className={styles.close} aria-label="Close 3D viewer" onClick={()=>setOpen(false)}><X size={22}/></button>
        <ObjectStudio key={collection} collection={collection}/>
      </div>
    </AccessibleDialog>}
  </>;
}
