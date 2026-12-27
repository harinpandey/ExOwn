import "server-only";
import type { Prisma } from "@prisma/client";
import prisma, { withRetry } from "@/lib/prisma";
import { canRecordCapture, matchesCapturedPayment, type CapturedPayment } from "@/lib/payment-verification";

type Flow = "subscription" | "boost" | "posting";

/** Shared callback/webhook transaction. Terminal payments are never reset by a replay. */
export async function recordCapturedPayment(
  orderId: string,
  paymentId: string,
  gateway: CapturedPayment,
  owner?: { userId: string; flow: Flow },
  payload?: Prisma.InputJsonValue,
) {
  return withRetry(() => prisma.$transaction(async tx => {
    const payment = await tx.payment.findUnique({ where: { razorpayOrderId: orderId }, include: { order: { select: { id: true } } } });
    if (!payment || !matchesCapturedPayment(gateway, { orderId, paymentId, amount: payment.amount, currency: payment.currency })) {
      throw new Error("Captured payment does not match its recorded order");
    }
    if (owner && (payment.userId !== owner.userId || payment.order)) throw new Error("Payment ownership mismatch");

    const subscription = await tx.subscription.findFirst({ where: { razorpayOrderId: orderId, userId: payment.userId } });
    const boost = await tx.listingBoost.findFirst({ where: { paymentId: orderId, sellerId: payment.userId } });
    const posting = owner?.flow === "posting" ? await tx.postingPurchase.findUnique({where:{orderId}}) : null;
    if ((owner?.flow === "subscription" && !subscription) || (owner?.flow === "boost" && !boost) || (owner?.flow==="posting" && posting?.userId!==payment.userId)) {
      throw new Error("Payment does not belong to this purchase");
    }
    if (payment.paymentStatus === "REFUNDED") {
      if (owner) throw new Error("Payment was refunded");
      return false;
    }

    const changed = canRecordCapture(payment.paymentStatus, payment.transactionId, paymentId)
      ? await tx.payment.updateMany({
          where: { id: payment.id, paymentStatus: { in: ["PENDING", "FAILED"] },
            OR: [{ transactionId: null }, { transactionId: paymentId }] },
          data: { paymentStatus: "SUCCESS", transactionId: paymentId, ...(payload !== undefined ? { webhookPayload: payload } : {}) },
        })
      : { count: 0 };
    if (changed.count === 0) {
      const current = await tx.payment.findUniqueOrThrow({ where: { id: payment.id } });
      if (current.paymentStatus === "REFUNDED" && !owner) return false;
      if (current.paymentStatus !== "SUCCESS" || current.transactionId !== paymentId) {
        throw new Error("Payment is already associated with a different transaction");
      }
    }

    // A matching PENDING purchase can be activated exactly once. An expired or
    // cancelled purchase must never be reactivated by a repeated callback.
    const now = new Date();
    if (subscription) {
      await tx.subscription.updateMany({
        where: { id: subscription.id, razorpayOrderId: orderId, userId: payment.userId, status: "PENDING" },
        data: { status: "ACTIVE", paymentId, startDate: now, expiryDate: new Date(now.getTime() + 30 * 86400000) },
      });
    }
    if (boost) {
      await tx.listingBoost.updateMany({
        where: { id: boost.id, paymentId: orderId, sellerId: payment.userId, status: "PENDING" },
        data: { status: "ACTIVE" },
      });
    }
    await tx.order.updateMany({ where: { paymentId: payment.id, status: "PENDING" }, data: { status: "PAID" } });
    return changed.count === 1;
  }));
}

export async function recordFailedPayment(orderId: string, payload?: Prisma.InputJsonValue) {
  return withRetry(() => prisma.$transaction(async tx => {
    const payment = await tx.payment.findUnique({ where: { razorpayOrderId: orderId } });
    if (!payment) throw new Error("Payment order not found");
    const result = await tx.payment.updateMany({
      where: { id: payment.id, paymentStatus: { in: ["PENDING", "FAILED"] }, transactionId: null },
      data: { paymentStatus: "FAILED", ...(payload !== undefined ? { webhookPayload: payload } : {}) },
    });
    if (result.count) await tx.order.updateMany({ where: { paymentId: payment.id, status: "PENDING" }, data: { status: "FAILED" } });
  }));
}
