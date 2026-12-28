import { NextRequest, NextResponse } from "next/server";
import { requireNativeUser } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store" };
export async function GET(req: NextRequest) {
  const limited = await enforceRateLimit(req, { namespace: "native:me", limit: 30, windowSeconds: 60 });
  if (limited) {
    limited.headers.set("Cache-Control", headers["Cache-Control"]);
    return limited;
  }
  try {
    const user = await requireNativeUser(req.headers.get("authorization"));
    const account = await prisma.user.findUnique({
      where: { id: user.uid },
      select: { id: true, name: true, image: true, isProfileCompleted: true, verificationLevel: true, isSuspended: true },
    });
    if (!account || account.isSuspended) {
      return NextResponse.json({ success: false, error: "Account unavailable" }, { status: 403, headers });
    }
    const { isSuspended: _isSuspended, ...data } = account;
    return NextResponse.json({ success: true, data, emailVerified: user.emailVerified === true }, { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message === "Unauthorized" ? 401 : message === "Forbidden: Account is suspended" ? 403 : 503;
    if (status === 503) console.error("[api/v1/me] Account lookup failed");
    return NextResponse.json({ success: false, error: status === 401 ? "Unauthorized" : status === 403 ? "Account unavailable" : "Account service unavailable" }, { status, headers });
  }
}
