import Link from "next/link";
import { ArrowRight, Building2, UsersRound, Wrench } from "lucide-react";
import styles from "./CampusQuickLinks.module.css";

const links=[
 {href:"/housing",title:"Housing & PGs",description:"Find rooms and accommodation.",icon:Building2},
 {href:"/roommates",title:"Roommates",description:"Find students to share a home with.",icon:UsersRound},
 {href:"/search?listingType=SERVICE",title:"Campus services",description:"Discover student-run services.",icon:Wrench},
];
export default function CampusQuickLinks(){
 return <section className={styles.section} aria-label="Campus discovery">
  <div className={styles.links}>{links.map(({href,title,description,icon:Icon})=><Link key={href} href={href} className={styles.tile}><Icon size={24} aria-hidden="true"/><div><h3>{title}</h3><p>{description}</p></div><ArrowRight size={16} aria-hidden="true" className={styles.arrow}/></Link>)}</div>
 </section>;
}
