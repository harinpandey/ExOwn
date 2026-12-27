import {redirect} from "next/navigation";
import {safeInternalRedirect} from "@/lib/safe-redirect";
export default async function Signup({searchParams}:{searchParams:Promise<{redirect?:string}>}){
 const p=await searchParams;
 redirect("/login?"+new URLSearchParams({mode:"signup",redirect:safeInternalRedirect(p.redirect||"/",["/login","/signup"])}).toString());
}
