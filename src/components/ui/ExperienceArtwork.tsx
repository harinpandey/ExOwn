import { Building2, UsersRound, Laptop, Ticket, Newspaper } from "lucide-react";
import styles from "./ExperienceArtwork.module.css";

type ExperienceKind="housing"|"roommates"|"rentals"|"tickets"|"news";
const icons={housing:Building2,roommates:UsersRound,rentals:Laptop,tickets:Ticket,news:Newspaper};
/** Quiet, decorative service identity. Interaction stays in the actual search and listing controls. */
export default function ExperienceArtwork({kind}:{kind:ExperienceKind}){
 const Icon=icons[kind];
 return <div className={styles.art} data-service-artwork={kind} aria-hidden="true"><div className={styles.mark}><Icon size={56} strokeWidth={1.25}/></div></div>;
}
