import { GET as getProducts } from "../../products/route";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

// Native and web clients share the same scoped public listing query.
export async function GET(req: NextRequest) {
  return getProducts(req);
}
