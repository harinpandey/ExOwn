import Link from "next/link";
import {ChevronDown} from "lucide-react";
export const metadata={title:"Frequently asked questions | ExOwn"};
const faqs=[
["How do I create an account?","Choose Create account and use email/password, Google or an email link. Review the terms and privacy notice, confirm eligibility and complete your profile when needed."],
["How do I post a listing?","Choose Post listing, enter the details, add photos and publish. Some listings require review. Use the dedicated posting form for housing, roommates or eligible tickets."],
["Are listings free?","Basic listing fees are currently conditional on feature activation. When charges are enabled, the applicable allowance and price are shown before payment. Paid boosts, plans and sponsored campaigns may have separate charges."],
["How do I contact someone?","Open a listing and use its contact or chat action. Sign in when prompted. Share phone or location details only when comfortable with the relevant workflow."],
["How do payments and refunds work?","Some transactions occur directly between students. Where ExOwn checkout is available, payment is processed through Razorpay. See the Payments & refunds policy for failed payments and refund requests."],
["Can I remove a listing or close my account?","Manage listings in your account. For account closure or privacy requests, open Support. Account removal is not the same as signing out."],
["How do I find news for my college?","Choose your college in the campus selector, then open News. Check the original notice for official dates and instructions."],
["How do I advertise?","Use Advertise on ExOwn to review campaign options. Campaign submissions and payment depend on feature activation, and approved offers are labelled Sponsored."],
["What should I do if a listing seems suspicious?","Use Report on the listing. Avoid unexpected advance payments, check the item and meet in a public place. Never share OTPs or payment PINs."]
];
export default function Faq(){return <section className="mx-auto max-w-3xl px-4 py-10"><h1 className="font-serif text-4xl font-bold">Frequently asked questions</h1><p className="mt-3 mb-7 text-sm text-muted-foreground">Account, listings, campus services and payments.</p><div className="space-y-3">{faqs.map(([q,a])=><details key={q} className="group rounded-xl border border-border-subtle bg-surface"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold">{q}<ChevronDown size={19} className="shrink-0 group-open:rotate-180"/></summary><p className="border-t border-border-subtle p-4 text-sm leading-7 text-muted-foreground">{a}</p></details>)}</div><Link href="/support" className="mt-6 inline-block text-sm font-semibold text-primary underline">Contact support</Link></section>;}
