import {requireAdmin} from "@/lib/auth";
import prisma from "@/lib/prisma";
import news from "@/lib/lpu-news-prisma";
import tickets from "@/lib/tickets-prisma";
export const dynamic="force-dynamic";
type Probe={name:string;configured:boolean;check:()=>Promise<unknown>};
export default async function DatabaseHealth(){
 await requireAdmin();
 const main=!!process.env.DATABASE_URL;
 const probes:Probe[]=[
 {name:"Marketplace products / exchange / rent / services",configured:main,check:()=>prisma.product.findFirst({select:{id:true}})},
 {name:"Rental detail records",configured:main,check:()=>prisma.rentalDetail.findFirst({select:{id:true}})},
 {name:"Service detail records",configured:main,check:()=>prisma.serviceDetail.findFirst({select:{id:true}})},
 {name:"Housing",configured:main,check:()=>prisma.housingListing.findFirst({select:{id:true}})},
 {name:"Roommates",configured:main,check:()=>prisma.roommateProfile.findFirst({select:{id:true}})},
 {name:"Student requests",configured:main,check:()=>prisma.buyingRequest.findFirst({select:{id:true}})},
 {name:"Messaging",configured:main,check:()=>prisma.message.findFirst({select:{id:true}})},
 {name:"Advertisements",configured:main,check:()=>prisma.ad.findFirst({select:{id:true}})},
 {name:"Payments",configured:main,check:()=>prisma.payment.findFirst({select:{id:true}})},
 {name:"Listing publication ledger",configured:main,check:()=>prisma.listingPublication.findFirst({select:{id:true}})},
 {name:"Posting purchases",configured:main,check:()=>prisma.postingPurchase.findFirst({select:{id:true}})},
 {name:"Sponsorship requests",configured:main,check:()=>prisma.sponsorRequest.findFirst({select:{id:true}})},
 {name:"LPU News (separate database)",configured:!!process.env.LPU_NEWS_DATABASE_URL,check:()=>news.lpuNewsArticle.findFirst({select:{id:true}})},
 {name:"Tickets (separate database)",configured:!!process.env.TICKETS_DATABASE_URL,check:()=>tickets.ticketListing.findFirst({select:{id:true}})}
 ];
 // Sequential probes avoid creating a burst of connections on a constrained database.
 const results=[];for(const p of probes){if(!p.configured){results.push({name:p.name,status:"Not configured",ms:null});continue;}const start=Date.now();try{const row=await p.check();results.push({name:p.name,status:row?"Readable · records exist":"Readable · empty table",ms:Date.now()-start});}catch{results.push({name:p.name,status:"Read failed",ms:Date.now()-start});}}
 return <section className="mx-auto max-w-4xl px-4 py-8"><h1 className="font-serif text-4xl font-bold">Database health</h1><p className="mt-2 text-sm text-muted-foreground">Read-only probes from this deployment. Empty tables can be healthy. No records or credentials are shown and no data is modified. These checks do not prove write or payment functionality.</p><div className="mt-6 overflow-x-auto rounded-xl border border-border-subtle bg-surface"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-3">Section</th><th className="p-3">Read status</th><th className="p-3">Time</th></tr></thead><tbody>{results.map(r=><tr key={r.name} className="border-t border-border-subtle"><td className="p-3">{r.name}</td><td className="p-3">{r.status}</td><td className="p-3">{r.ms===null?"—":r.ms+" ms"}</td></tr>)}</tbody></table></div><p className="mt-4 text-xs text-muted-foreground">Checked {new Date().toISOString()} · reload this page for a new check.</p></section>;
}
