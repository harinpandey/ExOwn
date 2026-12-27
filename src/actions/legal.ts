"use server";
import prisma from "@/lib/prisma";
import {requireUser} from "@/lib/auth";
import {LEGAL_VERSION} from "@/lib/legal-version";

export async function recordPolicyAcceptance(input:{version:string;termsAccepted:boolean;privacyAcknowledged:boolean;adultConfirmed:boolean}){
 if(input?.version!==LEGAL_VERSION||input.termsAccepted!==true||input.privacyAcknowledged!==true||input.adultConfirmed!==true)throw Error("Please review the current terms and confirm your eligibility.");
 const user=await requireUser();
 // One versioned receipt per account, even if two tabs complete sign-in together.
 await prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id"=${user.uid} FOR UPDATE`;
  const receipt=await tx.activityLog.findFirst({where:{userId:user.uid,actionType:"LEGAL_ACCEPTANCE",metadata:{path:["version"],equals:LEGAL_VERSION}},select:{id:true}});
  if(!receipt)await tx.activityLog.create({data:{userId:user.uid,actionType:"LEGAL_ACCEPTANCE",metadata:{version:LEGAL_VERSION,termsAccepted:true,privacyAcknowledged:true,adultConfirmed:true}}});
 });
 return {success:true};
}
