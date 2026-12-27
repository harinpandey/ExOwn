"use client";
import {useState} from "react";
import {Newspaper} from "lucide-react";
import {cloudinaryDisplayUrl} from "@/lib/image-upload-policy";
function ImageContent({src,width,className="",eager=false}:{src:string;width:number;className?:string;eager?:boolean}){
 const [original,setOriginal]=useState(false),[failed,setFailed]=useState(false);
 const display=original?src:cloudinaryDisplayUrl(src,width);
 if(failed)return <span className={"grid place-items-center bg-surface-soft text-primary "+className} aria-hidden="true"><Newspaper size={32} strokeWidth={1.2}/></span>;
 return <img src={display} alt="" className={className} loading={eager?"eager":"lazy"} fetchPriority={eager?"high":"auto"} decoding="async" onError={()=>{if(display!==src&&!original)setOriginal(true);else setFailed(true);}}/>;
}
export default function EditorialImage(props:{src:string;width:number;className?:string;eager?:boolean}){return <ImageContent key={props.src} {...props}/>;}
