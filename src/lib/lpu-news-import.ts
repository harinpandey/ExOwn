import "server-only";
import {createHash} from "node:crypto";
import news from "@/lib/lpu-news-prisma";
const endpoint="https://happenings.lpu.in/wp-json/wp/v2/posts?per_page=10&_fields=id,title,link,date_gmt";
function decodeTitle(value:string){return value.replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&#8217;|&rsquo;/g,"’").replace(/&#8211;|&ndash;/g,"–").replace(/&quot;|&#8220;|&#8221;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/\s+/g," ").trim().slice(0,180);}
export async function importLpuHeadlines(){
 if(process.env.EXOWN_LPU_PUBLIC_IMPORT_ENABLED!=="1")throw Error("Public source import needs permission and configuration.");
 const response=await fetch(endpoint,{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000),headers:{Accept:"application/json"}});
 if(!response.ok||!response.headers.get("content-type")?.includes("json")||!response.body)throw Error("Official source unavailable.");
 const reader=response.body.getReader();let total=0;const chunks:Uint8Array[]=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>512000)throw Error("Source response too large.");chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
 const data:unknown=JSON.parse(Buffer.concat(chunks).toString("utf8"));
 if(!Array.isArray(data))throw Error("Unexpected source response.");
 let imported=0;
 for(const item of data.slice(0,10)){
  if(!item||typeof item.title?.rendered!=="string"||typeof item.link!=="string"||typeof item.id!=="number")continue;
  let link:URL;try{link=new URL(item.link);}catch{continue;}
  if(link.origin!=="https://happenings.lpu.in"||link.username||link.password)continue;
  link.hash="";link.search="";
  const title=decodeTitle(item.title.rendered);if(title.length<8)continue;
  const slug="lpu-source-"+createHash("sha256").update(link.href).digest("hex").slice(0,24);
  const published=typeof item.date_gmt==="string"?new Date(item.date_gmt.replace(/Z$/,"")+"Z"):null;
  const existing=await news.lpuNewsArticle.findUnique({where:{slug},select:{id:true}});if(existing)continue;
  await news.lpuNewsArticle.upsert({where:{slug},update:{},create:{slug,title,excerpt:"News headline from the official Happenings@LPU blog. Read the original story for details.",content:"This is a link to the original Happenings@LPU article. Read the source for the full report; confirm official notices separately.",category:"CAMPUS",campusSlug:"lpu",sourceName:"Happenings@LPU",sourceUrl:link.href,isPublished:false,publishedAt:published&&!Number.isNaN(published.getTime())&&published<=new Date()?published:null}});
  imported++;
 }
 return imported;
}
