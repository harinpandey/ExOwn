"use client";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { collectionObjects, type ObjectCollection } from "./catalog";
import RealObjectStage from "./RealObjectStage";
import type { StudioRenderer } from "./studio-renderer";
import styles from "./LiveArtwork.module.css";

const wrap=(n:number)=>((Math.round(n)+180)%360+360)%360-180;
const clamp=(n:number)=>Math.max(-45,Math.min(45,Math.round(n)));
const defaultPose={yaw:-28,pitch:-14};

/** An existing illustration becomes the interaction surface. No modal, extra
 * controls, animation loop, or high-resolution still allocations. */
export default function LiveArtwork({collection,children}:{collection:ObjectCollection;children:ReactNode}){
  const object=collectionObjects(collection)[0];
  const root=useRef<HTMLDivElement>(null);
  const drag=useRef<{id:number;x:number;y:number;yaw:number;pitch:number;moved:boolean}|null>(null);
  const suppressClick=useRef(false);
  const [visible,setVisible]=useState(false);
  const [auto,setAuto]=useState(false);
  const [engaged,setEngaged]=useState(false);
  const [pose,setPose]=useState(defaultPose);
  const [active,setActive]=useState(Boolean(object.startsActive));
  const [ready,setReady]=useState(false);
  const onRenderer=useCallback((renderer:StudioRenderer|null)=>setReady(Boolean(renderer)),[]);
  useEffect(()=>{
    const el=root.current;if(!el)return;
    const media=window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const nav=navigator as Navigator&{connection?:{saveData?:boolean};deviceMemory?:number};
    const sync=()=>setAuto(media.matches&&!nav.connection?.saveData&&(nav.deviceMemory===undefined||nav.deviceMemory>=4));
    sync();media.addEventListener("change",sync);
    const observer=new IntersectionObserver(entries=>setVisible(entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.25)),{threshold:.25});
    observer.observe(el);
    return()=>{observer.disconnect();media.removeEventListener("change",sync);};
  },[]);
  const live=visible&&(auto||engaged);
  const state={id:object.id,active,yaw:pose.yaw,pitch:pose.pitch,zoom:.92};
  function start(event:PointerEvent<HTMLDivElement>){
    if(event.button!==0||drag.current)return;
    suppressClick.current=false;
    drag.current={id:event.pointerId,x:event.clientX,y:event.clientY,yaw:pose.yaw,pitch:pose.pitch,moved:false};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event:PointerEvent<HTMLDivElement>){
    const d=drag.current;
    if(d?.id===event.pointerId){
      const dx=event.clientX-d.x,dy=event.clientY-d.y;
      if(!d.moved&&Math.abs(dx)<7&&Math.abs(dy)<7)return;
      d.moved=true;suppressClick.current=true;setEngaged(true);
      setPose({yaw:wrap(d.yaw+dx*.85),pitch:clamp(d.pitch-dy*.45)});
      return;
    }
    if(!auto||engaged||event.pointerType!=="mouse")return;
    const r=event.currentTarget.getBoundingClientRect();
    if(r.width&&r.height)setPose({yaw:Math.round(-28+(event.clientX-r.left)/r.width*24-12),pitch:Math.round(-14+(event.clientY-r.top)/r.height*16-8)});
  }
  function stop(event:PointerEvent<HTMLDivElement>){
    if(drag.current?.id!==event.pointerId)return;
    drag.current=null;
    if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function activate(){
    setEngaged(true);setActive(value=>!value);
    setPose(p=>({...p,yaw:wrap(p.yaw+25)}));
  }
  return <div ref={root} className={styles.preview} role="button" tabIndex={0}
    aria-label={"Interact with "+object.label} title={"Drag to rotate "+object.label.toLowerCase()+"; tap to change the view"}
    data-inline-object={object.id} data-yaw={pose.yaw} data-active={active}
    onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}
    onLostPointerCapture={()=>{drag.current=null;}}
    onPointerLeave={()=>{if(!drag.current&&!engaged)setPose(defaultPose);}}
    onClick={()=>{if(suppressClick.current){suppressClick.current=false;return;}activate();}}
    onKeyDown={event=>{
      if(event.key===" "||event.key==="Enter"){event.preventDefault();activate();return;}
      if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(event.key))return;
      event.preventDefault();setEngaged(true);
      if(event.key==="Home"){setPose(defaultPose);setActive(Boolean(object.startsActive));}
      else setPose(p=>({yaw:wrap(p.yaw+(event.key==="ArrowLeft"?-15:event.key==="ArrowRight"?15:0)),pitch:clamp(p.pitch+(event.key==="ArrowUp"?-8:event.key==="ArrowDown"?8:0))}));
    }}>
    {live?<RealObjectStage state={state} onRenderer={onRenderer} fallback={<div className={styles.fallback} style={{transform:"perspective(700px) rotateY("+Math.max(-20,Math.min(20,pose.yaw+28))+"deg)"}}>{children}</div>}/>:<div className={styles.fallback}>{children}</div>}
    <span className="sr-only">{ready?"Use left and right arrow keys to rotate, Enter to change the model state.":"Illustrative artwork. Tap or drag to interact."}</span>
  </div>;
}
