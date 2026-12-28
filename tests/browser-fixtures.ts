import { PrismaClient } from "@prisma/client";
import { PrismaClient as NewsClient } from "../src/generated/lpu-news-client";
import { PrismaClient as TicketsClient } from "../src/generated/tickets-client";

const url = new URL(process.env.DATABASE_URL || "postgresql://invalid@invalid/invalid");
if (process.env.EXOWN_BROWSER_TEST !== "1" || !["127.0.0.1", "localhost"].includes(url.hostname) ||
    url.pathname !== "/exown_ci" || url.searchParams.get("schema") !== "public") {
  throw new Error("Browser fixtures require the explicit isolated exown_ci database.");
}

for(const [name,schema] of [["LPU_NEWS_DATABASE_URL","lpu_news"],["TICKETS_DATABASE_URL","tickets"]] as const){const target=new URL(process.env[name]||"postgresql://invalid@invalid/invalid");if(!["127.0.0.1","localhost"].includes(target.hostname)||target.pathname!=="/exown_ci"||target.searchParams.get("schema")!==schema)throw Error("Section fixtures require isolated schemas");}

async function main() {
  const db = new PrismaClient();
  try {
    const seller = await db.user.upsert({ where: { id: "browser-seller" }, update: {}, create: {
      id: "browser-seller", name: "Browser fixture seller", isVerified: true,
      isProfileCompleted: true, email: "fixture@example.test",
    } });
    const country = await db.country.upsert({ where: { id: "browser-country" }, update: {}, create: {
      id: "browser-country", name: "India", slug: "india",
    } });
    const state = await db.state.upsert({ where: { id: "browser-state" }, update: {}, create: {
      id: "browser-state", name: "Punjab", slug: "punjab", countryId: country.id,
    } });
    const city = await db.city.upsert({ where: { id: "browser-city" }, update: {}, create: {
      id: "browser-city", name: "Jalandhar", slug: "jalandhar", stateId: state.id,
    } });
    const campus = await db.campus.upsert({ where: { id: "browser-campus" }, update: {}, create: {
      id: "browser-campus", name: "Lovely Professional University", slug: "lpu", cityId: city.id,
    } });
    const otherCampus = await db.campus.upsert({ where: { id: "browser-campus-cu" }, update: {}, create: {
      id: "browser-campus-cu", name: "Chandigarh University", slug: "cu", cityId: city.id,
    } });
    const category = await db.category.upsert({ where: { id: "browser-category" }, update: {}, create: {
      id: "browser-category", name: "Browser fixture books", slug: "browser-fixture-books",
    } });
    const common = { sellerId: seller.id, categoryId: category.id, campusId: campus.id,
      description: "Synthetic browser regression fixture", pickupLocation: "Test campus",
      images: ["/exown-icon.png"], inventory: 1, status: "LIVE" as const };
    const products = [
      { id: "browser-book-a", title: "Browser fixture notebook Alpha", price: 100, listingType: "SELL" as const, isUrgent: true },
      { id: "browser-clearance-chair", title: "Browser fixture clearance chair", price: 1200, listingType: "SELL" as const, isUrgent: true },
      { id: "browser-cu-book", title: "Browser fixture notebook other campus", price: 75, listingType: "SELL" as const, campusId: otherCampus.id },
      { id: "browser-book-b", title: "Browser fixture notebook Beta", price: 200, listingType: "SELL" as const },
      { id: "browser-rental", title: "Browser fixture rental", price: 50, listingType: "RENT" as const },
      { id: "browser-service", title: "Browser fixture service", price: 80, listingType: "SERVICE" as const },
      { id: "browser-draft", title: "Browser fixture unpublished", price: 1, listingType: "SELL" as const, status: "DRAFT" as const },
    ];
    for (const product of products) {
      await db.product.upsert({ where: { id: product.id }, update: { ...common, ...product }, create: { ...common, ...product } });
    }
    await db.rentalDetail.upsert({ where: { productId: "browser-rental" }, update: {}, create: { productId: "browser-rental", securityDeposit: 100 } });
    await db.serviceDetail.upsert({ where: { productId: "browser-service" }, update: {}, create: { productId: "browser-service", hourlyRate: 80, portfolio: [] } });
    await db.housingListing.upsert({where:{id:"browser-housing"},update:{},create:{id:"browser-housing",ownerId:seller.id,campusId:campus.id,title:"Browser fixture campus room",description:"Synthetic housing fixture",type:"PG",status:"LIVE",monthlyRent:5000,address:"Law Gate",locality:"Law Gate",amenities:[]}});
    await db.roommateProfile.upsert({where:{userId:seller.id},update:{},create:{id:"browser-roommate",userId:seller.id,campusId:campus.id,bio:"Browser fixture roommate bio",budgetMin:2000,budgetMax:5000,status:"LIVE",visibility:"CAMPUS"}});
    await db.buyingRequest.upsert({where:{id:"browser-request"},update:{},create:{id:"browser-request",userId:seller.id,title:"Browser fixture student request",description:"Synthetic request for a textbook",budget:300,isActive:true}});
    const now=new Date();const start=new Date(now.getTime()-86400000),end=new Date(now.getTime()+86400000);
    for(const [id,placement,isActive] of [["browser-ad-home","HOMEPAGE",true],["browser-ad-search","SEARCH",true],["browser-ad-category-a","CATEGORY",true],["browser-ad-category-b","CATEGORY",true],["browser-ad-disabled","CATEGORY",false]] as const){
      const data={title:"Browser fixture "+id,sponsorName:"Synthetic test sponsor",imageUrl:"https://example.test/ad.png",linkUrl:"/housing",placement,isActive,startDate:start,endDate:end};
      await db.ad.upsert({where:{id},update:data,create:{id,...data}});
    }
    const tickets=new TicketsClient(),news=new NewsClient();
    try{
      const day=new Date(Date.now()+19800000).toISOString().slice(0,10);
      const future=new Date(new Date(day+"T00:00:00Z").getTime()+86400000);
      for(const [id,title,category,status,venue,price] of [
        ["browser-ticket-event","Browser fixture concert pass","CONCERT","LIVE","Campus Auditorium",100],
        ["browser-ticket-taxi","Browser fixture cab seat","TAXI","LIVE","Test pickup",200],
        ["browser-ticket-hidden","Browser fixture pending ticket","MOVIE","PENDING","Test venue",1]
      ] as const){
        const data={title,category,status,venue,price,sellerUid:seller.id,campusSlug:"lpu",description:"Synthetic ticket regression fixture",quantity:1,ticketDate:future,origin:category==="TAXI"?"Jalandhar":null,destination:category==="TAXI"?"Ludhiana":null,proofImageUrl:"https://example.test/private-proof.png",isTestRecord:false};
        await tickets.ticketListing.upsert({where:{id},update:data,create:{id,...data}});
      }
      for(const [id,title,category,isPublished] of [
        ["browser-news-campus","Browser fixture campus notice","CAMPUS",true],
        ["browser-news-event","Browser fixture campus event","EVENTS",true],
        ["browser-news-hidden","Browser fixture unpublished news","NOTICES",false],
        ["browser-news-cu","Browser fixture CU notice","NOTICES",true]
      ] as const){
        const data={title,slug:id,category,isPublished,campusSlug:id==="browser-news-cu"?"cu":"lpu",excerpt:"Synthetic editorial fixture",content:"Synthetic content for isolated browser tests.",sourceName:"Fixture source",publishedAt:now,imageUrl:"/exown-icon.png"};
        await news.lpuNewsArticle.upsert({where:{id},update:data,create:{id,...data}});
      }
    }finally{await tickets.$disconnect();await news.$disconnect();}
  } finally { await db.$disconnect(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
