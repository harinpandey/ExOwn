"use server";

import prisma, { withRetry } from "@/lib/prisma";
import { getRazorpay } from "@/lib/razorpay";
import { logActivity } from "@/lib/logger";
import { validPaymentSignature } from "@/lib/payment-verification";
import { recordCapturedPayment } from "@/lib/payment-capture";
import { requireSameUser } from "@/lib/auth";

const PLAN_PRICES = {
  FREE: 0,
  PRO_SELLER: 499, // ₹499
  CAMPUS_BUSINESS: 1999, // ₹1999
};

export async function createSubscriptionOrder(userId: string, planType: "PRO_SELLER" | "CAMPUS_BUSINESS") {
  try {
    const actor = await requireSameUser(userId);
    userId = actor.uid;
    if (planType !== "PRO_SELLER" && planType !== "CAMPUS_BUSINESS") throw new Error("Invalid subscription plan");

    const amount = PLAN_PRICES[planType];
    
    // 1. Create Razorpay Order
    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: amount * 100, // Amount in paise
      currency: "INR",
      receipt: `sub_${userId}_${Date.now()}`,
    });

    // 2. Store PENDING subscription and payment record
    await withRetry(() => prisma.$transaction([
      prisma.subscription.upsert({
        where: { userId },
        update: {
          planType,
          status: "PENDING",
          razorpayOrderId: order.id,
        },
        create: {
          userId,
          planType,
          status: "PENDING",
          razorpayOrderId: order.id,
        }
      }),
      prisma.payment.create({
        data: {
          userId,
          amount: amount,
          razorpayOrderId: order.id,
          paymentStatus: "PENDING",
        }
      })
    ]));

    await logActivity({
      userId,
      actionType: "SUBSCRIPTION_STARTED",
      metadata: { planType, orderId: order.id }
    });

    return { success: true, order };
  } catch (err: any) {
    console.error("Error creating subscription order:", err);
    return { success: false, error: err.message };
  }
}

export async function verifySubscriptionPayment(userId: string, data: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) {
  try {
    const actor = await requireSameUser(userId);
    userId = actor.uid;
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = data;
    if (!orderId || !paymentId || !validPaymentSignature(orderId + "|" + paymentId, signature, process.env.RAZORPAY_KEY_SECRET)) {
      throw new Error("Invalid payment signature");
    }
    const subscription = await prisma.subscription.findFirst({ where: { userId, razorpayOrderId: orderId } });
    const payment = await prisma.payment.findFirst({ where: { userId, razorpayOrderId: orderId } });
    if (!subscription || !payment) throw new Error("Payment does not belong to this subscription");
    const gateway = await getRazorpay().payments.fetch(paymentId);
    const changed = await recordCapturedPayment(orderId, paymentId, gateway, { userId, flow: "subscription" });
    if (changed) await logActivity({
      userId, actionType: "PAYMENT_SUCCESS", paymentId,
      metadata: { orderId },
    });

    return { success: true };
  } catch (err: any) {
    console.error("Payment verification failed:", err);
    return { success: false, error: err.message };
  }
}

export async function getSubscription(userId: string) {
  try {
    const actor = await requireSameUser(userId);
    userId = actor.uid;

    return await withRetry(() => prisma.subscription.findUnique({
      where: { userId }
    }));
  } catch (err) {
    console.error("Error fetching subscription:", err);
    return null;
  }
}
