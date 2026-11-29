"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown, ArrowRight, BadgeCheck, BookOpen, Building2, Camera,
  ChevronLeft, ChevronRight, Headphones, Laptop, ShieldCheck, Sparkles,
  Truck, Watch,
} from "lucide-react";

const scenes = [
  {
    id: "marketplace",
    eyebrow: "THE CAMPUS MARKETPLACE",
    title: "Good finds.\nNew beginnings.",
    copy: "Discover pre-loved tech, books, essentials and more — exchanged between students who share your campus.",
    chips: ["BUY", "SELL", "EXCHANGE"],
    objects: [
      { name: "MacBook Air", meta: "Pre-loved tech", icon: Laptop, price: "₹48,000", className: "object-laptop" },
      { name: "Studio headphones", meta: "Audio & gadgets", icon: Headphones, price: "₹2,400", className: "object-headphones" },
      { name: "Study essentials", meta: "Books & notes", icon: BookOpen, price: "From ₹250", className: "object-books" },
    ],
  },
  {
    id: "rentals",
    eyebrow: "USE IT. DON'T OWN IT.",
    title: "The right things,\nfor the right time.",
    copy: "Make semester life lighter with cycles, appliances and everyday essentials available from students nearby.",
    chips: ["FLEXIBLE TERMS", "CAMPUS PICKUP"],
    objects: [
      { name: "Everyday cycle", meta: "Campus commute", icon: Truck, price: "₹350 / mo", className: "object-laptop" },
      { name: "Instant camera", meta: "Events & memories", icon: Camera, price: "₹400 / day", className: "object-headphones" },
      { name: "Hostel essentials", meta: "Room-ready picks", icon: Watch, price: "From ₹250", className: "object-books" },
    ],
  },
  {
    id: "housing",
    eyebrow: "FIND YOUR CAMPUS CORNER",
    title: "A place to stay.\nPeople to belong.",
    copy: "Explore student housing and roommate connections around your university, all in one campus-first space.",
    chips: ["PG & FLATS", "ROOMMATES"],
    objects: [
      { name: "Student apartments", meta: "Explore nearby stays", icon: Building2, price: "View places", className: "object-laptop" },
      { name: "Roommate matches", meta: "Find your people", icon: BadgeCheck, price: "Meet students", className: "object-headphones" },
      { name: "Campus community", meta: "A little closer to home", icon: ShieldCheck, price: "Explore", className: "object-books" },
    ],
  },
];

const floatTransition = { duration: 5, repeat: Infinity, ease: "easeInOut" as const };

export default function Luxury3DPreviewPage() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();
  const scene = scenes[active];

  useEffect(() => {
    if (paused || reduceMotion) return;
    const timer = window.setInterval(() => setActive((value) => (value + 1) % scenes.length), 6500);
    return () => window.clearInterval(timer);
  }, [paused, reduceMotion]);

  const changeScene = (direction: number) => {
    setActive((value) => (value + direction + scenes.length) % scenes.length);
  };

  return (
    <main className="min-h-screen bg-[#F3EEE8] text-[#1A1A1A]">
      <section className="mx-auto max-w-[1440px] px-4 pb-16 pt-8 sm:px-8 lg:px-12 lg:pt-12">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D7CBBE] bg-[#EAE2D8] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#6B6257]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C7A76D]" />
            Design preview · Not live on homepage
          </div>
          <span className="text-xs font-semibold tracking-wide text-[#6B6257]">EXOWN / VISUAL DIRECTION 02</span>
        </div>

        <div className="mb-9 grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
          <div className="max-w-3xl">
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#9B7844]">A more dimensional campus experience</p>
            <h1 className="text-4xl font-semibold leading-[1.04] tracking-[-0.045em] text-[#1A1A1A] sm:text-5xl lg:text-6xl">
              ExOwn, with a little more <span className="font-serif italic text-[#9B7844]">depth.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#6B6257] sm:text-base">
              An interactive 3D-inspired homepage concept. The current ivory, ink and muted-gold identity stays intact — with floating product scenes, layered lighting and tactile motion.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B6257]">
            <span className="h-2 w-2 rounded-full bg-[#C7A76D]" /> Warm ivory
            <span className="ml-2 h-2 w-2 rounded-full bg-[#151413]" /> Ink
            <span className="ml-2 h-2 w-2 rounded-full bg-[#B18C50]" /> Gold
          </div>
        </div>

        <div
          className="relative isolate overflow-hidden rounded-[28px] border border-[#3C3429] bg-[#151413] text-[#F3EEE8] shadow-[0_28px_80px_rgba(31,24,17,0.22)] sm:rounded-[36px]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="pointer-events-none absolute inset-0 -z-10 opacity-60" style={{ backgroundImage: "radial-gradient(circle at 72% 35%, rgba(199,167,109,.24), transparent 28%), radial-gradient(circle at 12% 85%, rgba(199,167,109,.13), transparent 32%), linear-gradient(135deg,#151413 0%,#211D17 55%,#11100F 100%)" }} />
          <div className="pointer-events-none absolute inset-0 -z-10 opacity-[0.13]" style={{ backgroundImage: "linear-gradient(rgba(243,238,232,.18) 1px,transparent 1px),linear-gradient(90deg,rgba(243,238,232,.18) 1px,transparent 1px)", backgroundSize: "58px 58px", maskImage: "linear-gradient(90deg,transparent,black 40%,black)" }} />
          <div className="flex items-center justify-between border-b border-[#F3EEE8]/10 px-5 py-4 sm:px-8">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#B18C50]" />
              <span className="text-[10px] font-bold tracking-[0.22em] text-[#D9CBBE]">EXOWN / INTERACTIVE EXPERIENCE</span>
            </div>
            <span className="hidden text-[10px] tracking-[0.16em] text-[#9C9182] sm:block">PREVIEW MODE · {String(active + 1).padStart(2, "0")} / 03</span>
          </div>

          <div className="grid min-h-[610px] items-center gap-4 px-5 py-10 sm:px-8 md:grid-cols-[0.88fr_1.12fr] md:px-12 lg:px-16">
            <div className="relative z-10 max-w-xl">
              <AnimatePresence mode="wait">
                <motion.div
                  key={scene.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -12 }}
                  transition={{ duration: 0.45 }}
                >
                  <p className="mb-5 flex items-center gap-2 text-[10px] font-bold tracking-[0.24em] text-[#D4B77F]">
                    <Sparkles size={13} /> {scene.eyebrow}
                  </p>
                  <h2 className="whitespace-pre-line text-4xl font-semibold leading-[1.04] tracking-[-0.04em] sm:text-5xl lg:text-[62px]">{scene.title}</h2>
                  <p className="mt-5 max-w-md text-sm leading-7 text-[#C6BBAE]">{scene.copy}</p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    {scene.chips.map((chip) => <span key={chip} className="rounded-full border border-[#C7A76D]/35 bg-[#C7A76D]/10 px-3 py-1.5 text-[9px] font-bold tracking-[0.16em] text-[#E0C99F]">{chip}</span>)}
                  </div>
                  <div className="mt-9 flex flex-wrap items-center gap-3">
                    <button type="button" onClick={() => changeScene(1)} className="inline-flex items-center gap-2 rounded-full bg-[#C7A76D] px-5 py-3 text-xs font-bold text-[#151413] transition hover:-translate-y-0.5 hover:bg-[#D7BC8C]">
                      Explore the concept <ArrowRight size={15} />
                    </button>
                    <span className="text-[10px] tracking-wide text-[#9C9182]">Hover over the objects</span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="relative mx-auto flex h-[390px] w-full max-w-[650px] items-center justify-center sm:h-[470px]">
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-[270px] w-[270px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#C7A76D]/20 sm:h-[370px] sm:w-[370px]" />
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-[210px] w-[210px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#C7A76D]/25 sm:h-[300px] sm:w-[300px]" />
              <motion.div
                className="pointer-events-none absolute left-1/2 top-1/2 h-[230px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C7A76D]/10 blur-[65px] sm:h-[300px] sm:w-[420px]"
                animate={reduceMotion ? undefined : { scale: [0.92, 1.08, 0.92], opacity: [0.45, 0.75, 0.45] }}
                transition={floatTransition}
              />
              <div className="pointer-events-none absolute bottom-8 left-1/2 h-12 w-[82%] -translate-x-1/2 rounded-[50%] bg-black/60 blur-2xl" />

              <AnimatePresence mode="wait">
                <motion.div key={scene.id} className="relative h-full w-full" initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.4 }}>
                  {scene.objects.map((item, index) => {
                    const Icon = item.icon;
                    const placements = [
                      "left-[5%] top-[17%] sm:left-[7%] sm:top-[17%]",
                      "right-[2%] top-[8%] sm:right-[4%] sm:top-[8%]",
                      "left-[27%] bottom-[8%] sm:left-[31%] sm:bottom-[7%]",
                    ];
                    return (
                      <motion.div
                        key={item.name}
                        className={`absolute ${placements[index]} z-10 w-[178px] sm:w-[220px]`}
                        animate={reduceMotion ? undefined : { y: [0, index === 1 ? 12 : -10, 0], rotateZ: [index === 1 ? 4 : -3, index === 1 ? -1 : 2, index === 1 ? 4 : -3] }}
                        transition={{ ...floatTransition, duration: 4.8 + index * 0.8, delay: index * 0.35 }}
                        whileHover={{ scale: 1.08, z: 35, rotateX: -5, rotateY: index === 1 ? -8 : 8, transition: { type: "spring", stiffness: 220, damping: 16 } }}
                        style={{ transformStyle: "preserve-3d", perspective: 900 }}
                      >
                        <div className="relative overflow-hidden rounded-[22px] border border-[#D4B77F]/35 bg-gradient-to-br from-[#393126]/95 via-[#27231D]/95 to-[#171512]/95 p-4 shadow-[0_22px_45px_rgba(0,0,0,.48)] backdrop-blur-xl sm:rounded-[26px] sm:p-5">
                          <div className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-[#C7A76D]/15 blur-2xl" />
                          <div className="relative flex items-center justify-between">
                            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#D4B77F]/25 bg-[#C7A76D]/10 text-[#D4B77F] shadow-inner sm:h-14 sm:w-14"><Icon size={25} strokeWidth={1.4} /></span>
                            <span className="rounded-full border border-[#C7A76D]/25 px-2 py-1 text-[8px] font-bold tracking-wider text-[#D4B77F]">EXOWN PICK</span>
                          </div>
                          <div className="relative mt-7">
                            <p className="text-sm font-semibold text-[#F3EEE8] sm:text-base">{item.name}</p>
                            <p className="mt-1 text-[10px] text-[#AFA394]">{item.meta}</p>
                          </div>
                          <div className="relative mt-4 flex items-center justify-between border-t border-[#F3EEE8]/10 pt-3">
                            <span className="text-[10px] font-semibold text-[#D9CBBE]">{item.price}</span>
                            <ArrowRight size={13} className="text-[#D4B77F]" />
                          </div>
                          <div className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-[#F3EEE8]/35 to-transparent" />
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
              <div className="pointer-events-none absolute bottom-2 right-3 hidden rounded-full border border-[#C7A76D]/20 bg-[#151413]/70 px-3 py-1.5 text-[9px] tracking-[0.16em] text-[#BFB19D] sm:block">DEPTH / LIGHT / MOTION</div>
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-[#F3EEE8]/10 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div className="flex flex-wrap gap-2">
              {scenes.map((item, index) => (
                <button key={item.id} type="button" onClick={() => setActive(index)} className={`rounded-full px-4 py-2 text-[10px] font-bold tracking-[0.13em] transition ${active === index ? "bg-[#C7A76D] text-[#151413]" : "border border-[#F3EEE8]/15 text-[#C6BBAE] hover:border-[#C7A76D]/60 hover:text-[#F3EEE8]"}`}>
                  {item.id.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="mr-2 text-[9px] tracking-[0.14em] text-[#8F8578]">{paused ? "PAUSED · INTERACT" : "AUTO PREVIEW"}</span>
              <button type="button" onClick={() => changeScene(-1)} aria-label="Previous scene" className="flex h-9 w-9 items-center justify-center rounded-full border border-[#F3EEE8]/20 text-[#E8DCCB] transition hover:border-[#C7A76D] hover:text-[#D4B77F]"><ChevronLeft size={16} /></button>
              <button type="button" onClick={() => changeScene(1)} aria-label="Next scene" className="flex h-9 w-9 items-center justify-center rounded-full border border-[#F3EEE8]/20 text-[#E8DCCB] transition hover:border-[#C7A76D] hover:text-[#D4B77F]"><ChevronRight size={16} /></button>
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            { number: "01", title: "Layered 3D stage", copy: "A subtle depth field, orbit rings and warm ambient light — not a noisy neon background." },
            { number: "02", title: "Objects with presence", copy: "Marketplace objects float independently and respond to hover with gentle perspective." },
            { number: "03", title: "The same ExOwn identity", copy: "Ivory, ink and muted gold remain the visual foundation in both the page and the scene." },
          ].map((item) => (
            <div key={item.number} className="rounded-2xl border border-[#D7CBBE] bg-[#EAE2D8] p-5">
              <p className="text-[10px] font-bold tracking-[0.18em] text-[#9B7844]">{item.number} / DESIGN DETAIL</p>
              <h3 className="mt-3 text-base font-semibold text-[#1A1A1A]">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#6B6257]">{item.copy}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D7CBBE] bg-[#EFE7DE] px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-[#1A1A1A]">This is only a design preview.</p>
            <p className="mt-1 text-xs text-[#6B6257]">The current ExOwn homepage and production experience are unchanged.</p>
          </div>
          <Link href="/" className="inline-flex items-center gap-2 text-xs font-bold text-[#795B2D] hover:text-[#1A1A1A]">Return to ExOwn <ArrowDown size={14} className="rotate-[-90deg]" /></Link>
        </div>
      </section>
    </main>
  );
}
