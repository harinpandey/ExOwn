import type { Prisma, PrismaClient } from "@prisma/client";
import { FREE_POSTS, POSTING_PRICES, postingKind } from "./posting-prices";
import { retrySerialization } from "./db-operations";
export const postingFeesEnabled=()=>process.env.EXOWN_POSTING_FEES_ENABLED==="1";
export async function publishWithQuota(db:PrismaClient, data:Prisma.ProductUncheckedCreateInput, enforce:boolean, creditId?:string) {
 return retrySerialization(()=>db.$transaction(async tx=>{
  const locked=await tx.$queryRaw<Array<{id:string}>>`SELECT "id" FROM "User" WHERE "id" = ${data.sellerId} FOR UPDATE`;
  if(!locked.length)throw Error("Seller not found");
  const duplicate=await tx.product.findFirst({where:{sellerId:data.sellerId,title:{equals:data.title,mode:"insensitive"},price:data.price,status:{in:["LIVE","PENDING"]}}});
  if(duplicate)throw Error("You already have a similar active listing. Edit it instead.");
  if(!enforce)return tx.product.create({data});
  const sub=await tx.subscription.findUnique({where:{userId:data.sellerId}});
  if(sub?.status==="ACTIVE"&&sub.expiryDate&&sub.expiryDate>new Date()&&["PRO_SELLER","CAMPUS_BUSINESS"].includes(sub.planType))return tx.product.create({data});
  const used=await tx.listingPublication.count({where:{userId:data.sellerId}});
  let credit:string|undefined;
  const kind=postingKind(data.listingType,data.isExchangeAllowed);
  if(used>=FREE_POSTS){
    const candidates=await tx.postingPurchase.findMany({where:{userId:data.sellerId,kind,...(creditId?{id:creditId}:{})},orderBy:{createdAt:"asc"},take:100});
    for(const purchase of candidates){
      const consumed=await tx.listingPublication.findUnique({where:{creditId:purchase.id}});
      if(consumed)continue;
      const payment=await tx.payment.findUnique({where:{razorpayOrderId:purchase.orderId}});
      if(payment?.userId===data.sellerId&&payment.paymentStatus==="SUCCESS"&&payment.currency==="INR"&&payment.amount===POSTING_PRICES[kind]){credit=purchase.id;break;}
    }
    if(!credit)throw Error("Four free listings used. Purchase a listing credit to continue.");
  }
  const product=await tx.product.create({data});
  await tx.listingPublication.create({data:{userId:data.sellerId,productId:product.id,creditId:credit}});
  return product;
 },{isolationLevel:"ReadCommitted"}));
}
