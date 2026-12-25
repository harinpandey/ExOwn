import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { isAuthorizedCron } from "@/lib/cron-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAuthorizedCron(req.headers, process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await prisma.subscription.updateMany({
      where: { status: "ACTIVE", expiryDate: { lte: new Date() } },
      data: { status: "EXPIRED" },
    });
    return NextResponse.json({ expiredCount: result.count });
  } catch (error) {
    console.error("[CRON-EXPIRE-SUBSCRIPTIONS]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
