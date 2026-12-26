"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Box, Minus, Plus, RotateCcw } from "lucide-react";
import { collectionObjects, objectLink, type ObjectId, type ObjectCollection } from "@/components/objects/catalog";
import RealObjectStage from "@/components/objects/RealObjectStage";
import type { StudioRenderer } from "@/components/objects/studio-renderer";
import { useLocation } from "@/context/LocationContext";
import styles from "./ObjectStudio.module.css";

type Pose = { yaw: number; pitch: number };
const initialPose: Pose = { yaw: -28, pitch: -16 };
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const wrap = (n: number) => ((Math.round(n) + 180) % 360 + 360) % 360 - 180;

function Solid({ w, h, d, x = 0, y = 0, z = 0, color, front, top, bottom }: {
  w: number; h: number; d: number; x?: number; y?: number; z?: number; color: string;
  front?: ReactNode; top?: ReactNode; bottom?: ReactNode;
}) {
  const faces = [
    { w, h, transform: `translateZ(${d / 2}px)`, light: 1, child: front },
    { w, h, transform: `rotateY(180deg) translateZ(${d / 2}px)`, light: .68 },
    { w: d, h, transform: `rotateY(90deg) translateZ(${w / 2}px)`, light: .79 },
    { w: d, h, transform: `rotateY(-90deg) translateZ(${w / 2}px)`, light: .88 },
    { w, h: d, transform: `rotateX(90deg) translateZ(${h / 2}px)`, light: 1.14, child: top },
    { w, h: d, transform: `rotateX(-90deg) translateZ(${h / 2}px)`, light: .72, child: bottom },
  ];
  return <div className={styles.part} style={{ transform: `translate3d(${x}px,${y}px,${z}px)` }}>
    {faces.map((face, i) => <div key={i} className={styles.face} style={{
      width: face.w, height: face.h, backgroundColor: color,
      transform: `translate(-50%,-50%) ${face.transform}`,
      filter: `brightness(${face.light})`,
    }}>{face.child}</div>)}
  </div>;
}

function Cylinder({ r, h, x = 0, y = 0, z = 0, color, bottom }: { r: number; h: number; x?: number; y?: number; z?: number; color: string; bottom?: ReactNode }) {
  const sides = 12;
  const apothem = r * Math.cos(Math.PI / sides);
  const width = 2 * r * Math.sin(Math.PI / sides) + .7;
  return <div className={styles.part} style={{ transform: `translate3d(${x}px,${y}px,${z}px)` }}>
    {Array.from({ length: sides }, (_, i) => <div key={i} className={styles.face} style={{
      width, height: h, backgroundColor: color,
      transform: `translate(-50%,-50%) rotateY(${i * 360 / sides}deg) translateZ(${apothem}px)`,
      filter: `brightness(${.72 + .35 * (1 + Math.cos(i * 2 * Math.PI / sides)) / 2})`,
    }} />)}
    <div className={styles.cap} style={{ width: 2 * r, height: 2 * r, background: color, transform: `translate(-50%,-50%) rotateX(90deg) translateZ(${h / 2}px)` }} />
    <div className={styles.cap} style={{ width: 2 * r, height: 2 * r, background: color, transform: `translate(-50%,-50%) rotateX(-90deg) translateZ(${h / 2}px)` }}>{bottom}</div>
  </div>;
}

const Model = memo(function Model({ id, active }: { id: ObjectId; active: boolean }) {
  if (id === "laptop") return <>
    <Solid w={186} h={12} d={118} y={43} color="#9c9b96" top={<div className={styles.keyboard}><div className={styles.keys}>{Array.from({length: 45}, (_, i) => <i key={i} />)}</div><div className={styles.trackpad} /></div>} />
    <div className={styles.hinge} style={{ transform: `translate3d(0,35px,-57px) rotateX(${active ? 104 : 0}deg)` }}>
      <Solid w={184} h={7} d={114} z={57} color="#aaa8a0" bottom={<div className={styles.display}><span>∞</span><b>ExOwn</b><small>Exchange. Own. Repeat.</small></div>} top={<div className={styles.lidMark}>∞</div>} />
    </div>
  </>;
  if (id === "lamp") return <>
    <Cylinder r={46} h={13} y={64} color="#791d19" />
    <Cylinder r={7} h={64} y={28} color="#6e2822" />
    <Solid w={9} h={78} d={9} x={-14} y={-32} color="#a52d24" />
    <div className={styles.part} style={{ transform: "translate3d(0,-70px,0) rotateZ(52deg)" }}>
      <Solid w={8} h={82} d={8} x={0} y={-25} color="#b32f27" />
    </div>
    <div className={styles.hinge} style={{ transform: `translate3d(48px,-70px,0) rotateZ(${active ? 18 : -14}deg)` }}>
      <Cylinder r={14} h={19} y={-24} color="#92241e" />
      <Cylinder r={23} h={12} y={-9} color="#ba3026" />
      <Cylinder r={33} h={13} y={3} color="#b72c23" />
      <Cylinder r={42} h={12} y={15} color="#a9251d" bottom={<div className={active ? styles.bulbOn : styles.bulbOff} />} />
    </div>
  </>;
  if (id !== "box") return <Solid w={160} h={106} d={32} color="#9f4949" front={<div className={styles.boxBrand}>{id.replace(/-/g," ")}</div>} />;
  return <>
    <Solid w={150} h={5} d={112} y={47} color="#b98650" />
    <Solid w={150} h={94} d={4} z={54} color="#bc8c58" front={<div className={styles.boxBrand}><span>∞</span> ExOwn</div>} />
    <Solid w={150} h={94} d={4} z={-54} color="#bc8c58" />
    <Solid w={4} h={94} d={108} x={73} color="#b28352" />
    <Solid w={4} h={94} d={108} x={-73} color="#b28352" />
    <Solid w={106} h={13} d={72} y={34} color="#354a4b" />
    <Solid w={95} h={13} d={69} y={20} color="#96332b" />
    <Solid w={101} h={12} d={66} y={7} color="#d5b77d" />
    <div className={styles.hinge} style={{ transform: `translate3d(0,-47px,-56px) rotateX(${active ? 112 : 0}deg)` }}>
      <Solid w={150} h={3} d={56} z={28} color="#c69a63" />
    </div>
    <div className={styles.hinge} style={{ transform: `translate3d(0,-47px,56px) rotateX(${active ? -112 : 0}deg)` }}>
      <Solid w={150} h={3} d={56} z={-28} color="#d0a36c" />
    </div>
  </>;
});

export default function ObjectStudio({ collection = "home" }: {collection?:ObjectCollection}) {
  const { selectedCampus } = useLocation();
  const objects=collectionObjects(collection);
  const [id, setId] = useState<ObjectId>(objects[0].id);
  const [active, setActive] = useState(Boolean(objects[0].startsActive));
  const [pose, setPose] = useState<Pose>(initialPose);
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ id: number; x: number; y: number; pose: Pose } | null>(null);
  const item = objects.find(object => object.id === id) || objects[0];
  const [renderer,setRenderer]=useState<StudioRenderer|null>(null);
  const [captureUrl,setCaptureUrl]=useState("");
  const [captureSize,setCaptureSize]=useState("");
  const [capturing,setCapturing]=useState(false);
  const [captureError,setCaptureError]=useState("");
  const captureAbort=useRef<AbortController|null>(null);
  const captureRef=useRef("");
  const live=useRef(true);
  const attachRenderer=useCallback((value:StudioRenderer|null)=>setRenderer(value),[]);
  const renderState=useMemo(()=>({id,active,yaw:pose.yaw,pitch:pose.pitch,zoom}),[id,active,pose.yaw,pose.pitch,zoom]);
  const clearCapture=useCallback(()=>{if(captureRef.current)URL.revokeObjectURL(captureRef.current);captureRef.current="";setCaptureUrl("");},[]);
  useEffect(()=>{live.current=true;return ()=>{live.current=false;captureAbort.current?.abort();if(captureRef.current)URL.revokeObjectURL(captureRef.current);};},[]);
  async function renderStill(width:number,height:number){
    if(!renderer||captureAbort.current)return;
    const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory;
    if(width>3840&&memory!==undefined&&memory<=2){setCaptureError("8K needs more available memory on this device. Try 4K detail instead.");return;}
    clearCapture();setCaptureError("");setCapturing(true);
    const controller=new AbortController();captureAbort.current=controller;
    try{const blob=await renderer.capture(width,height,controller.signal);if(!live.current||controller.signal.aborted)return;const url=URL.createObjectURL(blob);captureRef.current=url;setCaptureUrl(url);setCaptureSize(width+" × "+height);}
    catch(error){if(live.current&&!controller.signal.aborted)setCaptureError(error instanceof Error?error.message:"Could not render this image.");}
    finally{captureAbort.current=null;if(live.current)setCapturing(false);}
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || drag.current || capturing || captureUrl) return;
    event.currentTarget.focus({ preventScroll: true });
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, pose };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (d?.id !== event.pointerId) return;
    setPose({ yaw: wrap(d.pose.yaw + (event.clientX - d.x) * .85), pitch: Math.round(clamp(d.pose.pitch - (event.clientY - d.y) * .5, -65, 65)) });
  }
  function stop(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function adjust(yaw: number, pitch: number) {
    setPose(previous => ({ yaw: wrap(previous.yaw + yaw), pitch: clamp(previous.pitch + pitch, -65, 65) }));
  }
  function reset() {
    setPose(initialPose);
    setZoom(1);
    setActive(Boolean(item.startsActive));
  }
  function select(next: ObjectId) {
    if (next === id) return;
    setId(next);
    setPose(initialPose);
    setZoom(1);
    clearCapture();
    setActive(Boolean(objects.find(object=>object.id===next)?.startsActive));
  }
  return (
    <section id="object-studio" className={styles.studio} aria-labelledby="object-studio-heading">
      <div className={styles.editorial}>
        <p className={styles.kicker}>ExOwn / Interactive objects</p>
        <h2 id="object-studio-heading">Explore in 3D.</h2>
        <p>Rotate, zoom and interact with detailed campus objects.</p>
        <div className={styles.options} role="group" aria-label="Choose a 3D object">
          {objects.map(object => <button key={object.id} type="button" disabled={capturing} aria-pressed={id === object.id} onClick={() => select(object.id)}><Box size={16} aria-hidden="true" />{object.label}</button>)}
        </div>
        <p className={styles.description}>{item.description}</p>
        <Link className={styles.browse} href={objectLink(item,selectedCampus)}>Browse related listings <ArrowUpRight size={18} aria-hidden="true" /></Link>
        <p className={styles.note}>Original illustrative 3D models, not scans or individual live listings.</p>
      </div>
      <div className={styles.viewer}>
        <div className={styles.viewerTop}><span>OBJECT VIEWER / 0{objects.findIndex(object => object.id === id) + 1}</span><span>360°</span></div>
        <div className={styles.stage} role="group" tabIndex={0} aria-label="Rotate 3D object" aria-describedby="object-studio-instructions"
          data-yaw={pose.yaw} data-pitch={pose.pitch} data-zoom={zoom} data-object={id} data-active={active}
          onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}
          onLostPointerCapture={() => { drag.current = null; setDragging(false); }}
          onKeyDown={event => {
            if(capturing||captureUrl)return;
            if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(event.key)) return;
            event.preventDefault();
            if (event.key === "Home") reset();
            else adjust(event.key === "ArrowLeft" ? -12 : event.key === "ArrowRight" ? 12 : 0, event.key === "ArrowUp" ? -8 : event.key === "ArrowDown" ? 8 : 0);
          }}>
          <RealObjectStage state={renderState} onRenderer={attachRenderer} fallback={<><div className={styles.shadow} aria-hidden="true" /><div className={styles.modelScale} aria-hidden="true"><div className={styles.world} data-dragging={dragging} style={{ transform: `scale(${zoom}) rotateX(${pose.pitch}deg) rotateY(${pose.yaw}deg)` }}><Model id={id} active={active} /></div></div></>} />
          {captureUrl&&<img className={styles.captureImage} src={captureUrl} alt={item.label+" high-resolution render"} data-resolution={captureSize}/>}
          {capturing&&<div className={styles.captureProgress} role="status">Rendering detailed still…</div>}
        </div>
        <p id="object-studio-instructions" className={styles.instructions}>Drag to rotate · Arrow keys change the angle · Home resets</p>
        <fieldset disabled={capturing||Boolean(captureUrl)} className={styles.controls}>
          <button type="button" className={styles.action} aria-pressed={active} onClick={() => setActive(value => !value)}>{active ? item.actionOn : item.actionOff}</button>
          <div className={styles.angle} role="group" aria-label="Rotation controls">
            <button type="button" aria-label="Rotate left" onClick={() => adjust(-20, 0)}>↶</button>
            <button type="button" aria-label="Rotate right" onClick={() => adjust(20, 0)}>↷</button>
          </div>
          <div className={styles.angle} role="group" aria-label="Zoom controls">
            <button type="button" aria-label="Zoom out" disabled={zoom <= .75} onClick={() => setZoom(value => Math.max(.75, Math.round((value - .125) * 1000) / 1000))}><Minus size={16} /></button>
            <button type="button" aria-label="Zoom in" disabled={zoom >= 1.25} onClick={() => setZoom(value => Math.min(1.25, Math.round((value + .125) * 1000) / 1000))}><Plus size={16} /></button>
          </div>
          <button type="button" className={styles.reset} onClick={reset} aria-label="Reset object view"><RotateCcw size={16} aria-hidden="true" /></button>
        </fieldset>
        <div className={styles.detailControls}>
          {capturing?<button type="button" onClick={()=>captureAbort.current?.abort()}>Cancel render</button>:captureUrl?<><button type="button" onClick={clearCapture}>Return to 3D</button><a href={captureUrl} target="_blank" rel="noreferrer">Open {captureSize} image</a></>:<><button type="button" disabled={!renderer} onClick={()=>renderStill(3840,2160)}>4K detail</button><button type="button" disabled={!renderer} onClick={()=>renderStill(7680,4320)}>8K detail</button></>}
          {captureError&&<p role="alert">{captureError}</p>}
          <p>{renderer?"High-resolution stills are generated on demand. 8K may require substantial device memory.":"Simplified preview · high-resolution rendering needs WebGL 2."}</p>
        </div>
      </div>
    </section>
  );
}
