import BrandLogo from "@/components/ui/BrandLogo";
import Link from "next/link";
const links=[
 {label:"About ExOwn",href:"/about"},
 {label:"Install ExOwn",href:"/install"},
 {label:"Student requests",href:"/requests"},
 {label:"Advertise on ExOwn",href:"/advertise"},
 {label:"Safety Center",href:"/safety"},
 {label:"FAQ",href:"/faq"},
 {label:"Support & grievances",href:"/support"},
 {label:"Terms & Conditions",href:"/terms"},
 {label:"Privacy Policy",href:"/privacy"},
 {label:"Payments & refunds",href:"/refunds"},
 {label:"Cookies & browser storage",href:"/cookies"},
];
export default function Footer(){
 return <footer className="exown-footer pb-20 pt-7 md:pb-8"><div className="container mx-auto px-4"><div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-start"><div className="space-y-2"><Link href="/" aria-label="ExOwn home"><BrandLogo/></Link><p className="text-xs leading-5 text-[#F3EEE8]/75">Exchange. Own. Repeat. A campus marketplace for students.</p></div><nav aria-label="Support and company" className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">{links.map(link=><Link key={link.href} href={link.href} className="text-xs font-medium leading-5 text-[#F3EEE8]/75 transition hover:text-[#FFB19D]">{link.label}</Link>)}</nav></div><div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4 text-xs text-[#F3EEE8]/75"><p>&copy; {new Date().getFullYear()} ExOwn. All rights reserved.</p><span>Made for students, by students</span></div></div></footer>;
}
