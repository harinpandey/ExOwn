/** Explicit public listing fields. Never add private seller contact or pickup details here. */
export const PRODUCT_SELECT = {
  id: true,
  title: true,
  description: true,
  price: true,
  originalPrice: true,
  brand: true,
  purchaseYear: true,
  condition: true,
  listingType: true,
  images: true,

  status: true,
  isUrgent: true,
  inventory: true,
  views: true,
  wishlistCount: true,
  isExchangeAllowed: true,
  exchangeCategories: true,
  exchangeCashAllowed: true,
  sellerId: true,
  categoryId: true,
  subcategoryId: true,
  campusId: true,
  createdAt: true,
  updatedAt: true,
  seller: {
    select: {
      id: true,
      name: true,
      image: true,
      isVerified: true,
      verificationLevel: true,
      isTrustedSeller: true,
      trustScore: true,
    },
  },
  category: {
    select: { id: true, name: true, slug: true },
  },
  subcategory: {
    select: { id: true, name: true, slug: true },
  },
  campus: {
    select: { id: true, name: true, slug: true },
  },
} as const;
