"use client";
import {Suspense,useEffect,useRef,useState} from "react";
import {useRouter,useSearchParams} from "next/navigation";
import Link from "next/link";
import {ArrowLeft,ArrowRight,ImagePlus,X} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import {useLocation} from "@/context/LocationContext";
import {resolveCampus} from "@/actions/location";
import {createProduct,getCategories,getSubcategories} from "@/actions/product";
import {getPostingAllowance} from "@/actions/posting";
import {FREE_POSTS,POSTING_PRICES,type PostingKind} from "@/lib/posting-prices";
import PostingCheckout from "@/components/payments/PostingCheckout";
import {CATEGORIES} from "@/config/categories";
import {CAMPUS_LOCALITIES} from "@/config/localities";
import CampusSelector from "@/components/ui/CampusSelector";
import {useImageUploads} from "@/hooks/useImageUploads";
import {useImagePreviews} from "@/hooks/useImagePreviews";
import {isValidImageFile,MAX_LISTING_IMAGES} from "@/lib/image-upload-policy";
import {isPublicPickupLocation} from "@/lib/locationValidation";
import toast from "react-hot-toast";
import styles from "./Sell.module.css";
const modes=[["SELL","Sell"],["RENT","Rent"],["EXCHANGE","Exchange"],["SERVICE","Service"]] as const;
type Allowance=Awaited<ReturnType<typeof getPostingAllowance>>;
export default function SellPage(){return <Suspense fallback={<div className="p-8">Loading listing form…</div>}><ListingForm/></Suspense>;}
function ListingForm(){
 const router=useRouter(),params=useSearchParams(),{user,loading,isProfileComplete}=useAuth(),{selectedCampus}=useLocation();
 const initial=params.get("type")||params.get("listingType")||"SELL";
 const [mode,setMode]=useState<PostingKind>(Object.hasOwn(POSTING_PRICES,initial)?initial as PostingKind:"SELL");
 const [step,setStep]=useState(1),[category,setCategory]=useState(""),[subcategory,setSubcategory]=useState("");
 const [title,setTitle]=useState(""),[description,setDescription]=useState(""),[price,setPrice]=useState(""),[condition,setCondition]=useState("GOOD");
 const [campus,setCampus]=useState<{id:string;slug:string;name:string}|null>(null),[changeCampus,setChangeCampus]=useState(false),[pickup,setPickup]=useState("");
 const [details,setDetails]=useState<Record<string,string>>({}),[negotiable,setNegotiable]=useState(false),[urgent,setUrgent]=useState(false),[cash,setCash]=useState(false),[exchange,setExchange]=useState<string[]>([]);
 const [photos,setPhotos]=useState<{file:File;url:string}[]>([]),[busy,setBusy]=useState(false),[allowance,setAllowance]=useState<Allowance|null>(null),[allowanceError,setAllowanceError]=useState(false);
 const lock=useRef(false),upload=useImageUploads("ExOwn_products",user?.uid),{createPreview,releasePreview}=useImagePreviews();
 const cat=CATEGORIES.find(c=>c.slug===category),sub=cat?.subcategories.find(c=>c.id===subcategory);
 const attributes=[...(cat?.commonAttributes||[]),...(sub?.attributes||[])].filter((a,i,all)=>all.findIndex(x=>x.id===a.id)===i).slice(0,6);
 const available=CATEGORIES.filter(c=>!["tickets-events","properties"].includes(c.slug)&&(mode==="SERVICE"?c.slug==="services":c.slug!=="services"));
 useEffect(()=>{if(params.get("category")==="tickets-events")router.replace("/travel/list");else if(initial==="WANT")router.replace("/requests");},[params,initial,router]);
 useEffect(()=>{if(!loading&&!user)router.replace("/login?redirect="+encodeURIComponent("/sell"+(params.size?"?"+params.toString():"")));},[loading,user,params,router]);
 useEffect(()=>{if(!loading&&user&&!isProfileComplete)router.replace("/complete-profile?redirect="+encodeURIComponent("/sell"+(params.size?"?"+params.toString():"")));},[loading,user,isProfileComplete,params,router]);
 useEffect(()=>{let active=true;resolveCampus(selectedCampus).then(c=>{if(active&&c)setCampus(c);});return()=>{active=false;};},[selectedCampus]);
 function refreshAllowance(){setAllowanceError(false);return getPostingAllowance().then(setAllowance).catch(()=>setAllowanceError(true));}
 useEffect(()=>{if(user)void refreshAllowance();},[user?.uid]);
 function selectMode(next:PostingKind){setMode(next);setCategory("");setSubcategory("");setDetails({});setExchange([]);}
 function addPhotos(files:FileList|null){if(!files||lock.current)return;const input=Array.from(files);const valid=input.filter(x=>isValidImageFile(x));if(valid.length!==input.length)toast.error("Use JPG, PNG or WEBP files up to 5 MB.");const room=MAX_LISTING_IMAGES-photos.length;if(valid.length>room)toast.error("Maximum 10 photos.");setPhotos(p=>[...p,...valid.slice(0,room).map(file=>({file,url:createPreview(file)}))]);}
 const fee=allowance?.enabled&&allowance.remaining===0&&!allowance.credits.includes(mode)?POSTING_PRICES[mode]:0;
 const formValid=!!campus&&!!cat&&!!sub&&title.trim().length>=3&&description.trim().length>=10&&Number(price)>=1&&Number(price)<=1000000&&isPublicPickupLocation(pickup)&&pickup.trim().length>=2;
 async function publish(){
  if(lock.current||!user||!formValid||!photos.length||!campus||!cat||!sub||!allowance||allowanceError||fee)return;
  lock.current=true;setBusy(true);
  try{
   const dbCat=(await getCategories()).find(c=>c.slug===cat.slug);if(!dbCat)throw Error("This category is not available on the campus database.");
   const dbSub=(await getSubcategories(dbCat.id)).find(s=>s.slug===sub.id);
   const images=await upload(photos.map(p=>p.file));if(images.length!==photos.length)throw Error("Upload all photos before posting.");
   const res=await createProduct({title:title.trim(),description:description.trim(),price:Number(price),condition:mode==="SERVICE"?"GOOD":condition,conditionDetails:details,listingType:mode==="RENT"?"RENT":mode==="SERVICE"?"SERVICE":"SELL",categoryId:dbCat.id,subcategoryId:dbSub?.id||null,customSubcategory:sub.id==="other"?title.trim():sub.name,campusId:campus.id,images,location:pickup.trim(),isNegotiable:negotiable,isUrgent:urgent,isExchangeAllowed:mode==="EXCHANGE",exchangeCategories:mode==="EXCHANGE"?exchange:[],exchangeCashAllowed:mode==="EXCHANGE"&&cash});
   if(!res.success){if(res.error?.toLowerCase().includes("complete your profile")){router.push("/complete-profile?redirect=%2Fsell");return;}throw Error(res.error||"Could not post listing.");}
   toast.success(res.status==="LIVE"?"Listing published":"Listing submitted for review");router.push("/profile?tab=listings");
  }catch(error){toast.error(error instanceof Error?error.message:"Could not post listing");await refreshAllowance();}finally{lock.current=false;setBusy(false);}
 }
 if(loading||!user||!isProfileComplete)return null;
 return <div className={styles.page}>
  <header className={styles.header}><div><p className={styles.kicker}>ExOwn marketplace</p><h1>Post a listing</h1><p>Step {step} of 2 · {step===1?"Listing details":"Photos & publish"}</p></div><Link href="/search" className={styles.cancel}>Cancel</Link></header>
  <div className={styles.progress} role="progressbar" aria-label="Listing progress" aria-valuemin={1} aria-valuemax={2} aria-valuenow={step}><i/><i className={step===2?styles.done:""}/></div>
  {allowance?.enabled?<p className={styles.allowance}>{"subscription" in allowance&&allowance.subscription?"Active seller plan · listing included":allowance.remaining>0?allowance.remaining+" of "+FREE_POSTS+" free listings remaining":allowance.credits.includes(mode)?"Paid listing credit available":"Free listings used · ₹"+POSTING_PRICES[mode]+" for this listing"}</p>:allowanceError?<p role="alert">Could not check allowance. <button type="button" onClick={refreshAllowance}>Retry</button></p>:allowance&&!allowance.enabled?<p className={styles.allowance}>Preview: listing fees are not active. Planned launch allowance: first four posts free.</p>:null}
  {step===1?<form className={styles.form} onSubmit={e=>{e.preventDefault();if(formValid){setStep(2);window.scrollTo({top:0,behavior:"instant"});}else toast.error("Complete the required fields and choose a public pickup landmark.");}}>
   <fieldset><legend>Listing type</legend><div className={styles.modes}>{modes.map(([id,label])=><button key={id} type="button" aria-pressed={mode===id} onClick={()=>selectMode(id)}>{label}</button>)}</div></fieldset>
   <div className={styles.grid}><label>Category<select required value={category} onChange={e=>{setCategory(e.target.value);setSubcategory("");setDetails({});}}><option value="">Choose category</option>{available.map(c=><option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label><label>Subcategory<select required disabled={!cat} value={subcategory} onChange={e=>{setSubcategory(e.target.value);setDetails({});}}><option value="">Choose subcategory</option>{cat?.subcategories.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label></div>
   <label>Title<input required minLength={3} maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Study table in good condition"/></label>
   <label>Description<textarea required rows={3} minLength={10} maxLength={1500} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Describe the item, included accessories or service."/></label>
   <div className={styles.grid}><label>{mode==="RENT"?"Daily rent (₹)":mode==="EXCHANGE"?"Estimated value (₹)":"Price (₹)"}<input required type="number" min={1} max={1000000} value={price} onChange={e=>setPrice(e.target.value)}/></label>{mode!=="SERVICE"&&<label>Condition<select value={condition} onChange={e=>setCondition(e.target.value)}>{[["LIKE_NEW","Like new"],["GOOD","Good"],["FAIR","Fair"],["POOR","Poor"]].map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>}</div>
   <div className={styles.campus}><div><strong>Campus</strong><p>{campus?.name||"Select your campus"}</p></div><button type="button" onClick={()=>setChangeCampus(v=>!v)}>{changeCampus?"Close":"Change"}</button></div>
   {(changeCampus||!campus)&&<CampusSelector selectedId={campus?.id} onSelect={async(id,slug)=>{const c=await resolveCampus(id);if(c){setCampus(c);setPickup("");setChangeCampus(false);}else toast.error("Campus unavailable.");}}/>}
   <label>Public pickup / service location<input required list="pickup-spots" maxLength={200} value={pickup} onChange={e=>setPickup(e.target.value)} placeholder="e.g. Campus library entrance"/><datalist id="pickup-spots">{(CAMPUS_LOCALITIES[campus?.slug||""]?.localities||[]).map(x=><option key={x.name} value={x.name}/>)}</datalist><small>No private addresses or hostel room numbers.</small></label>
   {mode==="EXCHANGE"&&<fieldset><legend>Interested in exchanging for</legend><div className={styles.checks}>{available.map(c=><label key={c.slug}><input type="checkbox" checked={exchange.includes(c.slug)} onChange={e=>setExchange(old=>e.target.checked?[...old,c.slug]:old.filter(x=>x!==c.slug))}/>{c.name}</label>)}</div><label className={styles.check}><input type="checkbox" checked={cash} onChange={e=>setCash(e.target.checked)}/>Allow a cash difference</label></fieldset>}
   <details className={styles.optional}><summary>Optional details</summary><div className={styles.grid}>{attributes.map(a=><label key={a.id}>{a.label}<select value={details[a.id]||""} onChange={e=>setDetails(d=>({...d,[a.id]:e.target.value}))}><option value="">Not specified</option>{(a.options||["Yes","No"]).map(v=><option key={v}>{v}</option>)}</select></label>)}</div><div className={styles.checks}><label><input type="checkbox" checked={negotiable} onChange={e=>setNegotiable(e.target.checked)}/>Negotiable</label><label><input type="checkbox" checked={urgent} onChange={e=>setUrgent(e.target.checked)}/>Moving out / urgent</label></div></details>
   <button type="submit" className="marketplace-button rounded-xl px-5 py-3">Continue to photos <ArrowRight size={17}/></button>
  </form>:<section className={styles.form}><div><h2>Photos & publish</h2><p>Use clear photos of the actual item or service. First photo is the cover.</p></div><div className={styles.photos}>{photos.map((p,i)=><div key={p.url}><img src={p.url} alt={"Listing photo "+(i+1)}/><button type="button" aria-label={"Remove photo "+(i+1)} disabled={busy} onClick={()=>{releasePreview(p.url);setPhotos(old=>old.filter(x=>x.url!==p.url));}}><X size={18}/></button>{i===0?<span>Cover</span>:<button type="button" className={styles.cover} disabled={busy} onClick={()=>setPhotos(old=>[old[i],...old.filter((_,j)=>j!==i)])}>Make cover</button>}</div>)}{photos.length<MAX_LISTING_IMAGES&&<label className={styles.upload}><ImagePlus size={26}/> Add photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={e=>{addPhotos(e.target.files);e.target.value="";}}/></label>}</div><div className={styles.review}><h3>{title}</h3><p>{mode} · ₹{price} · {campus?.name}</p><p>Listing fee: {allowance?.enabled?(fee?"₹"+fee:"₹0 (free or prepaid credit)"):"₹0 — fees not enabled"}</p></div><div className={styles.actions}><button type="button" disabled={busy} onClick={()=>setStep(1)} className={styles.cancel}><ArrowLeft size={17}/> Edit details</button>{fee>0?<PostingCheckout kind={mode} disabled={!photos.length||busy||allowanceError} label={"Pay ₹"+fee+" for one listing"} onPaid={()=>{void refreshAllowance();}}/>:<button type="button" disabled={busy||!photos.length||!allowance||allowanceError} onClick={publish} className="marketplace-button rounded-xl px-5 py-3">{busy?"Publishing…":"Publish listing"}</button>}</div></section>}
 </div>;
}
