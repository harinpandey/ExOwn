import TicketDirectory,{type TicketFilters} from "@/components/travel/TicketDirectory";
export const metadata={title:"Tickets | ExOwn",description:"Browse student-listed event passes and travel tickets. Verify transfer eligibility with the original issuer."};
export const dynamic="force-dynamic";
export default async function TicketExchangePage({searchParams}:{searchParams:Promise<TicketFilters>}){return <TicketDirectory filters={await searchParams} landing/>;}
