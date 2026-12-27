import Link from "next/link";
import { ArrowRight,CalendarDays,MapPin,Ticket,TrainFront,BusFront,Music,Clapperboard,Trophy,GraduationCap,Search } from "lucide-react";
import { getPublicTicketListings } from "@/actions/tickets";
import SponsoredPlacement from "@/components/ads/SponsoredPlacement";
import BrandLogo from "@/components/ui/BrandLogo";
import styles from "./TicketDirectory.module.css";
export type TicketFilters={q?:string;type?:string;category?:string;from?:string;to?:string;date?:string;location?:string;period?:string;sort?:string};
const kinds=[["all","All"],["events","Events"],["travel","Travel"],["train","Train"],["taxi","Taxi / cab"],["movie","Movies"],["sports","Sports"],["concert","Concerts"],["campus","Campus events"],["other","Other"]] as const;
const categories={TRAIN:{label:"Train",icon:TrainFront},TAXI:{label:"Taxi / cab",icon:BusFront},MOVIE:{label:"Movie",icon:Clapperboard},SPORTS:{label:"Sports",icon:Trophy},CONCERT:{label:"Concert",icon:Music},CAMPUS_EVENT:{label:"Campus event",icon:GraduationCap},OTHER:{label:"Other",icon:Ticket}};
const safe=(value:unknown,max=120)=>typeof value==="string"?value.trim().slice(0,max):"";
export default async function TicketDirectory({filters,landing=false}:{filters:TicketFilters;landing?:boolean}){
 const type=kinds.some(([id])=>id===filters.type)?filters.type!:"all";
 const period=["today","week"].includes(filters.period||"")?filters.period!:"";
 const sort=["price_asc","upcoming"].includes(filters.sort||"")?filters.sort!:"latest";
 const q=safe(filters.q,100),from=safe(filters.from),to=safe(filters.to),location=safe(filters.location),date=safe(filters.date,10);
 const current={type,q,from,to,location,date,period,sort};
 const listings=await getPublicTicketListings(current);
 function url(changes:Partial<typeof current>){const p=new URLSearchParams();Object.entries({...current,...changes}).forEach(([key,value])=>{if(value&&value!=="all"&&value!=="latest")p.set(key,value);});return "/travel/search"+(p.size?"?"+p.toString():"");}
 return <div className={styles.page}>
  <div className={styles.hero}><div><p className={styles.kicker}>ExOwn Tickets · LPU</p><h1>{landing?"Campus tickets, passed on responsibly.":"Find your next ticket."}</h1><p>Browse student-listed event passes and travel tickets. Check with the original issuer before arranging any transfer.</p><div className={styles.actions}><Link className="marketplace-button rounded-xl px-4 py-3" href="/travel/list">List a ticket <ArrowRight size={16}/></Link><Link className={styles.secondary} href="/travel/train">Train route search</Link></div></div><div data-service-artwork="tickets" aria-hidden="true" className={styles.art}><div className={styles.paperBack}/><div className={styles.paperFront}><div className={styles.paperMain}><BrandLogo/><span>Campus tickets</span><small>Illustrative pass</small></div><div className={styles.paperStub}><Ticket size={28} strokeWidth={1.4}/><span>ExOwn</span></div></div></div></div>
  <div className={styles.filter}>
   <nav aria-label="Ticket categories">{kinds.map(([id,label])=><Link key={id} aria-current={type===id?"page":undefined} href={url({type:id,from:"",to:"",location:""})}>{label}</Link>)}</nav>
   <form method="GET" action="/travel/search" aria-label="Search tickets">
    <input type="hidden" name="type" value={type}/>{period&&<input type="hidden" name="period" value={period}/>}
    {from&&<input type="hidden" name="from" value={from}/>}{to&&<input type="hidden" name="to" value={to}/>}{location&&<input type="hidden" name="location" value={location}/>}
    <label className={styles.query}><span className="sr-only">Search tickets</span><input name="q" defaultValue={q} placeholder="Event, city or venue"/></label>
    <label><span className="sr-only">Ticket date</span><input type="date" name="date" defaultValue={date}/></label>
    <label><span className="sr-only">Sort tickets</span><select name="sort" defaultValue={sort}><option value="latest">Latest</option><option value="upcoming">Upcoming date</option><option value="price_asc">Lowest price</option></select></label>
    <button type="submit" className="marketplace-button rounded-lg px-4 py-2"><Search size={16}/> Search</button>
   </form>
   <nav aria-label="Ticket date filters"><Link href={url({period:"",date:""})} aria-current={!period&&!date?"page":undefined}>Any date</Link><Link href={url({period:"today",date:""})} aria-current={period==="today"&&!date?"page":undefined}>Today</Link><Link href={url({period:"week",date:""})} aria-current={period==="week"&&!date?"page":undefined}>Next 7 days</Link>{(q||from||to||location||date||period)&&<Link href="/travel/search">Clear filters</Link>}</nav>
   {(from||to||location)&&<p className={styles.muted}>{[from&&"From "+from,to&&"To "+to,location].filter(Boolean).join(" · ")}</p>}
  </div>
  <div className={styles.content}><section><div className={styles.results}><h2>{landing?"Recently listed tickets":"Ticket results"}</h2><span>{listings.length===60?"60+ results":listings.length+" results"}</span></div>
  {listings.length?<div className={styles.grid}>{listings.map(item=>{const kind=categories[item.category];const Icon=kind.icon;return <article key={item.id} className={styles.card}><div className={styles.cardArt}><Icon size={44} strokeWidth={1.25}/><span>{kind.label}</span></div><div className={styles.cardBody}><h3>{item.title}</h3><p className={styles.muted+" line-clamp-3"}>{item.description}</p><p className={styles.meta}><CalendarDays size={15}/>{item.ticketDate?new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeZone:"Asia/Kolkata"}).format(item.ticketDate):"Date not specified"}</p>{(item.origin||item.destination||item.venue)&&<p className={styles.meta}><MapPin size={15}/>{[item.origin,item.destination].filter(Boolean).join(" → ")||item.venue}</p>}<div className={styles.price}><strong>{item.price===0?"Free":"₹"+item.price.toLocaleString("en-IN")}</strong><span>{item.quantity} available</span></div><Link href={"/chat/"+encodeURIComponent(item.sellerUid)} className="marketplace-button rounded-lg px-3 py-2.5">Contact seller <ArrowRight size={15}/></Link></div></article>})}</div>:<div className={styles.empty}><Ticket size={32}/><h3>No matching tickets</h3><p>Try a different category or date. Approved listings will appear here.</p><Link href="/travel/list" className={styles.secondary}>List a ticket</Link></div>}
  </section><aside className={styles.side}><h2>Before arranging a transfer</h2><ol><li>Check the date, venue or travel route.</li><li>Confirm whether the issuer allows the ticket to be transferred.</li><li>Contact the seller and agree on the details. Do not share active QR codes publicly.</li></ol><Link href="/safety">Read safety tips <ArrowRight size={14}/></Link><p className={styles.muted}>ExOwn does not issue tickets or guarantee entry. Ticket proof images are not shown in this public directory.</p></aside></div>
  <SponsoredPlacement placement="CATEGORY"/>
 </div>;
}
