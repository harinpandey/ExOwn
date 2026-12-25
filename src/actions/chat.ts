"use server";

import prisma, { withRetry } from "@/lib/prisma";
import { requireSameUser } from "@/lib/auth";
import { sanitizeString } from "@/lib/validation";
import type { Prisma } from "@prisma/client";
import { CHAT_PAGE_SIZE, parseChatCursor, splitChatPage, type ChatCursor, type ChatPageDirection } from "@/lib/chat-pagination";


export async function getConversations(userId: string) {
  try {
    const actor = await requireSameUser(userId);
    const canonicalUserId = actor.uid;

    // Return one latest message and an unread count per partner from PostgreSQL.
    // The tagged query parameterizes the authenticated user ID.
    const messages = await withRetry(() => prisma.$queryRaw<Array<{
      partnerId: string; content: string; createdAt: Date; unreadCount: number;
      name: string | null; image: string | null;
    }>>`
      WITH relevant AS (
        SELECT m.*, CASE WHEN m."senderId" = ${canonicalUserId}
          THEN m."receiverId" ELSE m."senderId" END AS "partnerId"
        FROM "Message" m
        WHERE m."senderId" = ${canonicalUserId} OR m."receiverId" = ${canonicalUserId}
      ), ranked AS (
        SELECT "partnerId", "content", "createdAt",
          ROW_NUMBER() OVER (PARTITION BY "partnerId" ORDER BY "createdAt" DESC, "id" DESC) AS rn,
          (COUNT(*) FILTER (WHERE "receiverId" = ${canonicalUserId} AND NOT "isRead")
            OVER (PARTITION BY "partnerId"))::int AS "unreadCount"
        FROM relevant
      )
      SELECT r."partnerId", r."content", r."createdAt", r."unreadCount", u."name", u."image"
      FROM ranked r JOIN "User" u ON u."id" = r."partnerId"
      WHERE r.rn = 1
      ORDER BY r."createdAt" DESC, r."partnerId"
    `);

    const conversationsMap = new Map();

    messages.forEach(msg => {
      const partner = { id: msg.partnerId, name: msg.name, image: msg.image };
      let displayLastMessage = msg.content;
      if (msg.content.startsWith("EXOWN_CHAT_MEDIA:")) {
        try {
          const media = JSON.parse(msg.content.slice("EXOWN_CHAT_MEDIA:".length));
          const text = typeof media.text === "string" ? media.text.trim() : "";
          const count = Array.isArray(media.images) ? media.images.length : 0;
          displayLastMessage = count ? `📷 ${count} photo${count > 1 ? "s" : ""}${text ? ` · ${text}` : ""}` : text || "📷 Photo";
        } catch { displayLastMessage = "📷 Photo"; }
      }
      try {
        if (msg.content.includes("LIVE_LOCATION_STARTED")) {
          const parsed = JSON.parse(msg.content);
          if (parsed.type === "LIVE_LOCATION_STARTED") {
            displayLastMessage = "📍 Live location shared";
          }
        }
      } catch {
        // normal text
      }

      conversationsMap.set(partner.id, {
        partner,
        lastMessage: displayLastMessage,
        lastMessageTime: msg.createdAt,
        unreadCount: msg.unreadCount,
      });

    });

    const partnerIds = Array.from(conversationsMap.keys());
    if (partnerIds.length > 0) {
      // Fetch latest offers involving the user and these partners to show listing thumbnail
      const recentOffers = await prisma.offer.findMany({
        where: {
          OR: [
            { buyerId: canonicalUserId, product: { sellerId: { in: partnerIds } } },
            { buyerId: { in: partnerIds }, product: { sellerId: canonicalUserId } },
          ],
        },
        include: {
          product: {
            select: { id: true, title: true, price: true, images: true, status: true, sellerId: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      for (const offer of recentOffers) {
        const otherUserId = offer.buyerId === canonicalUserId ? offer.product.sellerId : offer.buyerId;
        const conv = conversationsMap.get(otherUserId);
        if (conv && !conv.product) {
          conv.product = offer.product;
          conv.offerStatus = offer.status;
          conv.offerPrice = offer.price;
        }
      }
    }

    return Array.from(conversationsMap.values());
  } catch (error) {
    console.error("Error fetching conversations:", error);
    throw new Error("Unable to load conversations. Please try again.");
  }
}

/** Bounded keyset pagination. Cursors never override the authenticated participant filter. */
export async function getChatPage(userId: string, partnerId: string, direction: ChatPageDirection = "latest", cursor?: ChatCursor) {
  const actor = await requireSameUser(userId);
  if (direction !== "latest" && direction !== "before" && direction !== "after") throw new Error("Invalid message page");
  const boundary = direction === "latest" ? null : parseChatCursor(cursor);
  const pair: Prisma.MessageWhereInput = {
    OR: [
      { senderId: actor.uid, receiverId: partnerId },
      { senderId: partnerId, receiverId: actor.uid },
    ],
  };
  const comparison: Prisma.MessageWhereInput | null = !boundary ? null : direction === "after"
    ? { OR: [{ createdAt: { gt: boundary.createdAt } }, { createdAt: boundary.createdAt, id: { gt: boundary.id } }] }
    : { OR: [{ createdAt: { lt: boundary.createdAt } }, { createdAt: boundary.createdAt, id: { lt: boundary.id } }] };
  const sort = direction === "after" ? "asc" : "desc";
  const rows = await withRetry(() => prisma.message.findMany({
    where: comparison ? { AND: [pair, comparison] } : pair,
    orderBy: [{ createdAt: sort }, { id: sort }],
    take: CHAT_PAGE_SIZE + 1,
  }));
  const { messages, hasMore } = splitChatPage(rows, direction);
  const unreadIds = messages.filter(message =>
    message.senderId === partnerId && message.receiverId === actor.uid && !message.isRead
  ).map(message => message.id);
  if (unreadIds.length) {
    await withRetry(() => prisma.message.updateMany({
      where: { id: { in: unreadIds }, senderId: partnerId, receiverId: actor.uid, isRead: false },
      data: { isRead: true },
    }));
  }
  const acknowledged = new Set(unreadIds);
  return { messages: messages.map(message => acknowledged.has(message.id) ? { ...message, isRead: true } : message), hasMore };
}

// Kept for compatibility with the legacy chat-service interface.
// The chat room uses getChatPage instead.
export async function getChatHistory(userId: string, partnerId: string) {
  try {
    const actor = await requireSameUser(userId);
    const canonicalUserId = actor.uid;

    const messages = await withRetry(() => prisma.message.findMany({
      where: {
        OR: [
          { senderId: canonicalUserId, receiverId: partnerId },
          { senderId: partnerId, receiverId: canonicalUserId }
        ]
      },
      orderBy: {
        createdAt: "asc"
      }
    }));

    // Only acknowledge messages actually fetched, and skip writes on idle polls.
    const unreadIds = messages.filter(message =>
      message.senderId === partnerId && message.receiverId === canonicalUserId && !message.isRead
    ).map(message => message.id);
    if (unreadIds.length > 0) {
      // Batch to stay below PostgreSQL's bind parameter limit for long histories.
      for (let offset = 0; offset < unreadIds.length; offset += 1000) {
        await withRetry(() => prisma.message.updateMany({
          where: {
            id: { in: unreadIds.slice(offset, offset + 1000) },
            senderId: partnerId,
            receiverId: canonicalUserId,
            isRead: false,
          },
          data: { isRead: true },
        }));
      }
    }
    const acknowledged = new Set(unreadIds);
    return messages.map(message => acknowledged.has(message.id) ? { ...message, isRead: true } : message);
  } catch (error) {
    console.error("Error fetching chat history:", error);
    throw new Error("Unable to load chat history. Please try again.");
  }
}

export async function sendMessage(senderId: string, receiverId: string, content: string, imageUrls: string[] = []) {
  try {
    const actor = await requireSameUser(senderId);
    const canonicalSenderId = actor.uid;

    const cleanContent = sanitizeString(content);
    if (!Array.isArray(imageUrls) || imageUrls.length > 5) {
      return { success: false, error: "Attach up to 5 images per message." };
    }
    if (!cleanContent.trim() && imageUrls.length === 0) {
      return { success: false, error: "Write a message or attach a photo." };
    }
    const safeImageUrls = imageUrls.filter((url) => {
      try {
        const parsed = new URL(url);
        return parsed.protocol === "https:" && parsed.hostname === "res.cloudinary.com" && parsed.pathname.includes("/image/upload/");
      } catch {
        return false;
      }
    });
    if (safeImageUrls.length !== imageUrls.length) {
      return { success: false, error: "One or more attached images are not valid ExOwn uploads." };
    }
    const storedContent = safeImageUrls.length
      ? "EXOWN_CHAT_MEDIA:" + JSON.stringify({ text: cleanContent, images: safeImageUrls })
      : cleanContent;

    const message = await withRetry(() => prisma.message.create({
      data: {
        senderId: canonicalSenderId,
        receiverId,
        content: storedContent,
        imageUrl: safeImageUrls[0] || null
      },
      include: {
        sender: { select: { name: true } }
      }
    }));


    // Create Notification
    try {
      const { createNotification } = await import("@/lib/notifications-server");
      await createNotification({
        userId: receiverId,
        type: "MESSAGE",
        title: "New Message",
        content: `${message.sender.name || "Someone"} sent you ${safeImageUrls.length ? `${safeImageUrls.length} photo${safeImageUrls.length > 1 ? "s" : ""}` : "a message"}${cleanContent ? `: "${cleanContent.substring(0, 50)}${cleanContent.length > 50 ? "..." : ""}"` : ""}`,
        link: `/chat?partner=${canonicalSenderId}`
      });
    } catch (notifErr) {
      console.error("Failed to create message notification:", notifErr);
    }

    return { success: true, message };
  } catch (error: any) {
    console.error("Error sending message:", error);

    // Keep infrastructure and authentication details in server logs; return
    // only actionable, non-sensitive feedback to the browser.
    if (error?.message?.includes("Unauthorized")) {
      return { success: false, error: "Your secure session has expired. Please sign in again." };
    }
    if (["P1001", "P2024"].includes(error?.code)) {
      return { success: false, error: "Messaging is temporarily unavailable. Please try again shortly." };
    }
    if (error?.code === "P2003" || error?.code === "P2025") {
      return { success: false, error: "The conversation participant could not be found. Reopen the listing and try again." };
    }
    return { success: false, error: "Message could not be sent. Please try again." };
  }
}
export async function getTotalUnreadCount(userId: string) {
  try {
    const actor = await requireSameUser(userId);

    return await prisma.message.count({
      where: {
        receiverId: actor.uid,
        isRead: false
      }
    });
  } catch {
    return 0;
  }
}

export async function getConversationContext(userId: string, partnerId: string, productId?: string) {
  try {
    const actor = await requireSameUser(userId);
    const canonicalUserId = actor.uid;

    // 1. Fetch partner profile (minimized & safe)
    const partner = await prisma.user.findUnique({
      where: { id: partnerId },
      select: {
        id: true,
        name: true,
        image: true,
        isVerified: true,
        verificationLevel: true,
        profile: {
          select: {
            collegeName: true,
            course: true,
          },
        },
      },
    });

    if (!partner) return null;

    // 2. Resolve Product context
    let product: any = null;
    if (productId) {
      product = await prisma.product.findUnique({
        where: { id: productId },
        include: {
          rentalDetail: true,
          seller: {
            select: { id: true, name: true, isVerified: true, verificationLevel: true },
          },
        },
      });
    }

    // If no explicit product was supplied, attempt to find the latest active offer or rental between them
    let activeOffer: any = null;
    let activeRental: any = null;
    let activeExchange: any = null;

    if (product) {
      // Find latest offer on this product between these 2 users
      activeOffer = await prisma.offer.findFirst({
        where: {
          productId: product.id,
          OR: [
            { buyerId: canonicalUserId, product: { sellerId: partnerId } },
            { buyerId: partnerId, product: { sellerId: canonicalUserId } },
          ],
        },
        orderBy: { createdAt: "desc" },
      });

      // Find rental if listing is rental
      if (product.listingType === "RENT") {
        activeRental = await prisma.rental.findFirst({
          where: {
            productId: product.id,
            OR: [
              { renterId: canonicalUserId, ownerId: partnerId },
              { renterId: partnerId, ownerId: canonicalUserId },
            ],
          },
          orderBy: { createdAt: "desc" },
        });
      }

      // Find exchange offer if allowed
      if (product.isExchangeAllowed) {
        activeExchange = await prisma.exchangeOffer.findFirst({
          where: {
            productId: product.id,
            buyerId: canonicalUserId === product.sellerId ? partnerId : canonicalUserId,
          },
          orderBy: { createdAt: "desc" },
        });
      }
    } else {
      // Search for any recent offer between these users
      activeOffer = await prisma.offer.findFirst({
        where: {
          OR: [
            { buyerId: canonicalUserId, product: { sellerId: partnerId } },
            { buyerId: partnerId, product: { sellerId: canonicalUserId } },
          ],
        },
        include: {
          product: {
            include: {
              rentalDetail: true,
              seller: { select: { id: true, name: true, isVerified: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      if (activeOffer?.product) {
        product = activeOffer.product;
      }
    }

    return {
      currentUserId: canonicalUserId,
      partner,
      product: product
        ? {
            id: product.id,
            title: product.title,
            price: product.price,
            images: product.images,
            status: product.status,
            listingType: product.listingType,
            condition: product.condition,
            pickupLocation: product.pickupLocation,
            sellerId: product.sellerId,
            rentalDetail: product.rentalDetail,
          }
        : null,
      offer: activeOffer || null,
      rental: activeRental || null,
      exchange: activeExchange || null,
    };
  } catch (error) {
    console.error("[getConversationContext] Error:", error);
    return null;
  }
}

export async function sendLiveLocationSessionStartedMessage(
  partnerId: string,
  sessionId: string
) {
  try {
    const { requireUser } = await import("@/lib/auth");
    const user = await requireUser();

    if (!sessionId || typeof sessionId !== "string") {
      return { success: false, error: "Invalid sessionId" };
    }

    // IDOR Protection: Verify session in PostgreSQL belongs to this seller and partner
    const session = await prisma.liveLocationSession.findFirst({
      where: {
        id: sessionId.trim(),
        OR: [
          { sellerId: user.uid },
          { sellerId: user.firebaseUid || user.uid },
        ],
        buyerId: partnerId,
        status: "ACTIVE",
      },
      select: {
        id: true,
        productId: true,
        startedAt: true,
        expiresAt: true,
        status: true,
      },
    });

    if (!session) {
      return { success: false, error: "Unauthorized: Invalid or inactive session" };
    }

    // Idempotency check: don't create duplicate system messages for the same sessionId
    const existingMessage = await prisma.message.findFirst({
      where: {
        senderId: user.uid,
        receiverId: partnerId,
        content: { contains: session.id },
      },
    });

    if (existingMessage) {
      return { success: true, message: existingMessage, alreadySent: true };
    }

    const content = JSON.stringify({
      type: "LIVE_LOCATION_STARTED",
      sessionId: session.id,
      startedAt: session.startedAt.toISOString(),
      expiresAt: session.expiresAt.toISOString(),
      productId: session.productId,
    });

    const message = await withRetry(() =>
      prisma.message.create({
        data: {
          senderId: user.uid,
          receiverId: partnerId,
          content,
        },
        include: {
          sender: { select: { name: true } },
        },
      })
    );

    try {
      const { createNotification } = await import("@/lib/notifications-server");
      await createNotification({
        userId: partnerId,
        type: "MESSAGE",
        title: "Live Location Started",
        content: `${message.sender.name || "Seller"} shared their live location with you (valid for 15 min).`,
        link: `/chat/${user.uid}?product=${session.productId}`,
      });
    } catch (notifErr) {
      console.error("Failed to create live location notification:", notifErr);
    }

    return { success: true, message };
  } catch (err: any) {
    console.error("[sendLiveLocationSessionStartedMessage] Error:", err);
    return { success: false, error: err.message || "Failed to send live location message" };
  }
}
