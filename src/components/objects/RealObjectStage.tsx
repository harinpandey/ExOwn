"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { StudioRenderer, StudioState } from "./studio-renderer";
import styles from "./RealObjectStage.module.css";

export default function RealObjectStage({ state, fallback, onRenderer }: {state:StudioState;fallback:ReactNode;onRenderer:(renderer:StudioRenderer|null)=>void}) {
  const host=useRef<HTMLDivElement>(null);
  const api=useRef<StudioRenderer|null>(null);
  const latest=useRef(state);latest.current=state;
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    let cancelled=false;
    const fallbackMode=()=>{
      if(cancelled)return;
      api.current?.dispose();api.current=null;onRenderer(null);setReady(false);
    };
    import("./studio-renderer").then(({createStudioRenderer})=>{
      if(cancelled||!host.current)return;
      try{
        const renderer=createStudioRenderer(host.current,fallbackMode);
        api.current=renderer;renderer.update(latest.current);setReady(true);onRenderer(renderer);
      }catch{fallbackMode();}
    }).catch(fallbackMode);
    return ()=>{cancelled=true;api.current?.dispose();api.current=null;onRenderer(null);};
  },[onRenderer]);
  useEffect(()=>{try{api.current?.update(state);}catch{api.current?.dispose();api.current=null;onRenderer(null);setReady(false);}},[state,onRenderer]);
  return <>
    {!ready&&fallback}
    <div ref={host} className={styles.host} data-renderer={ready?"webgl":"fallback"} aria-hidden="true" style={{visibility:ready?"visible":"hidden"}}/>
  </>;
}
