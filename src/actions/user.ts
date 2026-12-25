"use server";

import prisma, { withRetry } from "@/lib/prisma";
import { logActivity } from "@/lib/logger";
import { getCurrentUser, getCurrentDbUser, requireSameFirebaseUser, requireSameUser, requireUser } from "@/lib/auth";
import { isHttpsImageUrl } from "@/lib/image-upload-policy";
import { sanitizeString, validateLength, validatePhone } from "@/lib/validation";

import { verifiedEmail, isVerifiedConfiguredAdmin } from "@/lib/auth-policy";

export async function syncUser(data: {
  id: string;
  email: string | null;
  name: string | null;
  image: string | null;
}) {
  try {
    console.log("[syncUser] Starting authenticated user sync");
    const currentUser = await requireSameFirebaseUser(data.id);
    console.log(`[syncUser] Auth verified for UID: ${currentUser.uid}`);

    // Never trust a client-supplied email for identity linking or admin assignment.
    const email = verifiedEmail(currentUser);
    const name = sanitizeString(currentUser.name || data.name || "");
    const candidateImage = currentUser.picture || data.image;
    const image = isHttpsImageUrl(candidateImage) ? candidateImage : null;
    const isAdmin = isVerifiedConfiguredAdmin(currentUser, process.env.ADMIN_EMAILS);
    console.log(`[syncUser] Attempting user sync. isAdmin: ${isAdmin}`);

    // Check if user already exists by ID or by email
    let existingUser = await prisma.user.findUnique({
      where: { id: data.id },
      select: { id: true, role: true, isVerified: true, isProfileCompleted: true, verificationLevel: true, isTrustedSeller: true },
    });

    if (!existingUser && email) {
      existingUser = await prisma.user.findUnique({
        where: { email },
        select: { id: true, role: true, isVerified: true, isProfileCompleted: true, verificationLevel: true, isTrustedSeller: true },
      });
      if (existingUser) {
        console.log(`[syncUser] Found existing DB user ${existingUser.id} by email ${email}`);
      }
    }

    const userSelect = {
      id: true,
      role: true,
      isVerified: true,
      isProfileCompleted: true,
      verificationLevel: true,
      isTrustedSeller: true,
    } as const;

    const profileUpdate = {
      ...(email && { email }),
      ...(name && { name }),
      ...(image && { image }),
      ...(isAdmin && { role: "ADMIN" as const }),
      lastActive: new Date(),
    };

    let user;
    if (existingUser) {
      // Preserve the existing database identity and its profile/verification data.
      user = await withRetry(() => prisma.user.update({
        where: { id: existingUser.id },
        data: profileUpdate,
        select: userSelect,
      }));
    } else {
      // New Firebase accounts must be inserted; previously this create was nested
      // inside the existing-user branch, so first-time sync left user undefined.
      try {
        user = await withRetry(() => prisma.user.create({
          data: {
            id: data.id,
            email,
            name: name || null,
            image,
            role: isAdmin ? "ADMIN" : "USER",
            lastActive: new Date(),
            verificationLevel: "BASIC",
          },
          select: userSelect,
        }));
      } catch (createError: any) {
        if (createError.code !== "P2002") {
          throw createError;
        }

        // Another concurrent request may have created this user. Resolve by
        // Firebase UID first, then by verified email for legacy ExOwn accounts.
        let conflictingUser = await prisma.user.findUnique({
          where: { id: data.id },
          select: userSelect,
        });

        if (!conflictingUser && email) {
          conflictingUser = await prisma.user.findUnique({
            where: { email },
            select: userSelect,
          });
        }

        if (!conflictingUser) {
          throw createError;
        }

        user = await withRetry(() => prisma.user.update({
          where: { id: conflictingUser.id },
          data: profileUpdate,
          select: userSelect,
        }));
      }
    }

    console.log(`[syncUser] User sync successful for DB ID: ${user.id}, Role: ${user.role}`);

    await logActivity({
      userId: user.id,
      actionType: "LOGIN",
      metadata: { method: "Firebase Auth", firebaseUid: currentUser.uid }
    });

    return { success: true, user };
  } catch (error: any) {
    console.error("[syncUser] Error:", error);
    return { success: false, error: error.message };
  }
}

export async function getUserProfile(userId: string, _requesterId?: string) {
  try {
    const currentUser = await getCurrentUser();
    const dbUser = currentUser ? await getCurrentDbUser() : null;
    const isOwner = Boolean(dbUser && !dbUser.isSuspended && (dbUser.id === userId || currentUser?.uid === userId));
    if (isOwner && dbUser) userId = dbUser.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: isOwner, // Only owner sees email
        phone: isOwner,
        image: true,
        isVerified: true,
        isProfileCompleted: true,
        verificationLevel: true,
        isTrustedSeller: true,
        registrationNumber: isOwner,
        studentPhoto: isOwner,
        address: isOwner,
        trustScore: true,
        createdAt: true,
        profile: {
          select: {
            collegeName: true,
            course: true,
            year: true,
            batch: true,
            hostel: isOwner,
            businessType: true,
            bio: true,
            rating: true,
            successfulDeals: true,
            avgResponseTime: true,
          }
        }
      }
    });

    return user;
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return null;
  }
}

export async function completeProfile(data: {
  name: string;
  phone: string;
  registrationNumber: string;
  studentPhoto: string;
  course: string;
  batch: string;
  collegeName: string;
  hostel?: string;
  address?: string;
}) {
  try {
    // The authenticated session resolves the canonical Prisma User.id. The
    // browser must not choose the ID used for profile, profile-row, or activity writes.
    const authenticatedUser = await requireUser();
    const userId = authenticatedUser.uid;

    const name = sanitizeString(data.name);
    const phone = data.phone.trim();
    const registrationNumber = data.registrationNumber ? sanitizeString(data.registrationNumber) : "";
    const studentPhoto = data.studentPhoto?.trim() || "";
    const course = sanitizeString(data.course);
    const batch = sanitizeString(data.batch);
    const collegeName = sanitizeString(data.collegeName);
    const hostel = data.hostel ? sanitizeString(data.hostel) : undefined;
    const address = data.address ? sanitizeString(data.address) : undefined;

    if (!validateLength(name, 2, 80)) {
      return { success: false, error: "Name must be between 2 and 80 characters." };
    }
    if (!validatePhone(phone)) {
      return { success: false, error: "Invalid phone number format." };
    }
    if (registrationNumber && !validateLength(registrationNumber, 3, 80)) {
      return { success: false, error: "Registration number must be between 3 and 80 characters." };
    }
    if (studentPhoto && !isHttpsImageUrl(studentPhoto)) {
      return { success: false, error: "Student photo must be a secure uploaded image URL." };
    }
    if (!validateLength(course, 2, 100)) {
      return { success: false, error: "Course must be between 2 and 100 characters." };
    }
    if (!validateLength(batch, 2, 20)) {
      return { success: false, error: "Batch must be between 2 and 20 characters." };
    }
    if (!validateLength(collegeName, 2, 150)) {
      return { success: false, error: "College name must be between 2 and 150 characters." };
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { verificationLevel: true },
    });

    // Update user with private data
    await withRetry(() => prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          name,
          phone,
          registrationNumber: registrationNumber || null,
          studentPhoto: studentPhoto || null,
          address,
          isProfileCompleted: true,
          verificationLevel: existingUser?.verificationLevel || "BASIC",
        }
      });

      // NOTE: VerificationRequest table is not yet migrated to the production database.
      // Formal document/ID verification queue is deferred until a dedicated admin
      // review workflow and database migration are introduced. Student registration
      // details are safely stored on the User model above.

      await tx.profile.upsert({
        where: { userId },
        update: {
          course,
          batch,
          hostel,
          collegeName,
        },
        create: {
          userId,
          course,
          batch,
          hostel,
          collegeName,
        }
      });
    }));

    await logActivity({
      userId,
      actionType: "PROFILE_UPDATED",
      metadata: {
        verificationLevel: existingUser?.verificationLevel || "BASIC",
      }
    });

    return { success: true };
  } catch (error: any) {
    console.error("Error completing profile:", error);
    if (error.code === 'P2002') {
      return { success: false, error: "Registration number already in use." };
    }
    return { success: false, error: error.message };
  }
}

export async function getPublicProfile(userId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        image: true,
        createdAt: true,
        isVerified: true,
        isProfileCompleted: true,
        verificationLevel: true,
        isTrustedSeller: true,
        _count: {
          select: { products: { where: { status: "LIVE" } } }
        },
        profile: {
          select: {
            collegeName: true,
            course: true,
            batch: true,
            rating: true,
            successfulDeals: true,
            bio: true,
          }
        }
      }
    });

    if (!user) return null;

    // Privacy rule: Only show first name if preferred, or full name if verified
    // For premium marketplace, full name of verified sellers is often preferred for trust
    // but user mentioned "Privacy Rule" so let's stick to select-only non-sensitive fields.

    return {
      ...user,
      listingCount: user._count.products,
    };
  } catch (error) {
    console.error("Error fetching public profile:", error);
    return null;
  }
}

export async function saveFcmToken(userId: string, token: string) {
  try {
    const actor = await requireSameUser(userId);
    userId = actor.uid;

    const cleanToken = token.trim();
    if (cleanToken.length < 20 || cleanToken.length > 4096) {
      return { success: false, error: "Invalid notification token" };
    }

    await withRetry(() => prisma.userDevice.upsert({
      where: { token: cleanToken },
      update: {
        userId,
        platform: "web",
        lastSeenAt: new Date(),
      },
      create: {
        userId,
        token: cleanToken,
        platform: "web",
        lastSeenAt: new Date(),
      },
    }));

    return { success: true };
  } catch (error: any) {
    console.error("Error saving FCM token:", error);
    return { success: false, error: error.message || "Failed to save notification token" };
  }
}
