"use client";
import ObjectExplorerButton from "@/components/objects/ObjectExplorerButton";


import { useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import styles from "./CinematicHome.module.css";

const books = [
  { title: "Data Structures and Algorithms", color: "#1c242c", twist: -6 },
  { title: "Computer Networks", color: "#991e17", twist: 3 },
  { title: "Operating Systems", color: "#193535", twist: -3 },
  { title: "Database System Concepts", color: "#ac5526", twist: 4 },
];
const clamp = (n: number) => Math.min(180, Math.max(-180, Math.round(n)));

export default function TextbookStory() {
  const [yaw, setYaw] = useState(-24);
  const drag = useRef<{ id: number; x: number; yaw: number } | null>(null);
  function start(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || drag.current) return;
    event.currentTarget.focus({ preventScroll: true });
    drag.current = { id: event.pointerId, x: event.clientX, yaw };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (d?.id === event.pointerId) setYaw(clamp(d.yaw + (event.clientX - d.x) * .8));
  }
  function end(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  return (
    <section className={styles.story} aria-labelledby="textbook-story-title">
      <div className={styles.storyCopy}>
        <p className={styles.kicker}>From a senior’s shelf</p>
        <h2 id="textbook-story-title">One last exam.<br />One new reader.</h2>
        <p>Pass on textbooks to the next student.</p>
        <div className="flex flex-wrap items-center gap-3"><Link className={styles.red} href="/search?category=books-sports-hobbies&q=textbook">Browse textbooks <ArrowUpRight size={18} aria-hidden="true" /></Link><ObjectExplorerButton collection="books" label="Explore textbooks in 3D"/></div>
      </div>
      <div className={styles.storyVisual}>
        <div className={styles.stage} role="slider" tabIndex={0} aria-label="Rotate textbook stack" aria-valuemin={-180} aria-valuemax={180} aria-valuenow={yaw}
          aria-valuetext={yaw + " degrees"}
          onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
          onLostPointerCapture={() => { drag.current = null; }}
          onKeyDown={event => {
            if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
            event.preventDefault();
            setYaw(current => event.key === "Home" ? -180 : event.key === "End" ? 180 : clamp(current + (event.key === "ArrowLeft" || event.key === "ArrowDown" ? -10 : 10)));
          }}>
          <div className={styles.stack} style={{ transform: `rotateX(-14deg) rotateY(${yaw}deg)` }} aria-hidden="true">
            {books.map((book, i) => (
              <div className={styles.book} key={book.title} style={{ background: book.color, transform: `translateY(${(i - 1.5) * 33}px) rotateY(${book.twist}deg)` }}>
                <div className={styles.spine}><span>{book.title}</span><b>∞</b></div>
                <div className={styles.cover} style={{ background: book.color }}><small>Computer Science</small><strong>{book.title}</strong></div>
                <div className={styles.edge} /><div className={styles.otherEdge} /><div className={styles.back} style={{ background: book.color }} />
                <div className={styles.bottom} style={{ background: book.color }} />
              </div>
            ))}
          </div>
        </div>
        <p className={styles.hint}>Drag to rotate · Use left and right keys</p>
        <p className={styles.hint}>Illustrative textbook collection</p>
      </div>
    </section>
  );
}
