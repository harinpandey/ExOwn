"use server";
import prisma from "@/lib/prisma";
import {requireUser} from "@/lib/auth";
import {getRazorpay} from "@/lib/razorpay";
import {FREE_POSTS,POSTING_PRICES,SPONSOR_PRICES,type PostingKind} from "@/lib/posting-prices";
import {postingFeesEnabled} from "@/lib/posting-quota";
import {validPaymentSignature} from "@/lib/payment-verification";
import {recordCapturedPayment} from "@/lib/payment-capture";
import {randomUUID} from "node:crypto";
export async function getPostingAllowance(){
 const user=await requireUser();
 if(!postingFeesEnabled())return {enabled:false,used:0,remaining:FREE_POSTS,credits:[] as string[]};
 const sub=await prisma.subscription.findUnique({where:{userId:user.uid}});
 if(sub?.status==="ACTIVE"&&sub.expiryDate&&sub.expiryDate>new Date()&&["PRO_SELLER","CAMPUS_BUSINESS"].includes(sub.planType))return {enabled:true,used:0,remaining:FREE_POSTS,credits:Object.keys(POSTING_PRICES),subscription:true};
 const used=await prisma.listingPublication.count({where:{userId:user.uid}});
 const [purchases,consumed]=await Promise.all([prisma.postingPurchase.findMany({where:{userId:user.uid,requestId:null},take:100,orderBy:{createdAt:"desc"}}),prisma.listingPublication.findMany({where:{userId:user.uid,creditId:{not:null}},select:{creditId:true}})]);
 const spent=new Set(consumed.map(x=>x.creditId));
 const available=purchases.filter(x=>!spent.has(x.id));
 const payments=await prisma.payment.findMany({where:{userId:user.uid,razorpayOrderId:{in:available.map(x=>x.orderId)},paymentStatus:"SUCCESS",currency:"INR"},select:{razorpayOrderId:true,amount:true}});
 return {enabled:true,used,remaining:Math.max(0,FREE_POSTS-used),credits:available.filter(x=>Object.hasOwn(POSTING_PRICES,x.kind)&&payments.some(p=>p.razorpayOrderId===x.orderId&&p.amount===POSTING_PRICES[x.kind as PostingKind])).map(x=>x.kind)};
}
export async function createPostingOrder(kind:PostingKind|"SPONSOR",requestId?:string){
 const user=await requireUser();
 if(!postingFeesEnabled())throw Error("Posting payments are not enabled yet.");
 let amount:number;
 if(kind==="SPONSOR"){
  if(typeof requestId!=="string"||!requestId||requestId.length>100)throw Error("Invalid campaign identifier.");
  const request=await prisma.sponsorRequest.findFirst({where:{id:requestId,userId:user.uid,status:"APPROVED"}});
  if(!request)throw Error("Campaign must be approved before payment.");
  amount=request.amount; if(amount!==SPONSOR_PRICES[request.placement])throw Error("Campaign price needs review.");
 }else{
  if(!Object.hasOwn(POSTING_PRICES,kind))throw Error("Invalid listing type.");
  const allowance=await getPostingAllowance();
  if(allowance.remaining>0||allowance.credits.includes(kind))throw Error("You already have a free or paid listing available.");
  amount=POSTING_PRICES[kind];
 }
 const gateway=getRazorpay();
 // Reuse an unpaid order rather than issuing multiple payable orders on retries.
 const existing=await prisma.postingPurchase.findFirst({where:{userId:user.uid,kind,requestId:kind==="SPONSOR"?requestId:null},orderBy:{createdAt:"desc"}});
 if(existing){
  const payment=await prisma.payment.findUnique({where:{razorpayOrderId:existing.orderId}});
  if(payment?.paymentStatus==="SUCCESS"&&kind==="SPONSOR")throw Error("Campaign has already been paid.");
  if(payment&&(payment.paymentStatus==="PENDING"||payment.paymentStatus==="FAILED")&&payment.amount===amount){
    const order=await gateway.orders.fetch(existing.orderId);if(order.status==="paid")throw Error("Payment is awaiting confirmation. Refresh before retrying.");return {id:order.id,amount:Number(order.amount),key:process.env.RAZORPAY_KEY_ID};
  }
 }
 const order=await gateway.orders.create({amount:amount*100,currency:"INR",receipt:"post_"+randomUUID().replace(/-/g,"").slice(0,28)});
 await prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${user.uid} FOR UPDATE`;
  if(kind==="SPONSOR"){
   const current=await tx.sponsorRequest.findFirst({where:{id:requestId,userId:user.uid,status:"APPROVED"}});
   if(!current)throw Error("Campaign approval changed.");
  }
  const last=await tx.postingPurchase.findFirst({where:{userId:user.uid,kind,requestId:kind==="SPONSOR"?requestId:null},orderBy:{createdAt:"desc"}});
  if(last?.id!==existing?.id)throw Error("Another payment order was created. Retry to use it.");
  if(kind==="SPONSOR"&&last)throw Error("This campaign has an existing payment record. Contact support for a refunded order.");
  await tx.payment.create({data:{userId:user.uid,amount,currency:"INR",razorpayOrderId:order.id,paymentStatus:"PENDING"}});
  await tx.postingPurchase.create({data:{userId:user.uid,kind,orderId:order.id,requestId:kind==="SPONSOR"?requestId:null}});
 });
 return {id:order.id,amount:Number(order.amount),key:process.env.RAZORPAY_KEY_ID};
}
export async function verifyPostingOrder(data:{razorpay_order_id:string;razorpay_payment_id:string;razorpay_signature:string}){
 const user=await requireUser();
 const {razorpay_order_id:orderId,razorpay_payment_id:paymentId,razorpay_signature:signature}=data;
 if(!validPaymentSignature(orderId+"|"+paymentId,signature,process.env.RAZORPAY_KEY_SECRET))throw Error("Invalid payment signature.");
 const intent=await prisma.postingPurchase.findUnique({where:{orderId}});
 if(!intent||intent.userId!==user.uid)throw Error("Payment does not belong to this account.");
 const gateway=await getRazorpay().payments.fetch(paymentId);
 await recordCapturedPayment(orderId,paymentId,gateway,{userId:user.uid,flow:"posting"});
 return {success:true};
}
