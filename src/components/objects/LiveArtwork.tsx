"use client";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { collectionObjects, type ObjectCollection } from "./catalog";
import RealObjectStage from "./RealObjectStage";
import type { StudioRenderer } from "./studio-renderer";
import styles from "./LiveArtwork.module.css";

/** Desktop hero only: one visible, demand-rendered model; static artwork on
 * mobile, reduced-motion, data saver, unsupported GPUs and offscreen sections. */
export default function LiveArtwork({ collection, children, paused }: {collection:ObjectCollection;children:ReactNode;paused:boolean}) {
  const root=useRef<HTMLDivElement>(null);
  const [visible,setVisible]=useState(false);
  const [pose,setPose]=useState({yaw:-28,pitch:-14});
  const onRenderer=useCallback((_renderer:StudioRenderer|null)=>{},[]);
  useEffect(()=>{
    const el=root.current;if(!el||paused)return;
    const media=window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const nav=navigator as Navigator & {connection?:{saveData?:boolean};deviceMemory?:number};
    if(!media.matches||nav.connection?.saveData||(nav.deviceMemory!==undefined&&nav.deviceMemory<4))return;
    const observer=new IntersectionObserver(entries=>setVisible(media.matches&&entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>=.4)),{threshold:.4});
    observer.observe(el);
    const change=()=>{if(!media.matches)setVisible(false);};
    media.addEventListener("change",change);
    return()=>{observer.disconnect();media.removeEventListener("change",change);setVisible(false);};
  },[paused]);
  const object=collectionObjects(collection)[0];
  function move(event:PointerEvent<HTMLDivElement>){if(!visible||paused||event.pointerType!=="mouse")return;const rect=event.currentTarget.getBoundingClientRect();if(!rect.width||!rect.height)return;setPose({yaw:-28+Math.round((event.clientX-rect.left)/rect.width*28-14),pitch:-14+Math.round((event.clientY-rect.top)/rect.height*18-9)});}
  return <div className={styles.preview} ref={root} onPointerMove={move} onPointerLeave={()=>setPose({yaw:-28,pitch:-14})}>
    {visible&&!paused?<RealObjectStage state={{id:object.id,active:Boolean(object.startsActive),zoom:1,yaw:pose.yaw,pitch:pose.pitch}} fallback={children} onRenderer={onRenderer}/>:children}
  </div>;
}
