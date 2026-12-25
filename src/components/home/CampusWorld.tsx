"use client";

import { useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, ArrowRight, Plus } from "lucide-react";
import styles from "./CampusWorld.module.css";

const places = [
  { id: "market", name: "Marketplace", number: "01", description: "Buy, sell or exchange books, tech and everyday essentials.", action: "Explore marketplace", href: "/search", color: "#28635b" },
  { id: "housing", name: "Housing & PGs", number: "02", description: "Find rooms, flats and PGs near your campus.", action: "Explore housing", href: "/housing", color: "#ad8050" },
  { id: "rent", name: "Rentals", number: "03", description: "Find cycles, appliances and essentials to rent.", action: "Browse rentals", href: "/search?listingType=RENT", color: "#7f8eac" },
  { id: "roommates", name: "Roommates", number: "04", description: "Connect with students looking for shared accommodation.", action: "Find roommates", href: "/roommates", color: "#a36e58" },
  { id: "tickets", name: "Tickets", number: "05", description: "Find or pass on eligible tickets to events.", action: "Explore tickets", href: "/travel", color: "#b19754" },
  { id: "news", name: "LPU News", number: "06", description: "Discover campus stories, announcements and updates.", action: "Read LPU news", href: "/lpu-news", color: "#6b8275" },
] as const;
type Place = typeof places[number];

function Miniature({ place }: { place: Place }) {
  const color = place.color;
  return (
    <svg viewBox="0 0 160 122" aria-hidden="true" className={styles.model}>
      <ellipse cx="80" cy="105" rx="65" ry="11" fill="#30271c" opacity=".12" />
      <path d="M12 89 80 112 148 89 148 96 80 119 12 96Z" fill="#baac98" />
      <path d="M12 89 80 66 148 89 80 112Z" fill="#e5d8c4" stroke="#b9aa95" strokeWidth=".8" />
      <path d="M80 112V119L148 96V89Z" fill="#988a76" />
      {place.id === "market" && <g>
        <path d="M42 48 91 33 121 45 72 62Z" fill="#f2e4cb" />
        <path d="M42 48 72 62 72 94 42 81Z" fill="#c5b59c" />
        <path d="M72 62 121 45 121 77 72 94Z" fill={color} />
        <path d="M38 43 91 26 125 40 72 57Z" fill={color} />
        <path d="M38 43 72 57V66L38 52Z" fill="#e5c98e" />
        <path d="M72 57 125 40V49L72 66Z" fill="#19453f" />
        <path d="M79 72 93 67V87L79 92Z" fill="#f4e9d7" />
        <path d="M99 65 114 60V73L99 78Z" fill="#d8c291" />
        <path d="M25 84 39 79 52 84 38 89Z" fill="#d2a75d" /><path d="M25 84 38 89V99L25 94Z" fill="#a4773c" /><path d="M38 89 52 84V94L38 99Z" fill="#b78b4d" />
      </g>}
      {place.id === "housing" && <g>
        <path d="M39 57 83 38 121 51 78 69Z" fill="#e9d9bb" />
        <path d="M39 57 78 69V100L39 86Z" fill="#d5c1a1" />
        <path d="M78 69 121 51V82L78 100Z" fill={color} />
        <path d="M34 56 60 24 101 39 78 71Z" fill="#9c694c" />
        <path d="M60 24 101 39 127 53 101 20Z" fill="#d19d70" />
        <path d="M86 74 99 69V91L86 96Z" fill="#5e4f3e" />
        <path d="M48 67 65 73V83L48 77Z" fill="#f6e6bd" />
        <path d="M104 65 114 61V74L104 78Z" fill="#f6e6bd" />
      </g>}
      {place.id === "rent" && <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M36 87 81 67 128 83" stroke="#c4b49b" strokeWidth="4" fill="none" />
        <ellipse cx="48" cy="78" rx="18" ry="24" fill="#dfd8ca" stroke="#343a3e" strokeWidth="5" />
        <ellipse cx="111" cy="62" rx="18" ry="24" fill="#dfd8ca" stroke="#343a3e" strokeWidth="5" />
        <path d="M48 78 68 50 84 70 48 78 74 32M68 50 100 39 111 62M84 70 100 39 91 26" stroke={color} strokeWidth="5" fill="none" />
        <path d="M66 32H82M89 26H106M83 70 88 80" stroke="#343a3e" strokeWidth="4" />
        <circle cx="48" cy="78" r="3" fill="#343a3e" /><circle cx="111" cy="62" r="3" fill="#343a3e" />
      </g>}
      {place.id === "roommates" && <g>
        <path d="M39 89V63Q39 43 59 43Q79 43 79 63V89L59 97Z" fill={color} />
        <path d="M80 80V52Q80 32 100 32Q120 32 120 52V80L100 90Z" fill="#55796e" />
        <circle cx="59" cy="32" r="15" fill="#d1a582" /><circle cx="100" cy="22" r="14" fill="#e0b994" />
        <path d="M45 30Q46 13 59 15Q74 15 74 31L66 23 53 25Z" fill="#514438" />
        <path d="M86 21Q87 5 100 7Q114 8 114 22L103 15Z" fill="#443c35" />
        <path d="M47 65 59 74 72 61M88 55 100 64 112 51" stroke="#f0dbc5" strokeWidth="2" fill="none" />
      </g>}
      {place.id === "tickets" && <g>
        <path d="M41 51 91 33 120 45 70 63Z" fill="#e8d3a2" />
        <path d="M41 51 70 63V98L41 86Z" fill="#ba9f68" />
        <path d="M70 63 120 45V80L70 98Z" fill={color} />
        <path d="M34 45 91 24 128 38 70 59Z" fill="#f0d9a2" />
        <path d="M34 45 70 59V68L34 54Z" fill="#b9944e" />
        <path d="M70 59 128 38V47L70 68Z" fill="#927440" />
        <path d="M78 74 111 62V75L78 87Z" fill="#554936" />
        <path d="M25 64 47 56 60 65 37 73Z" fill="#f5e7c8" /><path d="M25 64 37 73V91L25 81Z" fill="#d6bf91" /><path d="M37 73 60 65V83L37 91Z" fill="#efc46d" />
      </g>}
      {place.id === "news" && <g>
        <path d="M39 50 91 31 123 45 71 64Z" fill="#d0e0d0" />
        <path d="M39 50 71 64V98L39 84Z" fill="#a6b8a8" />
        <path d="M71 64 123 45V79L71 98Z" fill={color} />
        <path d="M34 44 91 23 129 38 71 59Z" fill="#99b4a3" />
        <path d="M34 44 71 59V66L34 51Z" fill="#667d6f" />
        <path d="M71 59 129 38V45L71 66Z" fill="#4b6658" />
        <path d="M80 72 114 60V83L80 95Z" fill="#f6eddb" />
        <path d="M84 76 110 67M84 81 110 72M84 86 100 80" stroke="#64796c" strokeWidth="2" />
        <path d="M48 65 63 71V84L48 78Z" fill="#f6eddb" />
      </g>}
    </svg>
  );
}

export default function CampusWorld() {
  const [active, setActive] = useState<Place>(places[0]);
  const scene = useRef<HTMLDivElement>(null);
  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    scene.current?.style.setProperty("--tilt-x", ((event.clientX - bounds.left) / bounds.width - .5) * 7 + "deg");
    scene.current?.style.setProperty("--tilt-y", ((event.clientY - bounds.top) / bounds.height - .5) * -5 + "deg");
  }
  function reset() {
    scene.current?.style.setProperty("--tilt-x", "0deg");
    scene.current?.style.setProperty("--tilt-y", "0deg");
  }

  return (
    <section className={styles.world} aria-labelledby="campus-world-heading">
      <div className={styles.shell}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}><span /> Made for students, by students</p>
          <h1 id="campus-world-heading">Exchange.<br />Own. <em>Repeat.</em></h1>
          <p className={styles.intro}>Your campus marketplace, housing, rentals, tickets and more — all in one place.</p>
          <div className={styles.selection} aria-live="polite">
            <p className={styles.selectionLabel}>Selected destination / {active.number}</p>
            <h2>{active.name}</h2>
            <p>{active.description}</p>
            <Link className={styles.primary} href={active.href}>{active.action}<ArrowUpRight size={18} aria-hidden="true" /></Link>
          </div>
          <Link href="/sell" className={styles.secondary}><Plus size={17} aria-hidden="true" /> Post something <ArrowRight size={14} aria-hidden="true" /></Link>
        </div>
        <div className={styles.scene} ref={scene} onPointerMove={move} onPointerLeave={reset}>
          <div className={styles.sceneHeader}><span>EXOWN / CAMPUS WORLD</span><span>01 — 06</span></div>
          <div className={styles.tiles} aria-label="Choose a campus destination" role="group">
            {places.map(place => (
              <button type="button" key={place.id} aria-pressed={active.id === place.id} onClick={() => setActive(place)} className={styles.tile}>
                <span className={styles.tileNumber}>{place.number}</span>
                <Miniature place={place} />
                <span className={styles.tileName}>{place.name}</span>
                <span className={styles.tileArrow} aria-hidden="true"><ArrowUpRight size={13} /></span>
              </button>
            ))}
          </div>
          <p className={styles.hint}>Select a destination to explore.</p>
        </div>
      </div>
    </section>
  );
}
