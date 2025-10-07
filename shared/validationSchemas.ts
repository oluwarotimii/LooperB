import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2),
  phone: z.string().optional(),
});

export const businessRegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2),
  phone: z.string().optional(),
  businessName: z.string().min(2),
  businessType: z.enum(['restaurant', 'hotel', 'bakery', 'supermarket', 'cafe', 'caterer']),
  address: z.string().min(5),
  description: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string(),
});

export const resetPasswordSchema = z.object({
  token: z.string(),
  newPassword: z.string().min(8),
});

export const updateProfileSchema = z.object({
  fullName: z.string().optional(),
  phone: z.string().optional(),
  role: z.enum(["consumer", "business_owner"]).optional(),
});

export const favoritesQuerySchema = z.object({
  type: z.enum(["business", "listing"]).optional(),
});

export const addFavoriteSchema = z.object({
  entityId: z.string(),
  type: z.enum(["business", "listing"]),
});

export const createReferralSchema = z.object({
  referredEmail: z.string().email(),
});

export const searchBusinessesSchema = z.object({
  q: z.string().optional(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  radius: z.string().optional(),
  businessType: z.string().optional(),
});

export const createBusinessSchema = z.object({
  businessName: z.string(),
  description: z.string().optional(),
  address: z.string(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  businessType: z.enum(["restaurant", "hotel", "bakery", "supermarket", "cafe", "caterer"]),
  openingHours: z.record(z.any()).optional(),
});

export const updateBusinessSchema = z.object({
  businessName: z.string().optional(),
  description: z.string().optional(),
  address: z.string().optional(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  businessType: z.enum(["restaurant", "hotel", "bakery", "supermarket", "cafe", "caterer"]).optional(),
  openingHours: z.record(z.any()).optional(),
});

export const searchListingsSchema = z.object({
  q: z.string().optional(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  radius: z.string().optional(),
  businessType: z.string().optional(),
  maxPrice: z.string().optional(),
  dietaryTags: z.string().optional(),
  sortBy: z.enum(["expiry", "price", "rating", "distance"]).optional(),
});

export const nearbyListingsSchema = z.object({
  lat: z.string(),
  lon: z.string(),
  radius: z.string().optional(),
});

export const createListingSchema = z.object({
  businessId: z.string(),
  title: z.string(),
  description: z.string().optional(),
  listingType: z.enum(["individual", "whoop_bag", "chef_special", "mystery_box"]),
  originalPrice: z.string(),
  discountedPrice: z.string(),
  quantity: z.number(),
  pickupWindowStart: z.string(),
  pickupWindowEnd: z.string(),
  allergenInfo: z.string().optional(),
  ingredients: z.string().optional(),
  dietaryTagIds: z.array(z.string()).optional(),
});

export const updateListingSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  originalPrice: z.string().optional(),
  discountedPrice: z.string().optional(),
  quantity: z.number().optional(),
  availableQuantity: z.number().optional(),
  pickupWindowStart: z.string().optional(),
  pickupWindowEnd: z.string().optional(),
  status: z.enum(["active", "sold_out", "expired", "cancelled"]).optional(),
});

export const createOrderSchema = z.object({
  businessId: z.string(),
  items: z.array(z.object({
    listingId: z.string(),
    quantity: z.number(),
  })),
  specialInstructions: z.string().optional(),
  useWallet: z.boolean().optional(),
  pointsToRedeem: z.number().int().min(0).optional(),
});

export const verifyPickupSchema = z.object({
  pickupCode: z.string(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["confirmed", "ready_for_pickup", "completed", "cancelled"]),
  reason: z.string().optional(),
});

export const cancelOrderSchema = z.object({
  reason: z.string().optional(),
});

export const initializePaymentSchema = z.object({
  orderId: z.string(),
  amount: z.number(),
  email: z.string().email(),
  useWallet: z.boolean().optional(),
});

export const verifyPaymentSchema = z.object({
  reference: z.string(),
});

export const topUpWalletSchema = z.object({
  amount: z.number().min(100), // Minimum 1 NGN
});

export const createReviewSchema = z.object({
  orderId: z.string(),
  businessId: z.string(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().optional(),
});

export const getBusinessReviewsSchema = z.object({
  page: z.string().transform(Number).optional(),
  limit: z.string().transform(Number).optional(),
});

export const updateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  comment: z.string().optional(),
});

export const getMessagesSchema = z.object({
  businessId: z.string().optional(),
  type: z.string().optional(),
});

export const createMessageSchema = z.object({
  receiverId: z.string().optional(),
  businessId: z.string().optional(),
  orderId: z.string().optional(),
  subject: z.string().optional(),
  content: z.string(),
  messageType: z.enum(["support", "order_inquiry", "business_chat"]),
});