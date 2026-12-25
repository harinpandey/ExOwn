import { NextRequest, NextResponse } from "next/server";
import { validPaymentSignature } from "@/lib/payment-verification";
import { recordCapturedPayment, recordFailedPayment } from "@/lib/payment-capture";
import prisma from "@/lib/prisma";
import { recordProcessedRefund } from "@/lib/payment-refund";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const limited = await enforceRateLimit(req, {
    namespace: "payments:webhook",
    limit: 20,
    windowSeconds: 60,
  });
  if (limited) return limited;

  try {
    const body = await req.text();
    const signature = req.headers.get("x-razorpay-signature");
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!webhookSecret) {
      console.error("RAZORPAY_WEBHOOK_SECRET is not set");
      return NextResponse.json({ error: "Configuration error" }, { status: 500 });
    }

    if (!signature) {
      return NextResponse.json({ error: "Missing signature" }, { status: 400 });
    }

    if (!validPaymentSignature(body, signature, webhookSecret)) {
      console.warn("Invalid Razorpay webhook signature");
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const event = JSON.parse(body);
    const payload = event.payload;

    console.log(`[RAZORPAY-WEBHOOK] Event received: ${event.event}`, { id: event.account_id });

    switch (event.event) {
      case "payment.captured": {
        const paymentData = payload.payment.entity;
        await recordCapturedPayment(paymentData.order_id, paymentData.id, paymentData, undefined, event);
        break;
      }

      case "payment.failed": {
        await recordFailedPayment(payload.payment.entity.order_id, event);
        break;
      }

      case "refund.processed": {
        await recordProcessedRefund(payload.refund.entity);
        break;
      }

      case "subscription.authenticated":
      case "subscription.activated": {
        const subData = payload.subscription.entity;
        await prisma.subscription.update({
          where: { razorpayOrderId: subData.id },
          data: { 
            status: "ACTIVE",
            updatedAt: new Date(),
          },
        });
        break;
      }

      case "subscription.charged": {
        const subData = payload.subscription.entity;
        const paymentData = payload.payment.entity;
        
        // Record recurring payment
        await prisma.payment.create({
          data: {
            userId: subData.notes.userId, // Assuming userId is passed in notes
            amount: paymentData.amount / 100,
            paymentStatus: "SUCCESS",
            transactionId: paymentData.id,
            razorpayOrderId: subData.id,
            webhookPayload: event,
          }
        });
        break;
      }

      case "subscription.cancelled":
      case "subscription.expired": {
        const subData = payload.subscription.entity;
        await prisma.subscription.update({
          where: { razorpayOrderId: subData.id },
          data: { status: "EXPIRED" },
        });
        break;
      }
    }

    return NextResponse.json({ status: "ok" });
  } catch (error) {
    console.error("[RAZORPAY-WEBHOOK-ERROR]:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
