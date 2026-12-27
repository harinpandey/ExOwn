"use server";
import prisma from "@/lib/prisma";
import {requireUser,requireAdmin} from "@/lib/auth";
import {isPublicPickupLocation} from "@/lib/locationValidation";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import type {HousingType,GenderPreference,RoomTypePreference} from "@prisma/client";
const field=(form:FormData,name:string,max:number)=>String(form.get(name)||"").trim().slice(0,max);
const privateText=(value:string)=>/\b(?:room|flat|apt|apartment)\s*#?\s*\d+\b|\b\d{10,}\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(value);
async function campusId(form:FormData){const id=field(form,"campusId",100);return (await prisma.campus.findUnique({where:{id},select:{id:true}}))?.id;}
export async function submitHousing(form:FormData){
 const user=await requireUser(),campus=await campusId(form);
 const title=field(form,"title",100),description=field(form,"description",1000),address=field(form,"locality",160),type=field(form,"type",30) as HousingType;
 const rent=Number(form.get("rent")),deposit=Number(form.get("deposit")||0);
 const amenities=form.getAll("amenities").map(String).filter(x=>["Wi-Fi","Meals","AC","Laundry","Power Backup","Furnished"].includes(x));
 if(!campus||title.length<3||description.length<10||address.length<3||privateText(title+" "+description+" "+address)||!isPublicPickupLocation(address)||!["PG","ROOM","FLAT","SHARED_ROOM","STUDIO","OTHER"].includes(type)||!Number.isFinite(rent)||rent<1||rent>100000||!Number.isFinite(deposit)||deposit<0||deposit>100000||form.get("consent")!=="on")redirect("/housing/list?error=validation");
 const owner=await prisma.user.findUnique({where:{id:user.uid},select:{isProfileCompleted:true,phone:true}});
 if(!owner?.isProfileCompleted||!owner.phone)redirect("/housing/list?error=profile");
 await prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id"=${user.uid} FOR UPDATE`;
  if(await tx.housingListing.count({where:{ownerId:user.uid,status:{in:["PENDING","LIVE"]}}})>=4)throw Error("Four active or pending housing posts already exist. Pause an old one first.");
  await tx.housingListing.create({data:{ownerId:user.uid,campusId:campus,title,description,address,locality:address,type,monthlyRent:rent,securityDeposit:deposit,amenities,status:"PENDING"}});
 });
 revalidatePath("/housing");redirect("/housing/list?submitted=1");
}
export async function pauseHousing(form:FormData){
 const user=await requireUser();const id=field(form,"id",100);
 await prisma.housingListing.updateMany({where:{id,ownerId:user.uid,status:{in:["LIVE","PENDING"]}},data:{status:"PAUSED"}});revalidatePath("/housing");revalidatePath("/housing/list");
}
export async function reviewHousing(form:FormData){
 await requireAdmin();const id=field(form,"id",100),decision=field(form,"decision",20);
 if(decision!=="LIVE"&&decision!=="REJECTED")throw Error("Invalid review.");
 await prisma.housingListing.updateMany({where:{id,status:"PENDING"},data:{status:decision,isVerifiedByAdmin:decision==="LIVE"}});revalidatePath("/housing");revalidatePath("/admin/housing");
}
export async function saveRoommateProfile(form:FormData){
 const user=await requireUser(),campus=await campusId(form);
 const bio=field(form,"bio",600),budget=Number(form.get("budget")),roomType=field(form,"roomType",20) as RoomTypePreference,gender=field(form,"gender",30) as GenderPreference;
 const owner=await prisma.user.findUnique({where:{id:user.uid},select:{isProfileCompleted:true}});
 if(!owner?.isProfileCompleted)redirect("/roommates/list?error=profile");
 if(!campus||bio.length<10||privateText(bio)||!Number.isFinite(budget)||budget<0||budget>100000||!["ANY","PRIVATE","SHARED"].includes(roomType)||!["NO_PREFERENCE","MALE","FEMALE","NON_BINARY"].includes(gender))redirect("/roommates/list?error=validation");
 const visible=form.get("visible")==="on";
 const data={campusId:campus,bio,budgetMax:budget,roomType,preferredGender:gender,status:visible?"LIVE" as const:"DRAFT" as const,visibility:visible?"CAMPUS" as const:"PRIVATE" as const};
 await prisma.roommateProfile.upsert({where:{userId:user.uid},update:data,create:{userId:user.uid,...data}});
 revalidatePath("/roommates");redirect("/roommates/list?saved=1");
}
export async function hideRoommateProfile(){
 const user=await requireUser();await prisma.roommateProfile.updateMany({where:{userId:user.uid},data:{status:"PAUSED",visibility:"PRIVATE"}});revalidatePath("/roommates");revalidatePath("/roommates/list");
}
