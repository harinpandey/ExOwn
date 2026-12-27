"use client";
import {useRef,useState} from "react";
import {createPostingOrder,verifyPostingOrder} from "@/actions/posting";
import type {PostingKind} from "@/lib/posting-prices";
import toast from "react-hot-toast";
export default function PostingCheckout({kind,requestId,label,onPaid,disabled=false}:{kind:PostingKind|"SPONSOR";requestId?:string;label:string;onPaid:()=>void;disabled?:boolean}){
 const lock=useRef(false),[busy,setBusy]=useState(false);
 const finish=()=>{lock.current=false;setBusy(false);};
 async function checkout(){
  if(lock.current||disabled)return;
  const Razorpay=(window as any).Razorpay;if(!Razorpay){toast.error("Payment checkout unavailable. Please try again.");return;}
  lock.current=true;setBusy(true);
  try{
   const order=await createPostingOrder(kind,requestId);
   const rzp=new Razorpay({key:order.key,amount:order.amount,currency:"INR",name:"ExOwn",description:kind==="SPONSOR"?"Campus sponsorship":"One listing credit",order_id:order.id,theme:{color:"#783243"},modal:{ondismiss:finish},handler:async(response:any)=>{try{await verifyPostingOrder(response);toast.success("Payment verified");onPaid();}catch{toast.error("Payment not confirmed yet. Refresh your allowance before paying again.");}finally{finish();}}});
   rzp.on("payment.failed",()=>{toast.error("Payment failed. Retry the same order.");finish();});rzp.open();
  }catch(error){toast.error(error instanceof Error?error.message:"Checkout unavailable");finish();}
 }
 return <button type="button" disabled={busy||disabled} onClick={checkout} className="marketplace-button rounded-xl px-4 py-3 font-semibold">{busy?"Opening checkout…":label}</button>;
}
