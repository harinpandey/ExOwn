import { NextResponse } from "next/server";
import { CAMPUS_DIRECTORY } from "@/config/campuses";

// Configured campus directory; listing availability is resolved by the listing endpoint.
export async function GET() {
  return NextResponse.json({ success: true, data: CAMPUS_DIRECTORY.map(({id, name, shortName, city, state, country}) => ({slug:id,name,shortName,city,state,country})) });
}
