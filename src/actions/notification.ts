"use server";

import prisma, { withRetry } from "@/lib/prisma";
import { requireSameUser } from "@/lib/auth";
import { readNotificationSnapshot } from "@/lib/db-operations";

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
          link: data.link,
        },
      })
    );
  } catch (error) {
    console.error("Failed to create notification:", error);
    return null;
  }
}

export async function getUserNotifications(userId: string) {
  try {
    const actor = await requireSameUser(userId);

    return await withRetry(() =>
      prisma.notification.findMany({
        where: { userId: actor.uid },
        orderBy: { createdAt: "desc" },
        take: 50,
      })
    );
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return [];
  }
}

export async function getUnreadCount(userId: string) {
  try {
    const actor = await requireSameUser(userId);

    return await withRetry(() =>
      prisma.notification.count({
        where: { userId: actor.uid, isRead: false },
      })
    );
  } catch {
    return 0;
  }
}

export async function markAsRead(notificationId: string) {
  try {
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
      select: { userId: true },
    });

    if (!notification) return { success: false };
    await requireSameUser(notification.userId);

    await withRetry(() =>
      prisma.notification.update({
        where: { id: notificationId },
        data: { isRead: true },
      })
    );
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function markAsUnread(notificationId: string) {
  try {
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
      select: { userId: true },
    });

    if (!notification) return { success: false };
    await requireSameUser(notification.userId);

    await withRetry(() =>
      prisma.notification.update({
        where: { id: notificationId },
        data: { isRead: false },
      })
    );
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function markAllAsRead(userId: string) {
  try {
    const actor = await requireSameUser(userId);

    await withRetry(() =>
      prisma.notification.updateMany({
        where: { userId: actor.uid, isRead: false },
        data: { isRead: true },
      })
    );
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function deleteNotification(notificationId: string) {
  try {
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
      select: { userId: true },
    });

    if (!notification) return { success: false };
    await requireSameUser(notification.userId);

    await withRetry(() =>
      prisma.notification.delete({
        where: { id: notificationId },
      })
    );
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function clearAllNotifications(userId: string) {
  try {
    const actor = await requireSameUser(userId);

    await withRetry(() =>
      prisma.notification.deleteMany({
        where: { userId: actor.uid },
      })
    );
    return { success: true };
  } catch {
    return { success: false };
  }
}

/** Authenticate once and retrieve the complete notification badge snapshot. */
export async function getNotificationSnapshot(userId: string) {
  const actor = await requireSameUser(userId);
  return withRetry(() => readNotificationSnapshot(prisma, actor.uid));
}
