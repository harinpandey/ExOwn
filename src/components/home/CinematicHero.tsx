"use client";

import { useState, type PointerEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus, X, Search, ArrowRight } from "lucide-react";
import AccessibleDialog from "@/components/ui/AccessibleDialog";
import { useLocation } from "@/context/LocationContext";
import styles from "./CinematicHome.module.css";

// Positions are relative to the approved 704 × 325 artwork crop.
const spots = [
  { name: "Desk lamp", query: "desk lamp", x: 20, y: 6.8 },
  { name: "Laptop", query: "laptop", x: 56.2, y: 23 },
  { name: "Plant", query: "plant", x: 15.6, y: 57.4 },
  { name: "Clothing", query: "clothing", x: 61.5, y: 69 },
  { name: "Headphones", query: "headphones", x: 6.5, y: 96 },
] as const;

export default function CinematicHero() {
  const { selectedCampus } = useLocation();
  const [active, setActive] = useState<typeof spots[number] | null>(null);
  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = event.currentTarget, rect = el.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    el.style.setProperty("--scene-yaw", ((event.clientX-rect.left)/rect.width-.5)*3+"deg");
    el.style.setProperty("--scene-pitch", ((event.clientY-rect.top)/rect.height-.5)*-2+"deg");
  }
  return (
    <section className={styles.hero} aria-labelledby="campus-hero-title">
      <div className={styles.heroCopy}>
        <p className={styles.brandLine}>Exchange. Own. Repeat.</p>
        <h1 id="campus-hero-title">Buy, sell &amp; pass on <em>campus life.</em></h1>
        <p className={styles.subtitle}>Buy, sell, rent and exchange items, find housing, roommates and campus services.</p>
        <div className={styles.heroActions}>
          <Link href="/search" className={styles.red}><Search size={18} aria-hidden="true"/> Explore listings <ArrowRight size={18} aria-hidden="true"/></Link>
          <Link href="/sell" className={styles.heroSecondary}>List an item <ArrowUpRight size={16} aria-hidden="true"/></Link>
        </div>
        <p className={styles.heroHint}>Select an object in the scene to explore related listings.</p>
      </div>
      <div className={styles.scene} onPointerMove={move} onPointerLeave={e=>{e.currentTarget.style.removeProperty("--scene-yaw");e.currentTarget.style.removeProperty("--scene-pitch");}}>
        <img src="/cinematic/campus-life.avif" alt="Student belongings in a moving box, with a lamp, laptop, books, plant, headphones and clothing" width={704} height={325} fetchPriority="high" decoding="async" className={styles.sceneArt}/>
        {spots.map(spot=>(
          <button key={spot.name} type="button" aria-label={spot.name} aria-haspopup="dialog" className={styles.spot} style={{left:spot.x+"%",top:spot.y+"%"}} onClick={()=>setActive(spot)}>
            <Plus size={17} aria-hidden="true"/><span className={styles.spotLabel}>{spot.name}</span>
          </button>
        ))}
      </div>
      {active&&<AccessibleDialog label={active.name} className="exown-dialog-narrow" onClose={()=>setActive(null)}>
        <div className={styles.detail}>
          <button type="button" aria-label="Close object preview" className={styles.close} onClick={()=>setActive(null)}><X size={22}/></button>
          <p className={styles.kicker}>Explore the scene</p><h2>{active.name}</h2>
          <p>Browse current listings from your selected campus.</p>
          <p className={styles.disclaimer}>Illustrative object, not a specific item for sale.</p>
          <Link className={styles.red} href={`/search?q=${encodeURIComponent(active.query)}&campus=${encodeURIComponent(selectedCampus)}`}>Explore listings <ArrowUpRight size={18} aria-hidden="true"/></Link>
        </div>
      </AccessibleDialog>}
    </section>
  );
}
