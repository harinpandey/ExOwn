import {requireAdmin} from "@/lib/auth";
import prisma from "@/lib/prisma";
import {postingFeesEnabled} from "@/lib/posting-quota";
import {reviewSponsor} from "@/actions/sponsors";
export const dynamic="force-dynamic";
export default async function SponsorAdmin(){
 await requireAdmin();
 if(!postingFeesEnabled())return <p className="p-8">Campaign requests are not enabled. Apply the additive migration before enabling payments.</p>;
 const requests=await prisma.sponsorRequest.findMany({orderBy:{createdAt:"desc"},take:100});
 const intents=await prisma.postingPurchase.findMany({where:{requestId:{in:requests.map(r=>r.id)}}});
 const payments=await prisma.payment.findMany({where:{razorpayOrderId:{in:intents.map(i=>i.orderId)}}});
 return <section className="mx-auto max-w-4xl px-4 py-8"><h1 className="font-serif text-4xl font-bold">Sponsor requests</h1><p className="mt-2 text-sm text-muted-foreground">Review the offer and destination before approval. Activate only after captured payment.</p>{requests.map(r=>{const intent=intents.find(i=>i.requestId===r.id),payment=payments.find(p=>p.razorpayOrderId===intent?.orderId);return <article key={r.id} className="mt-4 rounded-xl border border-border-subtle bg-surface p-4"><h2 className="text-lg font-bold">{r.title}</h2><p className="text-sm">{r.sponsorName} · {r.placement} / {r.target||"all"} · ₹{r.amount} · {r.status} · {payment?.paymentStatus||"unpaid"}</p><a className="block break-all text-sm text-primary underline" href={r.linkUrl} target="_blank" rel="noopener noreferrer">Review destination</a><a className="block text-sm text-primary underline" href={r.imageUrl} target="_blank" rel="noopener noreferrer">Review banner</a><form action={reviewSponsor} className="mt-3 flex flex-wrap gap-2"><input type="hidden" name="id" value={r.id}/>{r.status==="REQUESTED"&&<><button name="decision" value="APPROVED" className="marketplace-button rounded-lg px-4 py-2">Approve for payment</button><button name="decision" value="REJECTED" className="rounded-lg border border-border-subtle px-4 py-2">Reject</button></>}{r.status==="APPROVED"&&payment?.paymentStatus==="SUCCESS"&&<button name="decision" value="PUBLISHED" className="marketplace-button rounded-lg px-4 py-2">Activate 7-day campaign</button>}</form></article>})}{!requests.length&&<p className="mt-8">No campaign requests.</p>}</section>;
}
