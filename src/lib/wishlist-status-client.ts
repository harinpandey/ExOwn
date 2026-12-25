"use client";
import { getWishlistStatuses } from "@/actions/wishlist";
import { createWishlistBatcher } from "@/lib/wishlist-batch";
export const loadWishlistStatus = createWishlistBatcher(getWishlistStatuses);
