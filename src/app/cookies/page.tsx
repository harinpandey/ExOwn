import PolicyPage,{type PolicySection} from "@/components/legal/PolicyPage";
export const metadata={title:"Cookies & browser storage | ExOwn"};
const sections:PolicySection[]=[
{id:"session",title:"Session and authentication",paragraphs:["ExOwn uses an HttpOnly server session cookie and Firebase browser persistence to maintain authenticated access. The server cookie is configured for five days and may be refreshed. Clearing cookies or browser storage can require you to sign in again."]},
{id:"preferences",title:"Preferences and local storage",paragraphs:["The selected campus is stored in a browser cookie and local storage. Local storage also supports sign-in link continuation and application preferences. Clearing these values can reset your selection."]},
{id:"external",title:"External services and permissions",paragraphs:["Firebase and payment services may process browser or device information according to their own notices. Sponsored links may take you to external services. Browser settings let you manage cookies, notifications and location permissions."]},
{id:"choices",title:"Your choices",paragraphs:["Use your browser settings to clear or block storage and revoke permissions. Essential authentication and preference features may stop working. Do not use a shared device without signing out. See the Privacy Policy for information about data rights."]}];
export default function Cookies(){return <PolicyPage title="Cookies & browser storage" intro="How browser storage supports your session, campus preferences and optional permissions." sections={sections}/>;}
