import Link from "next/link";
import {getCurrentDbUser} from "@/lib/auth";
import prisma from "@/lib/prisma";
import {postingFeesEnabled} from "@/lib/posting-quota";
import {SPONSOR_PRICES,SPONSOR_DAYS} from "@/lib/posting-prices";
import {submitSponsor} from "@/actions/sponsors";
import SponsorPay from "@/components/ads/SponsorPay";
export const dynamic="force-dynamic";
export default async function Advertise({searchParams}:{searchParams:Promise<{submitted?:string;error?:string}>}){
 const params=await searchParams,user=await getCurrentDbUser(),enabled=postingFeesEnabled();
 const requests=enabled&&user&&!user.isSuspended?await prisma.sponsorRequest.findMany({where:{userId:user.id},orderBy:{createdAt:"desc"},take:30}):[];
 const purchases=requests.length?await prisma.postingPurchase.findMany({where:{userId:user!.id,requestId:{in:requests.map(r=>r.id)}}}):[];
 const payments=purchases.length?await prisma.payment.findMany({where:{userId:user!.id,razorpayOrderId:{in:purchases.map(p=>p.orderId)}}}):[];
 return <section className="mx-auto max-w-3xl px-4 py-8"><h1 className="font-serif text-4xl font-bold">Advertise on ExOwn</h1><p className="mt-2 text-sm text-muted-foreground">Reach students with a clearly labeled sponsored offer. All campaigns are reviewed before payment and run for {SPONSOR_DAYS} days after activation. No guaranteed clicks or sales.</p>
 <div className="my-6 grid gap-3 sm:grid-cols-3">{Object.entries(SPONSOR_PRICES).map(([key,amount])=><div key={key} className="rounded-xl border border-border-subtle bg-surface p-4"><p className="text-sm font-semibold">{key==="CATEGORY"?"Campus section":key==="SEARCH"?"Search results":"Homepage"}</p><p className="mt-2 text-2xl font-bold">₹{amount}</p><p className="text-xs text-muted-foreground">7 days · review required</p></div>)}</div>
 {!enabled?<p className="rounded-xl border border-border-subtle p-4 text-sm">Campaign submissions and payments are not enabled yet. These are proposed launch prices.</p>:!user?<Link className="marketplace-button rounded-xl px-4 py-3" href="/login?redirect=%2Fadvertise">Sign in to submit a campaign</Link>:user.isSuspended?<p>Campaign submissions are unavailable for this account.</p>:<form action={submitSponsor} className="grid gap-4 rounded-xl border border-border-subtle bg-surface p-5"><h2 className="text-xl font-semibold">Submit a campaign</h2>{params.submitted&&<p role="status">Submitted for review. No payment taken.</p>}{params.error&&<p role="alert">Check the campaign fields and HTTPS links.</p>}
 <label className="grid gap-1 text-sm">Business name<input name="sponsorName" required maxLength={60} className="rounded-lg border border-border-subtle bg-background p-3"/></label>
 <label className="grid gap-1 text-sm">Offer headline<input name="title" required maxLength={90} className="rounded-lg border border-border-subtle bg-background p-3"/></label>
 <label className="grid gap-1 text-sm">Placement<select name="placement" className="rounded-lg border border-border-subtle bg-background p-3"><option value="CATEGORY">Campus section · ₹149</option><option value="SEARCH">Search results · ₹249</option><option value="HOMEPAGE">Homepage · ₹399</option></select></label>
 <label className="grid gap-1 text-sm">Campus section (for section placement only)<select name="target" className="rounded-lg border border-border-subtle bg-background p-3"><option value="">Any public section</option>{[["housing","Housing"],["roommates","Roommates"],["rent","Rentals"],["travel","Tickets"],["lpu-news","LPU News"],["requests","Requests"],["category","Marketplace categories"],["campus-living","Campus living"],["product","Product details"]].map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
 <label className="grid gap-1 text-sm">Banner image URL<input name="imageUrl" type="url" required placeholder="https://" className="rounded-lg border border-border-subtle bg-background p-3"/></label>
 <label className="grid gap-1 text-sm">Destination URL<input name="linkUrl" type="url" required placeholder="https://" className="rounded-lg border border-border-subtle bg-background p-3"/></label>
 <button type="submit" className="marketplace-button rounded-xl px-4 py-3">Submit for review</button></form>}
 {requests.length>0&&<div className="mt-8"><h2 className="text-xl font-semibold">Your campaigns</h2>{requests.map(r=>{const intent=purchases.find(p=>p.requestId===r.id),paid=payments.find(p=>p.razorpayOrderId===intent?.orderId);return <article key={r.id} className="mt-3 rounded-xl border border-border-subtle bg-surface p-4"><h3 className="font-semibold">{r.title}</h3><p className="my-2 text-sm text-muted-foreground">{r.status} · ₹{r.amount}{paid?" · "+paid.paymentStatus:""}</p>{r.status==="APPROVED"&&paid?.paymentStatus!=="SUCCESS"&&paid?.paymentStatus!=="REFUNDED"&&<SponsorPay id={r.id} amount={r.amount}/>}</article>})}</div>}
 </section>;
}
