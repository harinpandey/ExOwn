"use server";
import prisma from "@/lib/prisma";
import {requireUser,requireAdmin} from "@/lib/auth";
import {postingFeesEnabled} from "@/lib/posting-quota";
import {SPONSOR_PRICES,SPONSOR_DAYS,type SponsorPlacement} from "@/lib/posting-prices";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
const targets=["housing","roommates","rent","travel","lpu-news","requests","category","campus-living","product"];
function https(value:string){try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&!!u.hostname;}catch{return false;}}
export async function submitSponsor(form:FormData){
 const user=await requireUser();if(!postingFeesEnabled())throw Error("Campaign requests are not enabled yet.");
 const title=String(form.get("title")||"").trim().slice(0,90),sponsorName=String(form.get("sponsorName")||"").trim().slice(0,60),imageUrl=String(form.get("imageUrl")||"").trim(),linkUrl=String(form.get("linkUrl")||"").trim();
 const placement=String(form.get("placement")||"") as SponsorPlacement;
 const target=placement==="CATEGORY"?(String(form.get("target")||"")||null):null;
 if(!Object.hasOwn(SPONSOR_PRICES,placement)||title.length<3||sponsorName.length<2||imageUrl.length>2048||linkUrl.length>2048||!https(imageUrl)||!https(linkUrl)||(target&&!targets.includes(target)))redirect("/advertise?error=validation");
 await prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${user.uid} FOR UPDATE`;
  if(await tx.sponsorRequest.count({where:{userId:user.uid,status:{in:["REQUESTED","APPROVED"]}}})>=5)throw Error("You have five pending campaigns. Finish those first.");
  await tx.sponsorRequest.create({data:{userId:user.uid,title,sponsorName,imageUrl,linkUrl,placement,target,amount:SPONSOR_PRICES[placement]}});
 });
 redirect("/advertise?submitted=1");
}
export async function reviewSponsor(form:FormData){
 await requireAdmin();if(!postingFeesEnabled())throw Error("Campaign requests are not enabled.");
 const id=String(form.get("id")||""),decision=String(form.get("decision")||"");
 if(!id||id.length>100||!["APPROVED","REJECTED","PUBLISHED"].includes(decision))throw Error("Invalid campaign review.");
 await prisma.$transaction(async tx=>{
  const rows=await tx.$queryRaw<Array<{id:string}>>`SELECT "id" FROM "SponsorRequest" WHERE "id"=${id} FOR UPDATE`;
  if(!rows.length)throw Error("Campaign not found.");
  const request=await tx.sponsorRequest.findUniqueOrThrow({where:{id}});
  if(decision==="APPROVED"||decision==="REJECTED"){
    if(request.status!=="REQUESTED")throw Error("Only new requests can be reviewed.");
    await tx.sponsorRequest.update({where:{id},data:{status:decision}});return;
  }
  if(request.status!=="APPROVED")throw Error("Campaign is not approved.");
  const intent=await tx.postingPurchase.findUnique({where:{requestId:id}});
  const payment=intent?await tx.payment.findUnique({where:{razorpayOrderId:intent.orderId}}):null;
  if(payment)await tx.$queryRaw`SELECT "id" FROM "Payment" WHERE "id"=${payment.id} FOR UPDATE`;
  const confirmed=payment?await tx.payment.findUnique({where:{id:payment.id}}):null;
  if(!confirmed||confirmed.userId!==request.userId||confirmed.paymentStatus!=="SUCCESS"||confirmed.currency!=="INR"||confirmed.amount!==request.amount)throw Error("Confirmed payment is required.");
  const now=new Date(),end=new Date(now.getTime()+SPONSOR_DAYS*86400000);
  // Reject activation if the shared placement has three overlapping active campaigns.
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(771923)`;
  if(await tx.ad.count({where:{placement:request.placement,isActive:true,startDate:{lt:end},endDate:{gt:now}}})>=3)throw Error("Placement is full. Activate after an existing campaign expires.");
  const ad=await tx.ad.create({data:{title:request.title,sponsorName:request.sponsorName,imageUrl:request.imageUrl,linkUrl:request.linkUrl,placement:request.placement,target:request.target,isActive:true,startDate:now,endDate:end}});
  await tx.sponsorRequest.update({where:{id},data:{status:"PUBLISHED",adId:ad.id}});
 });
 revalidatePath("/admin/sponsors");revalidatePath("/advertise");
}
