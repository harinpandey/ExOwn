"use client";

import { useState, type PointerEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight, Plus, X } from "lucide-react";
import AccessibleDialog from "@/components/ui/AccessibleDialog";
import { useLocation } from "@/context/LocationContext";
import styles from "./CinematicHome.module.css";

const ObjectStudio = dynamic(() => import("./ObjectStudio"), { ssr: false, loading: () => <p role="status" className="p-6 text-center">Loading 3D objects…</p> });

const spots = [
  { name: "Desk lamp", query: "desk lamp", x: 33.1, y: 15 },
  { name: "Tennis racket", query: "tennis racket", x: 73.3, y: 15.6 },
  { name: "Yoga mat", query: "yoga mat", x: 87.3, y: 41 },
  { name: "Money plant", query: "plant", x: 14.2, y: 69.4 },
] as const;

export default function CinematicHero() {
  const { selectedCampus } = useLocation();
  const [active, setActive] = useState<typeof spots[number] | null>(null);
  const [studioOpen, setStudioOpen] = useState(false);
  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    el.style.setProperty("--scene-yaw", ((event.clientX - rect.left) / rect.width - .5) * 2 + "deg");
  }
  return (
    <section className={styles.hero} aria-labelledby="moving-out-title">
      <div className={styles.heroCopy}>
        <p className={styles.brandLine}>Exchange. Own. Repeat.</p>
        <h1 id="moving-out-title"><span>Moving</span><span>out?</span></h1>
        <p className={styles.subtitle}>Give your gear a second semester.</p>
        <p className={styles.contextLine}>Buy, sell, rent and exchange with students on your campus.</p>
        <div className={styles.heroActions}>
          <Link href="/search?movingOut=true" className={styles.red}>Explore deals <ArrowUpRight size={18} aria-hidden="true" /></Link>
          <Link href="/sell" className={styles.hero3D}>List an item <ArrowUpRight size={15} aria-hidden="true" /></Link>
          <button type="button" onClick={() => setStudioOpen(true)} className={styles.hero3D} aria-haspopup="dialog">Explore in 3D <ArrowUpRight size={15} aria-hidden="true" /></button>
        </div>
      </div>
      <div className={styles.scene} onPointerMove={move} onPointerLeave={e => e.currentTarget.style.removeProperty("--scene-yaw")}>
        <img src="/cinematic/moving-out-scene.avif" alt="Open moving box with a lamp, books, tennis racket, yoga mat and plant" width={640} height={340} fetchPriority="high" decoding="async" className={styles.sceneArt} />
        {spots.map(spot => (
          <button key={spot.name} type="button" aria-label={spot.name} aria-haspopup="dialog" className={styles.spot} style={{ left: spot.x + "%", top: spot.y + "%" }} onClick={() => setActive(spot)}>
            <Plus size={17} aria-hidden="true" />
            <span className={styles.spotLabel}>{spot.name}</span>
          </button>
        ))}
      </div>
      {studioOpen && <AccessibleDialog label="Explore 3D objects" onClose={() => setStudioOpen(false)}>
        <div className={styles.studioDialog}>
          <button type="button" aria-label="Close 3D viewer" className={styles.studioClose} onClick={() => setStudioOpen(false)}><X size={22} /></button>
          <ObjectStudio />
        </div>
      </AccessibleDialog>}
      {active && (
        <AccessibleDialog label={active.name} className="exown-dialog-narrow" onClose={() => setActive(null)}>
          <div className={styles.detail}>
            <button type="button" aria-label="Close object preview" className={styles.close} onClick={() => setActive(null)}><X size={22} /></button>
            <p className={styles.kicker}>Explore the scene</p>
            <h2>{active.name}</h2>
            <p>Browse current listings from your selected campus.</p>
            <p className={styles.disclaimer}>Illustrative object, not a specific item for sale.</p>
            <Link className={styles.red} href={`/search?q=${encodeURIComponent(active.query)}&campus=${encodeURIComponent(selectedCampus)}`}>Explore listings <ArrowUpRight size={18} aria-hidden="true" /></Link>
          </div>
        </AccessibleDialog>
      )}
    </section>
  );
}
