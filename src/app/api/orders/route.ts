import { validPaymentSignature } from "@/lib/payment-verification";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentDbUser, requireUser } from "@/lib/auth";
import { cartInclude } from "@/lib/commerce";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getRazorpay } from "@/lib/razorpay";
import { invalidateCachePrefix } from "@/lib/cache";

export const dynamic = "force-dynamic";

const ORDER_INCLUDE = {
  payment: {
    select: {
      id: true,
      amount: true,
      currency: true,
      paymentStatus: true,
      transactionId: true,
      razorpayOrderId: true,
      createdAt: true,
    },
  },
  items: {
    include: {
      product: {
        select: {
          id: true,
          title: true,
          images: true,
          sellerId: true,
          pickupLocation: true,
        },
      },
    },
  },
} as const;

function stringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function verifyRazorpayPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    throw Object.assign(new Error("Razorpay key secret is not configured"), { status: 500 });
  }

  return validPaymentSignature(`${orderId}|${paymentId}`, signature, secret);
}

async function fetchVerifiedPayment(paymentId: string) {
  try {
    const razorpay = getRazorpay();
    const payment = await razorpay.payments.fetch(paymentId);
    
    if (!payment || payment.status !== "captured") {
      throw Object.assign(new Error("Payment is not captured"), { status: 402 });
    }

    return payment;
  } catch (error: any) {
    if (error.message.includes("must be defined")) {
      throw Object.assign(new Error("Payment service unavailable"), { status: 503 });
    }
    throw error;
  }
}

export async function GET(req: NextRequest) {
  const limited = await enforceRateLimit(req, {
    namespace: "orders:read",
    limit: 60,
    windowSeconds: 60,
  });
  if (limited) return limited;

  const currentUser = await getCurrentDbUser();
  if (!currentUser || currentUser.isSuspended) {
    return NextResponse.json({ success: true, data: [] });
  }

  const orders = await prisma.order.findMany({
    where: { userId: currentUser.id },
    orderBy: { createdAt: "desc" },
    include: ORDER_INCLUDE,
  });

  return NextResponse.json({ success: true, data: orders });
}

export async function POST(req: NextRequest) {
  const limited = await enforceRateLimit(req, {
    namespace: "payments",
    limit: 6,
    windowSeconds: 60,
  });
  if (limited) return limited;

  try {
    const currentUser = await requireUser();
    const body = await req.json();
    const razorpayOrderId = stringValue(body.razorpay_order_id || body.razorpayOrderId);
    const razorpayPaymentId = stringValue(body.razorpay_payment_id || body.razorpayPaymentId);
    const razorpaySignature = stringValue(body.razorpay_signature || body.razorpaySignature);
    const shippingAddress = body.shippingAddress;

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json({ success: false, error: "Payment verification fields are required" }, { status: 400 });
    }

    if (!shippingAddress || typeof shippingAddress !== "object" || Array.isArray(shippingAddress)) {
      return NextResponse.json({ success: false, error: "shippingAddress must be an object" }, { status: 400 });
    }

    if (!verifyRazorpayPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
      return NextResponse.json({ success: false, error: "Invalid payment signature" }, { status: 400 });
    }

    const gatewayPayment = await fetchVerifiedPayment(razorpayPaymentId);
    if (gatewayPayment.order_id !== razorpayOrderId || gatewayPayment.currency !== "INR") {
      return NextResponse.json({ success: false, error: "Payment order or currency mismatch" }, { status: 400 });
    }

    const order = await prisma.$transaction(async (tx) => {
      // The current checkout creates its Payment and Order together. A payment
      // already reserved by another flow must not be converted into a cart order.
      const matches = await tx.payment.findMany({
        where: { OR: [{ transactionId: razorpayPaymentId }, { razorpayOrderId }] },
        include: { order: { include: ORDER_INCLUDE } },
        take: 2,
      });
      if (matches.length) {
        const existing = matches[0];
        if (matches.length !== 1 || existing.userId !== currentUser.uid ||
            existing.transactionId !== razorpayPaymentId || existing.razorpayOrderId !== razorpayOrderId) {
          throw Object.assign(new Error("Payment belongs to another purchase"), { status: 409 });
        }
        if (existing.order && existing.paymentStatus === "SUCCESS") return existing.order;
        throw Object.assign(new Error("Payment already belongs to another commerce flow or is no longer payable"), { status: 409 });
      }
      const [subscription, boost] = await Promise.all([
        tx.subscription.findFirst({ where: { razorpayOrderId }, select: { id: true } }),
        tx.listingBoost.findFirst({ where: { paymentId: razorpayOrderId }, select: { id: true } }),
      ]);
      if (subscription || boost) throw Object.assign(new Error("Payment already belongs to another commerce flow"), { status: 409 });

      const cart = await tx.cart.findUnique({
        where: { userId: currentUser.uid },
        include: cartInclude,
      });

      if (!cart || cart.items.length === 0) {
        throw Object.assign(new Error("Cart is empty"), { status: 400 });
      }

      for (const item of cart.items) {
        if (item.product.sellerId === currentUser.uid) {
          throw Object.assign(new Error("Cannot checkout your own listing"), { status: 400 });
        }
        if (item.product.status !== "LIVE" || item.product.inventory < item.quantity) {
          throw Object.assign(new Error(`Product is no longer available: ${item.product.title}`), { status: 409 });
        }
      }

      const serverTotal = cart.items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      const serverTotalPaise = Math.round(serverTotal * 100);
      const gatewayAmount = Number(gatewayPayment.amount);

      if (gatewayAmount !== serverTotalPaise) {
        throw Object.assign(new Error("Payment amount does not match server-side cart total"), { status: 409 });
      }

      const payment = await tx.payment.create({
        data: {
          userId: currentUser.uid,
          amount: serverTotal,
          currency: gatewayPayment.currency || "INR",
          paymentStatus: "SUCCESS",
          transactionId: razorpayPaymentId,
          razorpayOrderId,
          webhookPayload: gatewayPayment as any,
        },
      });

      const createdOrder = await tx.order.create({
        data: {
          userId: currentUser.uid,
          paymentId: payment.id,
          status: "PAID",
          total: serverTotal,
          shippingAddress,
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              priceAtPurchase: item.product.price,
            })),
          },
        },
        include: ORDER_INCLUDE,
      });

      for (const item of [...cart.items].sort((a, b) => a.productId.localeCompare(b.productId))) {
        const updated = await tx.product.updateMany({
          where: {
            id: item.productId,
            status: "LIVE",
            inventory: { gte: item.quantity },
          },
          data: {
            inventory: { decrement: item.quantity },
          },
        });

        if (updated.count !== 1) {
          throw Object.assign(new Error(`Inventory changed during checkout: ${item.product.title}`), { status: 409 });
        }

        await tx.product.updateMany({
          where: { id: item.productId, status: "LIVE", inventory: 0 },
          data: { status: "SOLD" },
        });
      }

      await tx.transactionRecord.createMany({
        data: cart.items.map((item) => ({
          buyerId: currentUser.uid,
          sellerId: item.product.sellerId,
          productId: item.productId,
          orderId: createdOrder.id,
          type: "SALE",
          source: "ORDER",
          amount: item.product.price * item.quantity,
          metadata: {
            orderItemQuantity: item.quantity,
            paymentId: payment.id,
          },
        })),
      });

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { subtotal: 0 } });

      return createdOrder;
    });

    invalidateCachePrefix("products:");
    invalidateCachePrefix("search:");
    invalidateCachePrefix("home:");

    return NextResponse.json({ success: true, data: order }, { status: 201 });
  } catch (error: any) {
    const status = Number(error.status) || (error.message === "Unauthorized" ? 401 : 500);
    console.error("[api/orders] Checkout failed", error);
    return NextResponse.json({ success: false, error: status >= 500 ? "Failed to place order" : error.message || "Failed to place order" }, { status });
  }
}
