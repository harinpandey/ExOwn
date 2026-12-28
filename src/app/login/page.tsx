"use client";
import {Suspense,useEffect,useRef,useState,type FormEvent} from "react";
import {useSearchParams} from "next/navigation";
import Link from "next/link";
import {ArrowLeft,ArrowRight,Eye,EyeOff,Mail,ShieldCheck} from "lucide-react";
import {createUserWithEmailAndPassword,signInWithEmailAndPassword,sendPasswordResetEmail,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,sendSignInLinkToEmail,isSignInWithEmailLink,signInWithEmailLink,type User} from "firebase/auth";
import {auth} from "@/lib/firebase";
import {ensureServerSession} from "@/lib/auth-session-client";
import {safeInternalRedirect} from "@/lib/safe-redirect";
import {useAuth} from "@/context/AuthContext";
import {recordPolicyAcceptance} from "@/actions/legal";
import {LEGAL_VERSION} from "@/lib/legal-version";
import BrandLogo from "@/components/ui/BrandLogo";
import styles from "./Auth.module.css";

function authMessage(error:unknown){
 const code=(error as {code?:string})?.code;
 switch(code){
 case "auth/invalid-email":return "Enter a valid email address.";
 case "auth/invalid-credential":case "auth/wrong-password":case "auth/user-not-found":return "We couldn't sign you in with those details. Try again or reset your password.";
 case "auth/email-already-in-use":case "auth/account-exists-with-different-credential":return "Try signing in with your existing method or reset your password.";
 case "auth/weak-password":return "Choose a stronger password.";
 case "auth/invalid-action-code":case "auth/expired-action-code":return "This link has expired or has already been used. Request another.";
 case "auth/too-many-requests":return "Too many attempts. Please try again later.";
 case "auth/popup-closed-by-user":case "auth/cancelled-popup-request":return "Google sign-in was cancelled. You can try again.";
 case "auth/network-request-failed":return "Check your internet connection and try again.";
 case "auth/operation-not-allowed":return "This sign-in method is currently unavailable. Try another method.";
 default:return "We couldn't complete that request. Please try again.";
 }
}
function GoogleMark(){return <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.9 6-15Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.2c-1.8 1.2-4.1 1.9-6.8 1.9-5.2 0-9.6-3.5-11.2-8.2H5.9v5.2A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.8 27.8a12 12 0 0 1 0-7.6V15H5.9a20 20 0 0 0 0 18l6.9-5.2Z"/><path fill="#EA4335" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.9-5.9A20 20 0 0 0 5.9 15l6.9 5.2c1.6-4.7 6-8.1 11.2-8.1Z"/></svg>;}
function LoginContent(){
 const params=useSearchParams(),redirect=safeInternalRedirect(params.get("redirect")||"/",["/login","/signup"]);
 const signup=params.get("mode")==="signup";
 const {user,loading,logout}=useAuth();
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[showPassword,setShowPassword]=useState(false);
 const [terms,setTerms]=useState(false),[adult,setAdult]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[status,setStatus]=useState("");
 const [linkMode,setLinkMode]=useState(false),[incomingLink,setIncomingLink]=useState(false),[redirectUser,setRedirectUser]=useState<User|null>(null);
 const lock=useRef(false),started=useRef(false);
 const agreed=terms&&adult;
 const modeHref=(next:boolean)=>"/login?"+new URLSearchParams({...(next?{mode:"signup"}:{}),redirect}).toString();
 useEffect(()=>{
  if(!auth||started.current)return;
  started.current=true;
  if(isSignInWithEmailLink(auth,window.location.href)){
    setIncomingLink(true);setLinkMode(true);
    try{setEmail(localStorage.getItem("exown_email_for_signin")||"");}catch{}
    return;
  }
  getRedirectResult(auth).then(result=>{if(result?.user)setRedirectUser(result.user);}).catch(e=>setError(authMessage(e)));
 },[]);
 useEffect(()=>{setPassword("");setError("");setStatus("");setShowPassword(false);},[signup]);
 async function finish(account:User,target=redirect){
  await ensureServerSession(account);
  try{await recordPolicyAcceptance({version:LEGAL_VERSION,termsAccepted:true,privacyAcknowledged:true,adultConfirmed:true});}
  catch{setRedirectUser(account);throw Error("agreement-not-saved");}
  window.location.assign(safeInternalRedirect(target,["/login","/signup"]));
 }
 async function run(task:()=>Promise<void>,requiresConsent=true){
  if(lock.current)return;
  if(requiresConsent&&!agreed){setError("Confirm your age and review the terms and privacy policy to continue.");return;}
  if(!auth){setError("Sign-in is temporarily unavailable.");return;}
  lock.current=true;setBusy(true);setError("");setStatus("");
  try{await task();}catch(e){setError((e as Error)?.message==="agreement-not-saved"?"You are signed in, but we couldn't save your agreement. Select Continue to retry.":authMessage(e));}
  finally{lock.current=false;setBusy(false);}
 }
 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  void run(async()=>{
   if(!auth)return;
   const address=email.trim();
   if(incomingLink){
    const result=await signInWithEmailLink(auth,address,window.location.href);
    let target=redirect;try{target=localStorage.getItem("exown_email_link_redirect")||redirect;localStorage.removeItem("exown_email_for_signin");localStorage.removeItem("exown_email_link_redirect");}catch{}
    setIncomingLink(false);window.history.replaceState({},document.title,modeHref(signup));
    await finish(result.user,target);return;
   }
   if(linkMode){await sendSignInLinkToEmail(auth,address,{url:window.location.origin+modeHref(signup),handleCodeInApp:true});try{localStorage.setItem("exown_email_for_signin",address);localStorage.setItem("exown_email_link_redirect",redirect);}catch{}setStatus("Check your email for a sign-in link. Open it to continue.");return;}
   const result=signup?await createUserWithEmailAndPassword(auth,address,password):await signInWithEmailAndPassword(auth,address,password);
   await finish(result.user);
  });
 }
 function google(){void run(async()=>{
  if(!auth)return;
  const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:"select_account"});
  let result;
  try{result=await signInWithPopup(auth,provider);}catch(e){if((e as {code?:string})?.code==="auth/popup-blocked"){await signInWithRedirect(auth,provider);return;}throw e;}
  await finish(result.user);
 });}
 function reset(){
  if(!email.trim()){setError("Enter your email address first.");return;}
  void run(async()=>{if(!auth)return;try{await sendPasswordResetEmail(auth,email.trim());}catch(e){if((e as {code?:string})?.code!=="auth/user-not-found")throw e;}setStatus("If an account exists for this address, a password reset link will be sent.");},false);
 }
 const account=redirectUser||user;
 const resume=!!account&&!incomingLink;
 return <div className={styles.page}><div className={styles.shell}>
  <aside className={styles.story} aria-label="Campus life, connected">
   <Link href="/" aria-label="ExOwn home" className={styles.storyBrand}><BrandLogo/></Link>
   <div className={styles.storyCopy}><p className={styles.eyebrow}>Exchange. Own. Repeat.</p><h2>Campus life, connected.</h2><p>Buy, sell, rent and exchange. Discover housing, roommates, tickets and news from your campus.</p><p className={styles.small}>Made for students, by students</p></div>
   <img src="/cinematic/student-exchange-login-premium.webp" width={1434} height={1097} alt="Two students exchanging a box of books and campus essentials." className={styles.art} decoding="async" fetchPriority="high"/>
  </aside>
  <section className={styles.panel} aria-labelledby="auth-title">
   <Link href="/" className={styles.back}><ArrowLeft size={16}/> Back to ExOwn</Link>
   <h1 id="auth-title">{resume?"Continue to ExOwn":incomingLink?"Confirm your email":signup?"Create your ExOwn account":"Sign in to ExOwn"}</h1>
   <p className={styles.subtitle}>{resume?"Review the agreement to continue with your account.":incomingLink?"Enter the email address that received this link.":signup?"Start with your email. Complete your student profile when you're ready to post.":"Access your listings, messages and saved items."}</p>
   {error&&<p role="alert" className={styles.error}>{error}</p>}
   {status&&<p role="status" className={styles.status}>{status}</p>}
   {!auth&&<p role="status" className={styles.status}>Sign-in is temporarily unavailable.</p>}
   <form onSubmit={resume?event=>{event.preventDefault();void run(()=>finish(account!));}:submit} className={styles.form}>
    {resume?<div className={styles.account}>{account?.email||"Your signed-in account"}</div>:<>
     <label htmlFor="email-sign-in">Email address</label><input id="email-sign-in" type="email" autoComplete="email" required value={email} maxLength={254} placeholder="you@example.com" disabled={busy} onChange={e=>setEmail(e.target.value)}/>
     {!linkMode&&<><div className={styles.labelRow}><label htmlFor="password-sign-in">Password</label>{!signup&&<button type="button" onClick={reset} disabled={busy||!auth} className={styles.textButton}>Forgot password?</button>}</div><div className={styles.password}><input id="password-sign-in" type={showPassword?"text":"password"} autoComplete={signup?"new-password":"current-password"} required minLength={signup?12:6} value={password} placeholder={signup?"At least 12 characters":"Enter password"} disabled={busy} onChange={e=>setPassword(e.target.value)}/><button type="button" aria-label={showPassword?"Hide password":"Show password"} onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>{signup&&<p className={styles.hint}>Use a unique password of at least 12 characters.</p>}</>}
    </>}
    <div className={styles.consent}><label><input type="checkbox" checked={adult} onChange={e=>setAdult(e.target.checked)} disabled={busy}/><span>I confirm that I am 18 years or older.</span></label><label><input id="terms-consent-checkbox" type="checkbox" checked={terms} onChange={e=>setTerms(e.target.checked)} disabled={busy}/><span>I accept the <Link href="/terms" target="_blank" rel="noopener noreferrer">Terms &amp; Conditions</Link> and acknowledge the <Link href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</Link>.</span></label><p className={styles.hint}>No marketing subscription is required.</p></div>
    <button className={styles.primary} type="submit" disabled={busy||loading||!auth||!agreed}>{busy?"Please wait…":resume?"Continue":incomingLink?"Confirm sign-in":linkMode?"Send email link":signup?"Create account":"Sign in with email"}<ArrowRight size={17}/></button>
   </form>
   {!resume&&!incomingLink&&<><div className={styles.separator}><span/>or<span/></div><button type="button" className={styles.secondary} disabled={busy||loading||!auth||!agreed} onClick={google}><GoogleMark/> Continue with Google</button><button type="button" className={styles.textButton+" "+styles.other} disabled={busy} onClick={()=>{setLinkMode(v=>!v);setStatus("");setError("");}}><Mail size={15}/>{linkMode?"Use a password instead":"Sign in with an email link"}</button><p className={styles.switch}>{signup?"Already have an account?":"New to ExOwn?"} <Link href={modeHref(!signup)}>{signup?"Sign in":"Create account"}</Link></p></>}
   {resume&&<button type="button" className={styles.textButton+" "+styles.other} disabled={busy} onClick={async()=>{await logout();setRedirectUser(null);setTerms(false);setAdult(false);}}>Use another account</button>}
   <p className={styles.security}><ShieldCheck size={15}/> Authentication handled by Firebase. <Link href="/support">Need help?</Link></p>
  </section>
 </div></div>;
}
export default function LoginPage(){return <Suspense fallback={<div className="p-8">Loading sign-in…</div>}><LoginContent/></Suspense>;}
