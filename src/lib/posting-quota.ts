import type { Prisma, PrismaClient } from "@prisma/client";
import { FREE_POSTS, POSTING_PRICES, postingKind } from "./posting-prices";
import { retrySerialization } from "./db-operations";
export const postingFeesEnabled=()=>process.env.EXOWN_POSTING_FEES_ENABLED==="1";
async function createWithDetails(tx:Prisma.TransactionClient,data:Prisma.ProductUncheckedCreateInput){const p=await tx.product.create({data});if(p.listingType==="RENT")await tx.rentalDetail.create({data:{productId:p.id,securityDeposit:0}});if(p.listingType==="SERVICE")await tx.serviceDetail.create({data:{productId:p.id,portfolio:[]}});return p;}
export async function publishWithQuota(db:PrismaClient, data:Prisma.ProductUncheckedCreateInput, enforce:boolean, creditId?:string) {
 return retrySerialization(()=>db.$transaction(async tx=>{
  const locked=await tx.$queryRaw<Array<{id:string}>>`SELECT "id" FROM "User" WHERE "id" = ${data.sellerId} FOR UPDATE`;
  if(!locked.length)throw Error("Seller not found");
  const duplicate=await tx.product.findFirst({where:{sellerId:data.sellerId,title:{equals:data.title,mode:"insensitive"},price:data.price,status:{in:["LIVE","PENDING"]}}});
  if(duplicate)throw Error("You already have a similar active listing. Edit it instead.");
  if(!enforce)return createWithDetails(tx,data);
  const sub=await tx.subscription.findUnique({where:{userId:data.sellerId}});
  if(sub?.status==="ACTIVE"&&sub.expiryDate&&sub.expiryDate>new Date()&&["PRO_SELLER","CAMPUS_BUSINESS"].includes(sub.planType))return createWithDetails(tx,data);
  const used=await tx.listingPublication.count({where:{userId:data.sellerId}});
  let credit:string|undefined;
  const kind=postingKind(data.listingType,data.isExchangeAllowed);
  if(used>=FREE_POSTS){
    const rows=await tx.$queryRaw<Array<{id:string}>>`
      SELECT p."id" FROM "PostingPurchase" p JOIN "Payment" pay ON pay."razorpayOrderId"=p."orderId"
      WHERE p."userId"=${data.sellerId} AND p."kind"=${kind} AND p."requestId" IS NULL
      AND pay."userId"=${data.sellerId} AND pay."paymentStatus"='SUCCESS' AND pay."currency"='INR'
      AND pay."amount"=${POSTING_PRICES[kind]} AND (${creditId||""}='' OR p."id"=${creditId||""})
      AND NOT EXISTS(SELECT 1 FROM "ListingPublication" lp WHERE lp."creditId"=p."id")
      ORDER BY p."createdAt",p."id" LIMIT 1 FOR UPDATE OF pay
    `;
    credit=rows[0]?.id;
    if(!credit)throw Error("Four free listings used. Purchase a listing credit to continue.");
  }
  const product=await createWithDetails(tx,data);
  await tx.listingPublication.create({data:{userId:data.sellerId,productId:product.id,creditId:credit}});
  return product;
 },{isolationLevel:"ReadCommitted"}));
}
