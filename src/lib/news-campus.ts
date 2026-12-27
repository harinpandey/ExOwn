import "server-only";
import { cookies } from "next/headers";
import { CAMPUS_DIRECTORY } from "@/config/campuses";

export function findNewsCampus(value: string) {
 const normalized=value.trim().toLowerCase();
 return CAMPUS_DIRECTORY.find(c=>[c.id,c.name,c.shortName].some(v=>v.toLowerCase()===normalized))||null;
}
export async function selectedNewsCampus(){
 const value=(await cookies()).get("exown_selected_campus")?.value;
 let name=value||"lpu";
 try{name=decodeURIComponent(name);}catch{return null;}
 return findNewsCampus(name);
}
