import "server-only";
import prisma from "@/lib/prisma";
import { getRazorpay } from "@/lib/razorpay";
import { refundClassification } from "@/lib/payment-verification";
import { retrySerialization } from "@/lib/db-operations";

/** Called only from signature-verified refund.processed webhooks. */
export async function recordProcessedRefund(refund: { payment_id?: unknown }) {
  const paymentId = refund?.payment_id;
  if (typeof paymentId !== "string" || !paymentId) throw new Error("Invalid refund payment identity");
  const gateway = await getRazorpay().payments.fetch(paymentId);
  return retrySerialization(() => prisma.$transaction(async tx => {
    const payment = await tx.payment.findUnique({ where: { transactionId: paymentId } });
    if (!payment) throw new Error("Refund payment record not found");
    const classification = refundClassification(gateway, {
      paymentId, orderId: payment.razorpayOrderId, amount: payment.amount, currency: payment.currency,
    });
    if (classification === "invalid") throw new Error("Refund does not match recorded payment");
    // Partial refunds do not revoke the whole purchase or mark the order fully refunded.
    if (classification === "partial") return "partial" as const;
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, paymentStatus: "SUCCESS", transactionId: paymentId },
      data: { paymentStatus: "REFUNDED" },
    });
    if (!updated.count) {
      const current = await tx.payment.findUniqueOrThrow({ where: { id: payment.id } });
      if (current.paymentStatus !== "REFUNDED") throw new Error("Refund awaits captured payment record");
      return "full" as const;
    }
    await tx.order.updateMany({ where: { paymentId: payment.id }, data: { status: "REFUNDED" } });
    if (payment.razorpayOrderId) {
      await tx.subscription.updateMany({
        where: { userId: payment.userId, razorpayOrderId: payment.razorpayOrderId, paymentId, status: "ACTIVE" },
        data: { status: "EXPIRED", autoRenew: false },
      });
      await tx.listingBoost.updateMany({
        where: { sellerId: payment.userId, paymentId: payment.razorpayOrderId, status: { in: ["ACTIVE", "PENDING"] } },
        data: { status: "EXPIRED" },
      });
    }
    return "full" as const;
  }));
}
