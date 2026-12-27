import TicketDirectory,{type TicketFilters} from "@/components/travel/TicketDirectory";
export const dynamic="force-dynamic";
export default async function TicketSearchPage({searchParams}:{searchParams:Promise<TicketFilters>}){return <TicketDirectory filters={await searchParams}/>;}
