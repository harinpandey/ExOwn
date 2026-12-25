"use server";

import prisma, { withRetry } from "@/lib/prisma";
import { getRazorpay } from "@/lib/razorpay";
import { requireSameUser, requireUser } from "@/lib/auth";
import { validPaymentSignature } from "@/lib/payment-verification";
import { recordCapturedPayment } from "@/lib/payment-capture";

const BOOST_PRICES = {
  THREE_DAY: 99,
  SEVEN_DAY: 199,
  THIRTY_DAY: 499,
};

const BOOST_DURATIONS = {
  THREE_DAY: 3,
  SEVEN_DAY: 7,
  THIRTY_DAY: 30,
};

export async function createBoostOrder(productId: string, sellerId: string, boostType: "THREE_DAY" | "SEVEN_DAY" | "THIRTY_DAY") {
  try {
    const actor = await requireSameUser(sellerId);
    sellerId = actor.uid;
    if (boostType !== "THREE_DAY" && boostType !== "SEVEN_DAY" && boostType !== "THIRTY_DAY") throw new Error("Invalid boost type");

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { sellerId: true },
    });
    if (!product || product.sellerId !== sellerId) {
      throw new Error("Unauthorized");
    }

    const amount = BOOST_PRICES[boostType];
    
    // 1. Create Razorpay Order
    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: amount * 100,
      currency: "INR",
      receipt: `boost_${productId}_${Date.now()}`,
    });

    // 2. Store PENDING boost and payment record
    await withRetry(() => prisma.$transaction([
      prisma.listingBoost.create({
        data: {
          productId,
          sellerId,
          boostType,
          status: "PENDING",
          endDate: new Date(Date.now() + BOOST_DURATIONS[boostType] * 24 * 60 * 60 * 1000),
          paymentId: order.id, // Storing orderId temporarily in paymentId field or separate
        }
      }),
      prisma.payment.create({
        data: {
          userId: sellerId,
          amount: amount,
          razorpayOrderId: order.id,
          paymentStatus: "PENDING",
        }
      })
    ]));

    return { success: true, order };
  } catch (err: any) {
    console.error("Error creating boost order:", err);
    return { success: false, error: err.message };
  }
}

export async function verifyBoostPayment(data: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) {
  try {
    const actor = await requireUser();
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = data;
    if (!orderId || !paymentId || !validPaymentSignature(orderId + "|" + paymentId, signature, process.env.RAZORPAY_KEY_SECRET)) {
      throw new Error("Invalid payment signature");
    }
    const boost = await prisma.listingBoost.findFirst({ where: { sellerId: actor.uid, paymentId: orderId } });
    const payment = await prisma.payment.findFirst({ where: { userId: actor.uid, razorpayOrderId: orderId } });
    if (!boost || !payment) throw new Error("Payment does not belong to this listing boost");
    const gateway = await getRazorpay().payments.fetch(paymentId);
    await recordCapturedPayment(orderId, paymentId, gateway, { userId: actor.uid, flow: "boost" });

    return { success: true };
  } catch (err: any) {
    console.error("Boost verification failed:", err);
    return { success: false, error: err.message };
  }
}
