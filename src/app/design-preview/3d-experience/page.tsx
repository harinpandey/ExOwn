"use client";

import Link from "next/link";
import InteractiveCampusScene from "@/components/preview/InteractiveCampusScene";
import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Bell, BookOpen, Building2, Bike,
  ChevronDown, Clock3, Headphones, Laptop, MapPin, Megaphone,
  Search, ShieldCheck, Ticket, Users, WalletCards, Wifi,
} from "lucide-react";

const C = { ivory: "#F3EEE8", teal: "#17645F", coral: "#FF6845" } as const;

const categories = [
  { id: "buy", label: "Buy", eyebrow: "THE CAMPUS MARKETPLACE", title: "Exchange. Own.\nRepeat.", copy: "Good finds, fair prices and a second life for the things students need — all within your campus community.", search: "What are you looking for?", preview: "MacBook Air M2", meta: "Verified student listing", price: "₹48,000", icon: Laptop, tags: ["BUY", "SELL", "EXCHANGE"] },
  { id: "rent", label: "Rent", eyebrow: "BORROW MORE. BUY LESS.", title: "Everything you need.\nOnly for the semester.", copy: "Find cycles, appliances and study essentials on flexible student-friendly rental terms.", search: "Search items to rent", preview: "Campus bicycle", meta: "Semester rental · LPU", price: "₹350/mo", icon: Bike, tags: ["FLEXIBLE TERMS", "CAMPUS PICKUP"] },
  { id: "housing", label: "PG & Roommates", eyebrow: "FIND YOUR CAMPUS CORNER", title: "A better room.\nA better semester.", copy: "Discover verified PGs, flats and roommates around your university — without the noise.", search: "Search PGs, flats or roommates", preview: "LPU Gate 1 Studio PG", meta: "Student housing · LPU", price: "₹6,500/mo", icon: Building2, tags: ["PG & FLATS", "ROOMMATES"] },
  { id: "tickets", label: "Tickets & Travel", eyebrow: "PASS IT ON, NOT TO WASTE", title: "Your next plan.\nSomeone else's ticket.", copy: "Find or pass on unwanted movie, train, concert and event tickets within the student community.", search: "Search tickets and travel", preview: "Concert entry pass", meta: "Student-to-student resale", price: "₹799", icon: Ticket, tags: ["MOVIES", "EVENTS", "TRAVEL"] },
  { id: "news", label: "LPU News", eyebrow: "WHAT'S HAPPENING ON CAMPUS", title: "Stay in the loop.\nBe part of campus.", copy: "Catch campus updates, opportunities and student-relevant announcements in one dedicated space.", search: "Search campus updates", preview: "Campus bulletin", meta: "Latest campus update", price: "Read update", icon: Megaphone, tags: ["CAMPUS UPDATES", "OPPORTUNITIES"] },
] as const;

const quickCategories = [
  { label: "Mobiles", icon: Laptop }, { label: "Laptops", icon: Laptop },
  { label: "Books", icon: BookOpen }, { label: "Cycles", icon: Bike },
  { label: "Furniture", icon: Building2 }, { label: "Gaming", icon: Headphones },
  { label: "Services", icon: Wifi },
];

function SceneArtwork({ active }: { active: number }) {
  const scene = categories[active];
  const Icon = scene.icon;
  return (
    <div className="scene-wrap" aria-label={`3D illustration for ${scene.label}`}>
      <div className="scene-halo" />
      <div className="scene-orbit scene-orbit-one" />
      <div className="scene-orbit scene-orbit-two" />
      <motion.div className="scene-platform" animate={{ rotateX: [58, 62, 58], rotateZ: [-12, -8, -12] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
      <AnimatePresence mode="wait">
        <motion.div key={scene.id} className="scene-object" initial={{ opacity: 0, y: 22, scale: .9, rotateY: -18 }} animate={{ opacity: 1, y: 0, scale: 1, rotateY: 0 }} exit={{ opacity: 0, y: -16, scale: .94 }} transition={{ duration: .55 }}>
          {active === 0 && <div className="object-cluster">
            <div className="laptop-3d"><div className="laptop-screen"><div className="screen-mark">EX</div></div><div className="laptop-base" /></div>
            <div className="book-stack"><i /><i /><i /></div>
            <div className="headphone-3d"><span /><b /></div>
          </div>}
          {active === 1 && <div className="object-cluster">
            <div className="bike-3d"><svg viewBox="0 0 360 210" role="img" aria-label="Teal campus bicycle"><circle cx="75" cy="145" r="48" /><circle cx="278" cy="145" r="48" /><path d="M75 145 L137 65 L190 145 L75 145 L125 145 L174 65 L278 145 L190 145 L174 65 L225 65" /><path d="M115 55 L145 55 M212 55 L238 55" /></svg></div>
            <div className="lamp-3d"><i /><b /></div>
            <div className="fridge-3d"><span /></div>
          </div>}
          {active === 2 && <div className="object-cluster housing-cluster">
            <div className="building-3d">
              <div className="roof" /><div className="building-face front">
                <div className="window-grid">{Array.from({length: 9}, (_, i) => <i key={i} />)}</div><div className="door" />
              </div><div className="building-face side"><div className="side-windows">{Array.from({length: 6}, (_, i) => <i key={i} />)}</div></div>
              <div className="building-base" />
            </div>
            <div className="key-3d"><span /><i /></div>
            <div className="plant-3d"><i /><b /></div>
          </div>}
          {active === 3 && <div className="object-cluster ticket-cluster">
            <div className="ticket-3d"><span>EXOWN PASS</span><b>ENTRY</b><i>••••••••••</i><small>ADMIT ONE</small></div>
            <div className="backpack-3d"><i /><b /></div>
            <div className="pass-3d"><span /></div>
          </div>}
          {active === 4 && <div className="object-cluster news-cluster">
            <div className="megaphone-3d"><i /><b /></div>
            <div className="bulletin-3d"><span>EXOWN / CAMPUS</span><b>THE LATEST</b><i /><i /><i /></div>
            <div className="bell-3d"><Bell size={48} /></div>
          </div>}
        </motion.div>
      </AnimatePresence>
      <div className="scene-caption"><span className="live-dot" /> INTERACTIVE CAMPUS WORLD <span>0{active + 1} / 05</span></div>
    </div>
  );
}

export default function ExOwn3DPreviewPage() {
  const [active, setActive] = useState(2);
  const [campus, setCampus] = useState("LPU Campus");
  const [campusOpen, setCampusOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(false);
  const reduceMotion = useReducedMotion();
  const scene = categories[active];
  const listingIcon = useMemo(() => scene.icon, [scene.icon]);

  const selectCategory = (index: number) => { setActive(index); setSearched(false); };
  const submitSearch = () => setSearched(true);

  return (
    <main className="exown-preview min-h-screen overflow-hidden" style={{ background: C.ivory, color: C.teal }}>
      <div className="preview-ribbon"><span className="live-dot" /> DESIGN PREVIEW · NOT LIVE ON HOMEPAGE <span className="ribbon-right">EXOWN / CAMPUS LIFE, REIMAGINED</span></div>
      <header className="nav-shell">
        <Link href="/" className="brand-mark" aria-label="ExOwn home"><span className="brand-symbol">e</span><span>ExOwn</span></Link>
        <div className="campus-select-wrap">
          <button className="campus-select" onClick={() => setCampusOpen(!campusOpen)}><MapPin size={15} /> {campus} <ChevronDown size={14} /></button>
          {campusOpen && <div className="campus-menu">{["LPU Campus", "Delhi University", "Chandigarh University", "VIT Vellore"].map(item => <button key={item} onClick={() => { setCampus(item); setCampusOpen(false); }}>{item}</button>)}</div>}
        </div>
        <nav className="category-nav" aria-label="Marketplace sections">
          {categories.map((item, index) => <button key={item.id} onClick={() => selectCategory(index)} className={active === index ? "nav-category active" : "nav-category"}>{active === index && <motion.span layoutId="active-category" className="nav-active-pill" transition={{ type: "spring", stiffness: 350, damping: 28 }} /> }<span>{item.label}</span></button>)}
        </nav>
        <Link href="/post" className="post-cta">+ Post Something <ArrowUpRight size={15} /></Link>
      </header>

      <section className="hero-layout">
        <div className="hero-copy">
          <motion.p className="eyebrow" initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><span /> {scene.eyebrow}</motion.p>
          <AnimatePresence mode="wait">
            <motion.div key={scene.id} initial={reduceMotion ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .35 }}>
              <h1>{scene.title.split("\n").map((line, i) => <span key={line}>{line}{i === 0 && <br />}</span>)}</h1>
              <p className="hero-description">{scene.copy}</p>
              <div className="hero-tags">{scene.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
            </motion.div>
          </AnimatePresence>
          <form className="search-card" onSubmit={e => { e.preventDefault(); submitSearch(); }}>
            <div className="search-campus"><MapPin size={16} /><span>{campus}</span><span className="search-divider" /><input aria-label="Search campus listings" value={query} onChange={e => setQuery(e.target.value)} placeholder={scene.search} /></div>
            <button type="submit" className="search-button"><Search size={16} /> Search</button>
            {searched && <p className="search-feedback">Preview search for “{query || scene.search}” in {campus}. Connects to ExOwn search in the live experience.</p>}
          </form>
          <div className="trust-note"><ShieldCheck size={16} /><span>10K+ Verified Student Listings</span><span className="trust-separator">·</span><span>Campus-first community</span></div>
        </div>

        <div className="hero-stage">
          <InteractiveCampusScene active={active} />
          <div className="trust-badges">
            <div className="trust-badge"><span><BadgeCheck size={17} /></span><b>Campus<br />Verified</b></div>
            <div className="trust-badge"><span><WalletCards size={17} /></span><b>Zero<br />Advance</b></div>
            <div className="trust-badge"><span><Clock3 size={17} /></span><b>Semester<br />Rentals</b></div>
          </div>
          <AnimatePresence mode="wait">
            <motion.article key={scene.id + "-listing"} className="live-listing" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
              <div className="listing-top"><span>FEATURED ON CAMPUS</span><span className="listing-live"><i /> LIVE</span></div>
              <div className="listing-body"><div className="listing-thumb"><listingIcon size={25} /></div><div className="listing-info"><h3>{scene.preview}</h3><p>{scene.meta}</p></div></div>
              <div className="listing-bottom"><strong>{scene.price}</strong><Link href="/search" className="view-details">View Details <ArrowRight size={13} /></Link></div>
            </motion.article>
          </AnimatePresence>
        </div>
      </section>

      <section className="quick-jump">
        <div><span className="section-kicker">EXPLORE EXOWN</span><h2>Campus life, <em>sorted.</em></h2></div>
        <div className="quick-pills">{quickCategories.map(item => { const Icon = item.icon; return <button key={item.label} onClick={() => { setQuery(item.label); setSearched(true); }}><Icon size={16} />{item.label}<ArrowUpRight size={12} /></button>; })}</div>
      </section>

      <section className="curated-section">
        <div className="section-heading"><div><span className="section-kicker">GOOD THINGS MOVE FAST</span><h2>Trending on campus<span className="live-dot" /></h2></div><Link href="/search" className="text-link">Explore listings <ArrowRight size={15} /></Link></div>
        <div className="listing-grid">
          {[
            { title: "MacBook Air M1", meta: "Electronics · LPU", price: "₹42,000", tag: "CAMPUS VERIFIED", icon: Laptop },
            { title: "Semester cycle rental", meta: "Rentals · Block  Jain", price: "₹350/mo", tag: "FLEXIBLE RENTAL", icon: Bike },
            { title: "Engineering textbooks", meta: "Books · Student seller", price: "₹650", tag: "GREAT CONDITION", icon: BookOpen },
            { title: "Studio PG near Gate 1", meta: "Housing · LPU", price: "₹6,500/mo", tag: "STUDENT FAVOURITE", icon: Building2 },
          ].map((item, i) => { const Icon = item.icon; return <motion.article key={item.title} className="product-card" initial={reduceMotion ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .2 }} transition={{ delay: i * .07 }}><div className="product-art"><span className="product-tag">{item.tag}</span><Icon size={54} strokeWidth={1.15} /></div><div className="product-details"><p>{item.meta}</p><h3>{item.title}</h3><div><strong>{item.price}</strong><Link href="/search" aria-label={`View ${item.title}`}><ArrowUpRight size={17} /></Link></div></div></motion.article>; })}
        </div>
      </section>

      <section className="trust-section">
        <div className="trust-intro"><span className="section-kicker">A BETTER WAY TO CAMPUS</span><h2>Good people.<br /><em>Better exchanges.</em></h2><p>ExOwn brings your campus community closer — with more clarity, safer meetups and student-first discovery.</p></div>
        <div className="trust-features">
          <article><span className="feature-icon"><ShieldCheck size={24} /></span><h3>Campus-verified profiles</h3><p>Know you're connecting with students from your campus community.</p></article>
          <article><span className="feature-icon"><Users size={24} /></span><h3>Public campus meetups</h3><p>Make exchanges at familiar, convenient campus locations.</p></article>
          <article><span className="feature-icon"><WalletCards size={24} /></span><h3>Zero-advance mindset</h3><p>Connect directly, ask questions and agree on details before you meet.</p></article>
        </div>
      </section>

      <footer className="preview-footer"><div className="footer-brand"><span className="brand-symbol">e</span><div><b>ExOwn</b><p>Exchange. Own. Repeat.</p></div></div><div className="footer-links"><Link href="/search">Explore</Link><Link href="/post">Post a listing</Link><Link href="/housing">Housing</Link><Link href="/tickets">Tickets</Link><Link href="/news">Campus news</Link></div><p className="footer-note">A student-first campus marketplace.</p></footer>
      <div className="mobile-bottom-nav"><Link href="/">Home</Link><Link href="/search">Search</Link><Link href="/chat">Chat</Link><Link href="/profile">Profile</Link></div>

      <style jsx global>{`
        .exown-preview { --ivory:#F3EEE8; --teal:#17645F; --coral:#FF6845; font-family:Arial,Helvetica,sans-serif; }
        .exown-preview * { box-sizing:border-box; }
        .preview-ribbon { min-height:29px; display:flex; align-items:center; justify-content:center; gap:9px; padding:5px 18px; color:var(--teal); font-size:9px; font-weight:800; letter-spacing:.16em; border-bottom:1px solid rgba(23,100,95,.12); }
        .ribbon-right { position:absolute; right:4%; opacity:.62; }
        .live-dot { display:inline-block; width:7px; height:7px; flex:none; border-radius:50%; background:var(--coral); box-shadow:0 0 0 4px rgba(255,104,69,.13); }
        .nav-shell { position:relative; z-index:30; display:flex; align-items:center; gap:18px; width:min(1440px,calc(100% - 64px)); min-height:72px; margin:22px auto 0; padding:10px 14px 10px 20px; border:1px solid rgba(23,100,95,.15); border-radius:999px; background:rgba(243,238,232,.88); backdrop-filter:blur(18px); box-shadow:0 12px 35px rgba(23,100,95,.07); }
        .brand-mark { display:flex; align-items:center; gap:9px; color:var(--teal); font-size:21px; font-weight:900; letter-spacing:-1.2px; text-decoration:none; }
        .brand-symbol { display:grid; width:31px; height:31px; place-items:center; border-radius:50%; background:var(--teal); color:var(--ivory); font-family:Georgia,serif; font-size:23px; font-weight:700; }
        .campus-select-wrap { position:relative; }
        .campus-select { display:flex; align-items:center; gap:7px; border:0; background:transparent; color:var(--teal); font-size:11px; font-weight:700; white-space:nowrap; cursor:pointer; }
        .campus-menu { position:absolute; top:37px; left:0; z-index:50; width:190px; padding:7px; border:1px solid rgba(23,100,95,.15); border-radius:15px; background:var(--ivory); box-shadow:0 12px 28px rgba(23,100,95,.12); }
        .campus-menu button { display:block; width:100%; padding:10px; border:0; border-radius:9px; background:transparent; color:var(--teal); text-align:left; font-size:11px; cursor:pointer; }
        .campus-menu button:hover { background:rgba(23,100,95,.08); }
        .category-nav { display:flex; align-items:center; gap:2px; margin:auto; padding:4px; border-radius:999px; }
        .nav-category { position:relative; padding:11px 13px; border:0; border-radius:999px; background:transparent; color:var(--teal); font-size:10px; font-weight:800; white-space:nowrap; cursor:pointer; }
        .nav-category span:last-child { position:relative; z-index:1; }
        .nav-active-pill { position:absolute; inset:0; border-radius:999px; background:var(--teal); }
        .nav-category.active { color:var(--ivory); }
        .post-cta,.search-button { display:inline-flex; align-items:center; justify-content:center; gap:8px; border:0; border-radius:999px; background:var(--coral); color:var(--ivory); font-size:11px; font-weight:800; text-decoration:none; transition:transform .2s ease,box-shadow .2s ease; cursor:pointer; }
        .post-cta { padding:13px 18px; white-space:nowrap; }
        .post-cta:hover,.search-button:hover { transform:translateY(-2px) scale(1.02); box-shadow:0 9px 20px rgba(255,104,69,.2); }
        .hero-layout { position:relative; display:grid; grid-template-columns:minmax(340px,.85fr) minmax(500px,1.15fr); align-items:center; gap:20px; width:min(1440px,calc(100% - 90px)); min-height:660px; margin:12px auto 0; padding:36px 0 30px; }
        .hero-copy { position:relative; z-index:5; max-width:570px; padding:20px 0 28px 22px; }
        .eyebrow,.section-kicker { display:flex; align-items:center; gap:9px; color:var(--teal); font-size:9px; font-weight:900; letter-spacing:.19em; }
        .eyebrow span { width:22px; height:1px; background:var(--coral); }
        .hero-copy h1 { margin:25px 0 18px; color:var(--teal); font-family:Georgia,'Times New Roman',serif; font-size:clamp(52px,6vw,86px); font-weight:500; letter-spacing:-.065em; line-height:.98; }
        .hero-copy h1 span { display:inline; }
        .hero-description { max-width:440px; color:rgba(23,100,95,.8); font-size:14px; line-height:1.85; }
        .hero-tags { display:flex; flex-wrap:wrap; gap:7px; margin-top:20px; }
        .hero-tags span { padding:7px 10px; border:1px solid rgba(23,100,95,.16); border-radius:99px; color:var(--teal); font-size:8px; font-weight:900; letter-spacing:.12em; }
        .search-card { position:relative; display:flex; align-items:center; gap:9px; max-width:510px; margin-top:28px; padding:10px; border:1px solid rgba(23,100,95,.16); border-radius:19px; background:rgba(243,238,232,.91); box-shadow:0 18px 40px rgba(23,100,95,.09); }
        .search-campus { display:flex; min-width:0; flex:1; align-items:center; gap:8px; padding:4px 8px; color:var(--teal); }
        .search-campus span { flex:none; font-size:10px; font-weight:800; }
        .search-campus input { width:100%; min-width:0; border:0; outline:0; background:transparent; color:var(--teal); font-size:11px; }
        .search-campus input::placeholder { color:rgba(23,100,95,.56); }
        .search-divider { width:1px; height:25px; background:rgba(23,100,95,.18); }
        .search-button { flex:none; padding:13px 17px; }
        .search-feedback { position:absolute; top:calc(100% + 8px); left:10px; right:10px; z-index:6; padding:10px 13px; border:1px solid rgba(23,100,95,.15); border-radius:12px; background:var(--ivory); color:var(--teal); font-size:10px; box-shadow:0 8px 22px rgba(23,100,95,.1); }
        .trust-note { display:flex; align-items:center; gap:8px; margin-top:18px; color:var(--teal); font-size:10px; font-weight:700; }
        .trust-note svg { color:var(--coral); }
        .trust-separator { color:var(--coral); }
        .hero-stage { position:relative; min-width:0; height:590px; }
        .scene-wrap { position:absolute; inset:0; display:grid; place-items:center; perspective:1100px; }
        .scene-halo { position:absolute; width:min(66%,430px); aspect-ratio:1; border-radius:50%; background:radial-gradient(circle,rgba(255,104,69,.24),rgba(255,104,69,.1) 48%,rgba(255,104,69,0) 72%); filter:blur(3px); }
        .scene-orbit { position:absolute; width:66%; aspect-ratio:1; border:1px solid rgba(23,100,95,.13); border-radius:50%; transform:rotateX(67deg) rotateZ(-18deg); }
        .scene-orbit-two { width:78%; border-style:dashed; opacity:.7; transform:rotateX(68deg) rotateZ(22deg); }
        .scene-platform { position:absolute; bottom:18%; width:64%; height:25%; border:1px solid rgba(23,100,95,.22); border-radius:50%; background:linear-gradient(145deg,rgba(23,100,95,.14),rgba(243,238,232,.1)); box-shadow:0 30px 50px rgba(23,100,95,.13),inset 0 0 30px rgba(23,100,95,.08); transform-style:preserve-3d; }
        .scene-object { position:relative; z-index:2; width:100%; height:100%; transform-style:preserve-3d; }
        .object-cluster { position:absolute; inset:0; transform-style:preserve-3d; }
        .laptop-3d { position:absolute; top:23%; left:17%; width:46%; height:37%; transform:rotate(-13deg) skewY(-4deg); filter:drop-shadow(18px 25px 15px rgba(23,100,95,.18)); }
        .laptop-screen { position:absolute; top:0; left:9%; width:82%; height:78%; display:grid; place-items:center; border:7px solid var(--teal); border-radius:12px 12px 5px 5px; background:linear-gradient(145deg,#F3EEE8,rgba(23,100,95,.12)); transform:perspective(500px) rotateX(-3deg); box-shadow:inset 0 0 0 2px rgba(23,100,95,.16); }
        .screen-mark { display:grid; width:50px; height:50px; place-items:center; border-radius:50%; background:var(--teal); color:var(--ivory); font-family:Georgia,serif; font-size:23px; }
        .laptop-base { position:absolute; bottom:14%; left:0; width:100%; height:13%; border-radius:3px 3px 12px 12px; background:linear-gradient(180deg,#17645F,rgba(23,100,95,.82)); transform:perspective(250px) rotateX(48deg); }
        .book-stack { position:absolute; right:10%; bottom:22%; width:31%; height:30%; transform:rotate(12deg); filter:drop-shadow(12px 15px 10px rgba(23,100,95,.18)); }
        .book-stack i { position:absolute; right:0; width:100%; height:28%; border:2px solid var(--teal); border-radius:3px 7px 7px 3px; background:var(--coral); box-shadow:inset 0 -5px rgba(23,100,95,.12); }
        .book-stack i:nth-child(1){bottom:0;background:var(--teal)} .book-stack i:nth-child(2){bottom:28%;right:7%;background:var(--coral)} .book-stack i:nth-child(3){bottom:56%;right:2%;background:var(--ivory)}
        .headphone-3d { position:absolute; top:14%; right:13%; width:90px; height:100px; border:13px solid var(--teal); border-bottom:0; border-radius:55px 55px 0 0; transform:rotate(20deg); filter:drop-shadow(8px 12px 8px rgba(23,100,95,.16)); }
        .headphone-3d span,.headphone-3d b { position:absolute; bottom:-23px; width:24px; height:38px; border:5px solid var(--teal); border-radius:10px; background:var(--ivory); }
        .headphone-3d span{left:-13px}.headphone-3d b{right:-13px}
        .bike-3d { position:absolute; top:31%; left:7%; width:74%; filter:drop-shadow(12px 20px 12px rgba(23,100,95,.18)); transform:rotate(-8deg); }
        .bike-3d svg { width:100%; overflow:visible; }
        .bike-3d circle { fill:rgba(243,238,232,.15); stroke:var(--teal); stroke-width:8; }
        .bike-3d path { fill:none; stroke:var(--teal); stroke-width:9; stroke-linecap:round; stroke-linejoin:round; }
        .lamp-3d { position:absolute; right:9%; top:17%; width:80px; height:145px; transform:rotate(12deg); }
        .lamp-3d:before { content:""; position:absolute; top:0; left:5px; width:75px; height:36px; border-radius:70% 15% 10% 10%; background:var(--coral); transform:rotate(-15deg); box-shadow:0 0 34px rgba(255,104,69,.22); }
        .lamp-3d i { position:absolute; top:28px; left:39px; width:8px; height:90px; border-radius:9px; background:var(--teal); transform:rotate(-9deg); }
        .lamp-3d b { position:absolute; bottom:0; left:7px; width:67px; height:15px; border-radius:50%; background:var(--teal); }
        .fridge-3d { position:absolute; right:9%; bottom:16%; width:72px; height:116px; border:5px solid var(--teal); border-radius:10px; background:var(--ivory); box-shadow:12px 15px 10px rgba(23,100,95,.13); }
        .fridge-3d span { position:absolute; top:49%; left:10px; right:10px; height:2px; background:var(--teal); }
        .housing-cluster { transform:translateY(1%); }
        .building-3d { position:absolute; top:17%; left:20%; width:57%; height:62%; transform:rotateX(4deg) rotateY(-17deg); transform-style:preserve-3d; filter:drop-shadow(24px 28px 15px rgba(23,100,95,.17)); }
        .building-face.front { position:absolute; left:0; bottom:0; width:72%; height:83%; border:3px solid var(--teal); background:linear-gradient(145deg,#F3EEE8,rgba(23,100,95,.08)); transform:skewY(-2deg); }
        .building-face.side { position:absolute; right:0; bottom:0; width:29%; height:83%; border:3px solid var(--teal); background:rgba(23,100,95,.2); transform:skewY(-18deg); transform-origin:left bottom; }
        .roof { position:absolute; top:2%; left:-5%; z-index:3; width:83%; height:20%; border:3px solid var(--teal); background:var(--teal); clip-path:polygon(50% 0,100% 60%,100% 100%,0 100%,0 60%); }
        .window-grid { position:absolute; top:17%; left:12%; right:12%; display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
        .window-grid i,.side-windows i { display:block; height:42px; border:3px solid var(--teal); background:linear-gradient(145deg,#FF6845,rgba(255,104,69,.58)); box-shadow:0 0 18px rgba(255,104,69,.35); }
        .side-windows { display:grid; grid-template-columns:repeat(2,1fr); gap:12px; padding:22px 7px; }
        .side-windows i { height:34px; }
        .door { position:absolute; bottom:0; left:42%; width:22%; height:26%; border:3px solid var(--teal); border-bottom:0; background:var(--teal); }
        .building-base { position:absolute; bottom:-7%; left:-5%; width:84%; height:10%; border:2px solid var(--teal); border-radius:50%; background:rgba(23,100,95,.12); }
        .key-3d { position:absolute; right:8%; top:18%; width:95px; height:25px; border:8px solid var(--coral); border-radius:99px; transform:rotate(35deg); box-shadow:0 12px 16px rgba(23,100,95,.13); }
        .key-3d span { position:absolute; right:-22px; top:-6px; width:26px; height:22px; border:7px solid var(--coral); border-left:0; border-radius:0 8px 8px 0; }
        .key-3d i { position:absolute; left:15px; top:-7px; width:15px; height:23px; border:6px solid var(--coral); border-top:0; }
        .plant-3d { position:absolute; left:8%; bottom:16%; width:50px; height:90px; }
        .plant-3d i { position:absolute; top:0; left:15px; width:25px; height:48px; border-radius:100% 0 100% 0; background:var(--teal); transform:rotate(-30deg); }
        .plant-3d b { position:absolute; bottom:0; left:3px; width:43px; height:35px; border-radius:4px 4px 12px 12px; background:var(--coral); }
        .ticket-3d { position:absolute; top:25%; left:15%; display:flex; width:53%; height:39%; flex-direction:column; justify-content:space-around; padding:18px; border:2px dashed var(--teal); border-radius:13px; background:var(--coral); color:var(--ivory); box-shadow:18px 24px 18px rgba(23,100,95,.18); transform:rotate(-12deg); }
        .ticket-3d span,.ticket-3d small { font-size:8px; font-weight:900; letter-spacing:.16em; }.ticket-3d b{font-family:Georgia,serif;font-size:35px}.ticket-3d i{font-size:10px;letter-spacing:.18em}
        .backpack-3d { position:absolute; right:10%; top:18%; width:100px; height:135px; border:6px solid var(--teal); border-radius:35px 35px 25px 25px; background:var(--ivory); transform:rotate(13deg); box-shadow:13px 18px 13px rgba(23,100,95,.16); }
        .backpack-3d i { position:absolute; top:20px; left:20px; right:20px; height:52px; border:5px solid var(--teal); border-radius:18px; }.backpack-3d b{position:absolute;bottom:10px;left:30px;width:30px;height:10px;border-radius:99px;background:var(--coral)}
        .pass-3d { position:absolute; right:8%; bottom:18%; width:90px; height:55px; border:3px solid var(--teal); border-radius:8px; background:var(--ivory); transform:rotate(12deg); }.pass-3d span{display:block;width:100%;height:12px;margin-top:10px;background:var(--coral)}
        .megaphone-3d { position:absolute; top:25%; left:13%; width:180px; height:110px; transform:rotate(-18deg); filter:drop-shadow(12px 18px 10px rgba(23,100,95,.18)); }
        .megaphone-3d:before { content:""; position:absolute; left:35px; top:0; width:130px; height:100px; background:var(--coral); clip-path:polygon(0 28%,100% 0,100% 100%,0 72%); border:5px solid var(--teal); }
        .megaphone-3d i { position:absolute; left:0; top:30px; width:48px; height:48px; border:6px solid var(--teal); border-radius:9px; background:var(--ivory); }.megaphone-3d b{position:absolute;left:18px;bottom:-24px;width:22px;height:45px;border-radius:5px;background:var(--teal)}
        .bulletin-3d { position:absolute; right:9%; top:14%; display:flex; width:190px; height:190px; flex-direction:column; gap:12px; padding:18px; border:3px solid var(--teal); border-radius:12px; background:var(--ivory); box-shadow:14px 20px 14px rgba(23,100,95,.15); transform:rotate(8deg); }.bulletin-3d span{font-size:8px;font-weight:900;letter-spacing:.14em}.bulletin-3d b{font-family:Georgia,serif;font-size:23px}.bulletin-3d i{height:7px;border-radius:99px;background:rgba(23,100,95,.22)}.bulletin-3d i:last-child{width:60%;background:var(--coral)}
        .bell-3d { position:absolute; right:15%; bottom:14%; display:grid; width:72px; height:72px; place-items:center; border:2px solid var(--coral); border-radius:50%; background:var(--ivory); color:var(--teal); box-shadow:0 12px 20px rgba(23,100,95,.14); }
        .scene-caption { position:absolute; bottom:4%; left:50%; display:flex; align-items:center; gap:9px; width:max-content; transform:translateX(-50%); color:var(--teal); font-size:8px; font-weight:900; letter-spacing:.15em; white-space:nowrap; }.scene-caption span:last-child{margin-left:12px;opacity:.55}
        .trust-badges { position:absolute; top:10%; right:-1%; z-index:5; display:flex; flex-direction:column; gap:13px; }
        .trust-badge { display:flex; align-items:center; gap:8px; color:var(--teal); }.trust-badge span{display:grid;width:38px;height:38px;place-items:center;border:1px solid rgba(23,100,95,.18);border-radius:50%;background:rgba(243,238,232,.8);color:var(--coral);box-shadow:0 7px 15px rgba(23,100,95,.07)}.trust-badge b{font-size:9px;line-height:1.35}
        .live-listing { position:absolute; right:3%; bottom:3%; z-index:8; width:280px; padding:15px; border:1px solid rgba(23,100,95,.16); border-radius:19px; background:rgba(243,238,232,.91); backdrop-filter:blur(18px); box-shadow:0 18px 38px rgba(23,100,95,.13); }
        .listing-top,.listing-bottom { display:flex; align-items:center; justify-content:space-between; }.listing-top{font-size:8px;font-weight:900;letter-spacing:.15em}.listing-live{display:flex;align-items:center;gap:5px;color:var(--teal)}.listing-live i{width:6px;height:6px;border-radius:50%;background:var(--coral)}
        .listing-body { display:flex; align-items:center; gap:11px; margin:14px 0; }.listing-thumb{display:grid;width:47px;height:47px;flex:none;place-items:center;border-radius:13px;background:rgba(23,100,95,.1);color:var(--teal)}.listing-info h3{margin:0;color:var(--teal);font-family:Georgia,serif;font-size:15px;font-weight:700}.listing-info p{margin:4px 0 0;color:rgba(23,100,95,.7);font-size:9px}
        .listing-bottom{padding-top:11px;border-top:1px solid rgba(23,100,95,.14)}.listing-bottom strong{padding:7px 10px;border-radius:99px;background:var(--coral);color:var(--ivory);font-size:11px}.view-details{display:flex;align-items:center;gap:5px;color:var(--teal);font-size:9px;font-weight:900;text-decoration:none}
        .quick-jump,.curated-section,.trust-section { width:min(1320px,calc(100% - 90px)); margin:35px auto 0; }.quick-jump{display:flex;align-items:center;justify-content:space-between;gap:28px;padding:30px 0;border-top:1px solid rgba(23,100,95,.16);border-bottom:1px solid rgba(23,100,95,.16)}.quick-jump h2,.section-heading h2,.trust-intro h2{margin:9px 0 0;color:var(--teal);font-family:Georgia,serif;font-size:34px;font-weight:500;letter-spacing:-.04em}.quick-jump h2 em,.trust-intro h2 em{color:var(--coral);font-weight:500}
        .quick-pills{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}.quick-pills button{display:flex;align-items:center;gap:7px;padding:11px 13px;border:1px solid rgba(23,100,95,.17);border-radius:99px;background:rgba(243,238,232,.75);color:var(--teal);font-size:10px;font-weight:800;cursor:pointer;transition:background .2s,transform .2s}.quick-pills button:hover{transform:translateY(-3px);background:rgba(23,100,95,.08)}.quick-pills button svg:last-child{color:var(--coral)}
        .curated-section{margin-top:72px}.section-heading{display:flex;align-items:end;justify-content:space-between;margin-bottom:24px}.section-heading h2{font-size:39px}.section-heading h2 .live-dot{margin-left:12px;vertical-align:middle}.text-link{display:flex;align-items:center;gap:8px;color:var(--teal);font-size:11px;font-weight:900;text-decoration:none}.text-link svg{color:var(--coral)}
        .listing-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}.product-card{overflow:hidden;border:1px solid rgba(23,100,95,.14);border-radius:19px;background:rgba(243,238,232,.7);transition:transform .25s,box-shadow .25s}.product-card:hover{transform:translateY(-5px);box-shadow:0 16px 30px rgba(23,100,95,.1)}.product-art{position:relative;display:grid;height:190px;place-items:center;background:rgba(23,100,95,.07);color:var(--teal)}.product-art svg{filter:drop-shadow(8px 12px 6px rgba(23,100,95,.13))}.product-tag{position:absolute;top:13px;left:13px;padding:6px 8px;border-radius:99px;background:var(--teal);color:var(--ivory);font-size:7px;font-weight:900;letter-spacing:.1em}.product-details{padding:16px}.product-details p{margin:0;color:rgba(23,100,95,.67);font-size:9px}.product-details h3{margin:7px 0 14px;color:var(--teal);font-family:Georgia,serif;font-size:17px;font-weight:600}.product-details>div{display:flex;align-items:center;justify-content:space-between}.product-details strong{color:var(--coral);font-size:13px}.product-details a{display:grid;width:30px;height:30px;place-items:center;border-radius:50%;background:rgba(23,100,95,.1);color:var(--teal)}
        .trust-section{display:grid;grid-template-columns:.8fr 1.2fr;gap:70px;margin-top:100px;padding:55px 0;border-top:1px solid rgba(23,100,95,.16)}.trust-intro h2{font-size:48px;line-height:1.05}.trust-intro p{max-width:350px;color:rgba(23,100,95,.78);font-size:13px;line-height:1.8}.trust-features{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;align-items:center}.trust-features article{padding:10px 0}.feature-icon{display:grid;width:48px;height:48px;place-items:center;border:1px solid rgba(23,100,95,.18);border-radius:15px;color:var(--coral)}.trust-features h3{margin:18px 0 8px;color:var(--teal);font-family:Georgia,serif;font-size:17px}.trust-features p{margin:0;color:rgba(23,100,95,.72);font-size:11px;line-height:1.8}
        .preview-footer{display:flex;align-items:center;justify-content:space-between;gap:25px;min-height:150px;padding:35px max(5%,calc((100% - 1320px)/2));background:var(--teal);color:var(--ivory)}.footer-brand{display:flex;align-items:center;gap:12px}.footer-brand .brand-symbol{background:var(--ivory);color:var(--teal)}.footer-brand b{font-family:Georgia,serif;font-size:22px}.footer-brand p{margin:3px 0 0;color:rgba(243,238,232,.75);font-size:9px}.footer-links{display:flex;flex-wrap:wrap;gap:20px}.footer-links a{color:var(--ivory);font-size:10px;text-decoration:none}.footer-links a:hover{color:var(--coral)}.footer-note{color:rgba(243,238,232,.72);font-size:9px}
        .mobile-bottom-nav{display:none}
        @media(max-width:1100px){.nav-shell{width:calc(100% - 32px);gap:10px}.category-nav{gap:0}.nav-category{padding:10px 8px;font-size:9px}.hero-layout{width:calc(100% - 48px);grid-template-columns:minmax(300px,.9fr) minmax(380px,1.1fr)}.trust-badges{right:-2%}.live-listing{right:0}.quick-jump,.curated-section,.trust-section{width:calc(100% - 48px)}.quick-jump{align-items:flex-start;flex-direction:column}.quick-pills{justify-content:flex-start}.listing-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(max-width:760px){.preview-ribbon{font-size:8px}.ribbon-right{display:none}.nav-shell{width:calc(100% - 24px);min-height:0;margin-top:12px;padding:11px 12px;border-radius:22px;flex-wrap:wrap;justify-content:space-between}.brand-mark{font-size:19px}.campus-select{font-size:10px}.category-nav{order:3;width:100%;overflow-x:auto;justify-content:flex-start;padding:6px 0 0}.nav-category{padding:10px 12px;font-size:9px}.post-cta{padding:11px 13px;font-size:9px}.hero-layout{display:flex;width:calc(100% - 34px);min-height:0;flex-direction:column;gap:0;margin-top:10px;padding:35px 0 20px}.hero-copy{width:100%;padding:10px 0 0}.hero-copy h1{margin:18px 0 13px;font-size:clamp(48px,13vw,68px)}.hero-description{font-size:12px;line-height:1.7}.hero-tags{margin-top:14px}.search-card{margin-top:20px;padding:7px;gap:4px}.search-campus{gap:5px;padding:4px}.search-campus span{font-size:9px}.search-campus input{font-size:10px}.search-button{padding:12px;font-size:0}.search-button svg{width:17px;height:17px}.trust-note{font-size:9px;flex-wrap:wrap}.hero-stage{width:100%;height:410px;margin-top:8px}.scene-halo{width:75%}.scene-orbit{width:82%}.scene-platform{bottom:21%;width:75%}.laptop-3d{left:12%;top:27%;width:48%}.book-stack{right:7%;bottom:22%}.headphone-3d{right:8%;top:15%;transform:scale(.8) rotate(20deg)}.bike-3d{top:32%;left:3%;width:78%}.building-3d{top:14%;left:18%;width:62%;height:66%}.trust-badges{top:2%;right:0;flex-direction:row;gap:6px}.trust-badge{gap:4px}.trust-badge span{width:29px;height:29px}.trust-badge span svg{width:14px}.trust-badge b{font-size:7px}.live-listing{right:0;bottom:0;width:235px;padding:11px}.listing-body{margin:9px 0}.listing-thumb{width:37px;height:37px}.listing-info h3{font-size:13px}.scene-caption{bottom:17%;font-size:7px}.quick-jump,.curated-section,.trust-section{width:calc(100% - 34px)}.quick-jump{margin-top:28px;padding:24px 0}.quick-jump h2{font-size:30px}.quick-pills{gap:7px}.quick-pills button{padding:10px;font-size:9px}.curated-section{margin-top:48px}.section-heading h2{font-size:30px}.section-heading{align-items:flex-start;gap:12px}.text-link{font-size:9px;white-space:nowrap}.listing-grid{gap:10px}.product-art{height:135px}.product-details{padding:12px}.product-details h3{font-size:14px}.product-details p{font-size:8px}.product-details strong{font-size:11px}.product-tag{font-size:6px}.trust-section{grid-template-columns:1fr;gap:25px;margin-top:65px;padding:35px 0}.trust-intro h2{font-size:42px}.trust-features{grid-template-columns:1fr;gap:14px}.trust-features article{display:grid;grid-template-columns:48px 1fr;column-gap:13px;align-items:center}.feature-icon{grid-row:span 2}.trust-features h3{margin:0 0 4px}.trust-features p{grid-column:2}.preview-footer{align-items:flex-start;flex-direction:column;gap:20px;padding:30px 22px 95px}.footer-links{gap:13px}.footer-note{margin:0}.mobile-bottom-nav{position:fixed;right:12px;bottom:10px;left:12px;z-index:60;display:flex;justify-content:space-around;padding:13px 8px;border:1px solid rgba(23,100,95,.18);border-radius:20px;background:rgba(243,238,232,.94);backdrop-filter:blur(16px);box-shadow:0 9px 28px rgba(23,100,95,.12)}.mobile-bottom-nav a{color:var(--teal);font-size:10px;font-weight:800;text-decoration:none}}
        @media(prefers-reduced-motion:reduce){.exown-preview *{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
      `}
        .interactive-three-scene{position:absolute;inset:0;z-index:1;width:100%;height:100%;min-height:440px;touch-action:pan-y;isolation:isolate}.interactive-three-scene:before{content:"";position:absolute;left:50%;top:48%;width:min(76%,520px);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(255,104,69,.18),rgba(255,104,69,.07) 38%,transparent 70%);filter:blur(8px);pointer-events:none}
        .interactive-three-scene canvas{display:block;width:100%;height:100%;outline:none}
        .three-loading{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:10px;color:var(--teal);font-size:11px;font-weight:800;letter-spacing:.08em}
        .three-loading span{width:9px;height:9px;border-radius:50%;background:var(--coral);box-shadow:0 0 0 7px rgba(255,104,69,.12);animation:three-pulse 1.4s ease-in-out infinite}
        @keyframes three-pulse{50%{transform:scale(.72);opacity:.55}}
        .scene-halo,.scene-orbit,.scene-platform,.scene-object,.scene-caption{pointer-events:none}
        .trust-badges,.live-listing{z-index:5}
        @media(max-width:760px){.interactive-three-scene{min-height:390px}.hero-stage{isolation:isolate}}

      </style>
    </main>
  );
}
