"use client";
import {useRouter} from "next/navigation";
import PostingCheckout from "@/components/payments/PostingCheckout";
export default function SponsorPay({id,amount}:{id:string;amount:number}){const router=useRouter();return <PostingCheckout kind="SPONSOR" requestId={id} label={"Pay ₹"+amount} onPaid={()=>router.refresh()}/>;}
