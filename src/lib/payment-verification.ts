import { createHmac, timingSafeEqual } from "node:crypto";

export function validPaymentSignature(payload: string, signature: unknown, secret: string | undefined): boolean {
  if (!secret || typeof signature !== "string" || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(payload).digest();
  const received = Buffer.from(signature, "hex");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export type CapturedPayment = {
  id?: unknown;
  order_id?: unknown;
  status?: unknown;
  amount?: unknown;
  currency?: unknown;
};

export function matchesCapturedPayment(
  gateway: CapturedPayment | null | undefined,
  expected: { orderId: string; paymentId: string; amount: number; currency: string },
): boolean {
  return Boolean(gateway && expected.orderId && expected.paymentId &&
    gateway.id === expected.paymentId && gateway.order_id === expected.orderId &&
    gateway.status === "captured" &&
    Number.isSafeInteger(gateway.amount) && Number(gateway.amount) === Math.round(expected.amount * 100) &&
    gateway.currency === expected.currency && expected.amount > 0);
}

export function canRecordCapture(status: string, recordedId: string | null, paymentId: string): boolean {
  return (status === "PENDING" || status === "FAILED") && (!recordedId || recordedId === paymentId);
}

/** Only cumulative gateway-confirmed full refunds change the local terminal status. */
export function refundClassification(
  gateway: { id?: unknown; order_id?: unknown; amount?: unknown; amount_refunded?: unknown; currency?: unknown },
  expected: { paymentId: string; orderId: string | null; amount: number; currency: string },
): "invalid" | "partial" | "full" {
  const amount = Math.round(expected.amount * 100);
  if (!expected.paymentId || !expected.orderId || !Number.isSafeInteger(amount) || amount <= 0 ||
      gateway.id !== expected.paymentId || gateway.order_id !== expected.orderId ||
      gateway.currency !== expected.currency || gateway.amount !== amount ||
      !Number.isSafeInteger(gateway.amount_refunded)) return "invalid";
  const refunded = Number(gateway.amount_refunded);
  if (refunded <= 0 || refunded > amount) return "invalid";
  return refunded === amount ? "full" : "partial";
}
