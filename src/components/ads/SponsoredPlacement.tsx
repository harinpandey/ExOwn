"use client";
import { useEffect,useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight,ChevronLeft,ChevronRight } from "lucide-react";
import styles from "./SponsoredPlacement.module.css";
type Placement="HOMEPAGE"|"CATEGORY"|"SEARCH";
type Ad={id:string;title:string;sponsorName:string;imageUrl:string;linkUrl:string;isSponsored:true};
function safeHref(value:string){if(value.startsWith("/")&&!value.startsWith("//")&&!/[\\\x00-\x20]/.test(value))return value;try{const url=new URL(value);return url.protocol==="https:"||url.protocol==="http:"?url.href:null;}catch{return null;}}
function isAd(value:unknown):value is Ad{if(!value||typeof value!=="object")return false;const a=value as Record<string,unknown>;return a.isSponsored===true&&["id","title","sponsorName","imageUrl","linkUrl"].every(key=>typeof a[key]==="string")&&!!safeHref(a.linkUrl as string);}
function AdSlot({placement,target}:{placement:Placement;target:string}){
 const [ads,setAds]=useState<Ad[]>([]),[index,setIndex]=useState(0);
 useEffect(()=>{const controller=new AbortController();let active=true;fetch("/api/ads?placement="+placement+"&target="+encodeURIComponent(target),{signal:controller.signal,cache:"no-store"}).then(r=>r.ok?r.json():null).then(data=>{if(active&&Array.isArray(data?.ads))setAds(data.ads.filter(isAd).slice(0,3));}).catch(()=>{});return()=>{active=false;controller.abort();};},[placement,target]);
 const ad=ads[index];if(!ad)return null;
 const href=safeHref(ad.linkUrl);if(!href)return null;
 return <aside className={styles.slot} aria-label="Sponsored campus offer" data-ad-placement={placement}>
  <div className={styles.label}><span>Sponsored</span><span>{ad.sponsorName}</span></div>
  <a className={styles.offer} href={href} rel="sponsored noopener noreferrer" target={href.startsWith("/")?undefined:"_blank"}>
   {ad.imageUrl.startsWith("https://")&&<img key={ad.id} src={ad.imageUrl} alt="" loading="lazy" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/>}
   <div><h2>{ad.title}</h2><span className={styles.cta}>Learn more <ArrowUpRight size={16} aria-hidden="true"/></span></div>
  </a>
  {ads.length>1&&<div className={styles.controls}><button type="button" aria-label="Previous sponsored offer" onClick={()=>setIndex(i=>(i+ads.length-1)%ads.length)}><ChevronLeft size={18}/></button><span aria-live="polite">{index+1} of {ads.length}</span><button type="button" aria-label="Next sponsored offer" onClick={()=>setIndex(i=>(i+1)%ads.length)}><ChevronRight size={18}/></button></div>}
 </aside>;
}
export default function SponsoredPlacement({placement}:{placement:Placement}){const path=usePathname();const target=path==="/home"||path==="/"?"home":path.split("/")[1]||"home";return <AdSlot key={placement+target} placement={placement} target={target}/>;}
export function PublicRouteSponsor(){
 const path=usePathname();
 if(path==="/search")return <SponsoredPlacement key={path} placement="SEARCH"/>;
 if(/^\/(housing|roommates|rent|campus-living|requests)$/.test(path)||path.startsWith("/category/")||path.startsWith("/travel/category/")||path==="/travel/train"||path.startsWith("/lpu-news/")||(/^\/product\/[^/]+$/.test(path)))return <SponsoredPlacement key={path} placement="CATEGORY"/>;
 return null;
}
