import "server-only";
import prisma, { withRetry } from "@/lib/prisma";
import { safeInternalRedirect } from "@/lib/safe-redirect";

export async function createNotification(data: {
  userId: string;
  type:
    | "MESSAGE"
    | "OFFER"
    | "SYSTEM"
    | "RENTAL_REQUEST"
    | "RENTAL_APPROVED"
    | "RENTAL_REMINDER"
    | "SERVICE_QUOTE"
    | "PAYMENT_SUCCESS"
    | "SUBSCRIPTION_EXPIRY"
    | "TRANSACTION_UPDATE"
    | "VERIFICATION_STATUS"
    | "HOUSING_INQUIRY"
    | "ROOMMATE_MATCH";
  title: string;
  content: string;
  link?: string;
}) {
  try {
    return await withRetry(() =>
      prisma.notification.create({
        data: {
          userId: data.userId,
          type: data.type,
          title: data.title,
          content: data.content,
          link: data.link ? safeInternalRedirect(data.link) : undefined,
        },
      })
    );
  } catch (error) {
    console.error("Failed to create notification:", error);
    return null;
  }
}

