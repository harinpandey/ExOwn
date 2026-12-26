"use client";
import RouteObjectButton from "@/components/objects/RouteObjectButton";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { HousePlus, KeyRound, Newspaper, TicketCheck, ShoppingBag, Users, RefreshCw } from "lucide-react";

const destinations = [
  { id:"market",label:"Marketplace",href:"/search",icon:ShoppingBag },
  { id:"rentals",label:"Rent",href:"/rent",icon:KeyRound },
  { id:"exchange",label:"Exchange",href:"/search?exchange=true",icon:RefreshCw },
  { id:"housing",label:"Housing & PGs",href:"/housing",icon:HousePlus },
  { id:"roommates",label:"Roommates",href:"/roommates",icon:Users },
  { id:"tickets",label:"Tickets",href:"/travel",icon:TicketCheck },
  { id:"news",label:"LPU News",href:"/lpu-news",icon:Newspaper },
];
export default function ExperienceSwitcher() {
  const pathname = usePathname();
  const [query,setQuery] = useState({ type:"", exchange:false });
  useEffect(() => {
    const sync = () => { const p=new URLSearchParams(window.location.search);setQuery({type:p.get("listingType")||"",exchange:p.get("exchange")==="true"}); };
    sync();
    window.addEventListener("popstate",sync);
    return () => window.removeEventListener("popstate",sync);
  },[pathname]);
  return <nav className="exown-nav-services" aria-label="ExOwn services">
    <RouteObjectButton/>
    {destinations.map(item => {
      const Icon=item.icon;
      const active=item.id==="market" ? (pathname==="/" || pathname==="/search"&&!query.exchange&&query.type!=="RENT") : item.id==="exchange" ? pathname==="/search"&&query.exchange : item.id==="rentals" ? pathname==="/rent"||pathname==="/search"&&query.type==="RENT" : pathname===item.href||pathname.startsWith(item.href+"/");
      return <Link key={item.id} href={item.href} aria-current={active?"page":undefined} onClick={()=>{
        const type=item.id==="rentals"?"RENT":"";
        setQuery({type,exchange:item.id==="exchange"});
        window.dispatchEvent(new CustomEvent("exown:listing-type-change",{detail:type}));
      }}><Icon size={16} aria-hidden="true"/>{item.label}</Link>;
    })}
  </nav>;
}
