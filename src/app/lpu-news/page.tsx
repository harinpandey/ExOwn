import {cookies} from "next/headers";
import {requireAdmin,SESSION_COOKIE_NAME} from "@/lib/auth";
import {selectedNewsCampus} from "@/lib/news-campus";
import EditorialImage from "@/components/ui/EditorialImage";
import Link from "next/link";
import { ArrowRight,CalendarDays,Newspaper,Search } from "lucide-react";
import { getPublishedLpuNews } from "@/lib/lpu-news";
import SponsoredPlacement from "@/components/ads/SponsoredPlacement";
import styles from "./News.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"News | ExOwn",description:"Campus notices, academic updates, placements and events from your selected college."};
const categories=[["","Latest"],["CAMPUS","Campus"],["ACADEMICS","Academics"],["EXAMINATIONS","Examinations"],["PLACEMENTS","Placements"],["EVENTS","Events"],["SPORTS","Sports"],["NOTICES","Notices"]] as const;
const formatDate=(date:Date|null)=>date?new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeZone:"Asia/Kolkata"}).format(date):"Publication date not provided";
export default async function LpuNewsPage({searchParams}:{searchParams:Promise<{category?:string;q?:string}>}){
 const p=await searchParams;const category=categories.some(([value])=>value===p.category)?p.category||"":"";
 const q=typeof p.q==="string"?p.q.trim().slice(0,100):"";
 const campus=await selectedNewsCampus();
 const isAdmin=(await cookies()).has(SESSION_COOKIE_NAME)&&Boolean(await requireAdmin().catch(()=>null));
 const result=await getPublishedLpuNews(30,category||undefined,q||undefined);const [lead,...rest]=result.articles;
 const href=(value:string)=>{const params=new URLSearchParams();if(value)params.set("category",value);if(q)params.set("q",q);return "/lpu-news"+(params.size?"?"+params.toString():"");};
 return <div className={styles.page}>
  <div className={styles.hero}><div><h1>News</h1><p>Notices, academic updates, placements, events and achievements from your campus.</p>{campus&&<p className="mt-2 text-sm font-semibold text-primary">{campus.name}</p>}{isAdmin&&<Link href="/admin/lpu-news#list-news" className="marketplace-button mt-4 rounded-xl px-4 py-2.5 text-sm font-semibold">List news</Link>}</div><div className={styles.art} data-service-artwork="news" aria-hidden="true"><Newspaper size={86} strokeWidth={1.15}/></div></div>
  <div className={styles.filters}><nav aria-label="Filter news">{categories.map(([value,label])=><Link key={label} href={href(value)} aria-current={value===category?"page":undefined}>{label}</Link>)}</nav><form method="GET" action="/lpu-news" aria-label="Search campus news">{category&&<input type="hidden" name="category" value={category}/>}<label><span className="sr-only">Search news</span><input name="q" defaultValue={q} placeholder="Search news and notices"/></label><button className="marketplace-button rounded-lg px-4 py-2" type="submit"><Search size={16}/> Search</button>{q&&<Link href={category?"/lpu-news?category="+category:"/lpu-news"}>Clear</Link>}</form></div>
  {q&&<p className={styles.summary}>Results for “{q}”</p>}
  {lead?<section className={styles.editorial} aria-label="Published campus news"><Link href={"/lpu-news/"+lead.slug} className={styles.lead}>{lead.imageUrl?<EditorialImage className={styles.leadImage} src={lead.imageUrl} width={1200} eager/>:<div className={styles.leadPlaceholder}><Newspaper size={62} strokeWidth={1.1}/></div>}<div className={styles.leadBody}><span className={styles.kicker}>{lead.category.replace(/_/g," ")}</span><h2>{lead.title}</h2><p>{lead.excerpt}</p><span className={styles.date}><CalendarDays size={14}/>{formatDate(lead.publishedAt)}{lead.sourceName&&" · "+lead.sourceName}</span><span className={styles.read}>Read story <ArrowRight size={16}/></span></div></Link>
   <div className={styles.feed}><h2>More campus updates</h2>{rest.length?rest.map(article=><Link key={article.id} href={"/lpu-news/"+article.slug} className={styles.story}>{article.imageUrl?<EditorialImage className={styles.thumb} src={article.imageUrl} width={480}/>:<span className={styles.thumb}><Newspaper size={25}/></span>}<div><span className={styles.kicker}>{article.category.replace(/_/g," ")}</span><h3>{article.title}</h3><span className={styles.date}>{formatDate(article.publishedAt)}</span></div><ArrowRight size={17} className={styles.arrow}/></Link>):<p className={styles.summary}>No additional published stories.</p>}</div></section>:<section className={styles.empty}><Newspaper size={36}/><h2>{result.unavailable?"News is temporarily unavailable":result.configured?(category||q?"No matching stories":"No news for this campus yet"):"News isn't live yet"}</h2><p>{result.unavailable?"Please check back shortly.":result.configured?(category||q?"Try another category or keyword.":"Published updates for your college will appear here."):"University updates will appear here when the news feed is connected."}</p>{q&&<Link href="/lpu-news">See all news</Link>}</section>}
  <div className={styles.notice}><Newspaper size={22}/><p>Check original sources for official dates, instructions and deadlines.</p></div><SponsoredPlacement placement="CATEGORY"/>
 </div>;
}
