import {
  users,
  businesses,
  businessUsers,
  foodListings,
  listingMedia,
  dietaryTags,
  listingDietaryTags,
  orders,
  orderItems,
  reviews,
  referrals,
  pointsHistory,
  walletTransactions,
  userFavorites,
  messages,
  reports,
  notifications,
  businessAnalytics,
  type User,
  type InsertUser,
  type Business,
  type InsertBusiness,
  type FoodListing,
  type InsertFoodListing,
  type Order,
  type InsertOrder,
  type OrderItem,
  type Review,
  type InsertReview,
  type Message,
  type InsertMessage,
  type Notification,
  type InsertNotification,
  type DietaryTag,
  type UserFavorite,
  type WalletTransaction,
  type PointsHistory,
  type BusinessUser,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, asc, sql, like, ilike, gte, lte, inArray } from "drizzle-orm";
import { passwordResets, staffInvitations } from "@shared/schema";
import { geoLocationService } from "./utils/geoLocation";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByReferralCode(code: string): Promise<User | undefined>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;
  searchUsers(query: string, filters?: any): Promise<User[]>;
  userHasAccessToBusiness(userId: string, businessId: string): Promise<boolean>;

  // Business operations
  createBusiness(business: InsertBusiness): Promise<Business>;
  getBusiness(id: string): Promise<Business | undefined>;
  getBusinessesByLocation(lat: number, lng: number, radius: number): Promise<Business[]>;
  updateBusiness(id: string, updates: Partial<Business>): Promise<Business>;
  searchBusinesses(query: string, filters?: any): Promise<Business[]>;
  getAllBusinesses(): Promise<Business[]>;

  // Business user operations
  addBusinessUser(userId: string, businessId: string, role: "owner" | "manager" | "staff"): Promise<BusinessUser>;
  getBusinessUsers(businessId: string): Promise<BusinessUser[]>;
  getUserBusinesses(userId: string): Promise<Business[]>;

  // Food listing operations
  createFoodListing(listing: InsertFoodListing): Promise<FoodListing>;
  getFoodListing(id: string): Promise<FoodListing | undefined>;
  getFoodListingsByBusiness(businessId: string): Promise<FoodListing[]>;
  searchFoodListings(filters: any, query?: string): Promise<FoodListing[]>;
  updateFoodListing(id: string, updates: Partial<FoodListing>): Promise<FoodListing>;
  deleteFoodListing(id: string): Promise<boolean>;

  // Order operations
  createOrder(order: InsertOrder): Promise<Order>;
  getOrder(id: string): Promise<Order | undefined>;
  getOrdersByUser(userId: string): Promise<Order[]>;
  getOrdersByBusiness(businessId: string): Promise<Order[]>;
  updateOrder(id: string, updates: Partial<Order>): Promise<Order>;
  getOrderByPickupCode(code: string): Promise<Order | undefined>;

  // Order item operations
  createOrderItems(items: Omit<OrderItem, "id">[]): Promise<OrderItem[]>;
  getOrderItems(orderId: string): Promise<OrderItem[]>;

  // Review operations
  createReview(review: InsertReview): Promise<Review>;
  getReview(id: string): Promise<Review | undefined>;
  updateReview(id: string, updates: Partial<Review>): Promise<Review>;
  getReviewsByBusiness(businessId: string): Promise<Review[]>;
  getReviewsByUser(userId: string): Promise<Review[]>;
  updateBusinessRating(businessId: string): Promise<void>;

  // Wallet operations
  getWalletBalance(userId: string): Promise<number>;
  createWalletTransaction(transaction: Omit<WalletTransaction, "id">): Promise<WalletTransaction>;
  getWalletTransactions(userId: string): Promise<WalletTransaction[]>;
  updateWalletBalance(userId: string, amount: number): Promise<User>;

  // Points operations
  addPoints(userId: string, points: number, reason: string, orderId?: string): Promise<PointsHistory>;
  getPointsHistory(userId: string): Promise<PointsHistory[]>;

  // Referral operations
  createReferral(referrerId: string, referredId: string): Promise<typeof referrals.$inferSelect>;
  getReferral(referrerId: string, referredId: string): Promise<typeof referrals.$inferSelect | undefined>;
  getReferralsByUser(userId: string): Promise<typeof referrals.$inferSelect[]>;

  // Favorites operations
  addFavorite(userId: string, entityId: string, type: "business" | "listing"): Promise<UserFavorite>;
  removeFavorite(userId: string, entityId: string, type: "business" | "listing"): Promise<boolean>;
  getUserFavorites(userId: string, type?: "business" | "listing"): Promise<UserFavorite[]>;

  // Message operations
  createMessage(message: InsertMessage): Promise<Message>;
  getMessage(id: string): Promise<Message | undefined>;
  getMessages(userId: string, businessId?: string): Promise<Message[]>;
  getConversation(userId: string, otherUserId: string): Promise<Message[]>;
  getBusinessConversation(userId: string, businessId: string): Promise<Message[]>;
  markMessageAsRead(messageId: string): Promise<Message>;

  // Notification operations
  createNotification(notification: InsertNotification): Promise<Notification>;
  getUserNotifications(userId: string): Promise<Notification[]>;
  markNotificationAsRead(notificationId: string): Promise<Notification>;
  markAllNotificationsAsRead(userId: string): Promise<void>;

  // Dietary tags
  getDietaryTags(): Promise<DietaryTag[]>;
  addListingDietaryTags(listingId: string, tagIds: string[]): Promise<void>;

  // Analytics
  getBusinessAnalytics(businessId: string, startDate?: Date, endDate?: Date): Promise<any[]>;
  getUserImpactStats(userId: string): Promise<any>;
  getGlobalImpactStats(): Promise<any>;

}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    try {
      const [user] = await db.select().from(users).where(eq(users.id, id));
      return user;
    } catch (error) {
      console.error(`Error getting user with ID ${id}:`, error);
      throw new Error(`Failed to retrieve user with ID ${id} due to a database error.`);
    }
  }

  async createUser(userData: InsertUser): Promise<User> {
    try {
      const [user] = await db.insert(users).values(userData).returning();
      return user;
    } catch (error) {
      console.error("Error creating user:", error);
      throw new Error("Failed to create user due to a database error.");
    }
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    try {
      const [user] = await db.select().from(users).where(eq(users.email, email));
      return user;
    } catch (error) {
      console.error(`Error getting user with email ${email}:`, error);
      throw new Error(`Failed to retrieve user with email ${email} due to a database error.`);
    }
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    try {
      const [user] = await db
        .update(users)
        .set({ ...updates, updatedAt: new Date() })
        .where(eq(users.id, id))
        .returning();
      return user;
    } catch (error) {
      console.error(`Error updating user with ID ${id}:`, error);
      throw new Error(`Failed to update user with ID ${id} due to a database error.`);
    }
  }

  async searchUsers(query: string, filters?: any): Promise<User[]> {
    try {
      let queryBuilder = db.select().from(users);

      if (query) {
        queryBuilder = queryBuilder.where(or(
          ilike(users.fullName, `%${query}%`),
          ilike(users.email, `%${query}%`)
        ));
      }

      if (filters) {
        if (filters.role) {
          queryBuilder = queryBuilder.where(eq(users.role, filters.role));
        }
        if (filters.isVerified) {
          queryBuilder = queryBuilder.where(eq(users.isVerified, filters.isVerified));
        }
      }

      return await queryBuilder.orderBy(desc(users.createdAt));
    } catch (error) {
      console.error(`Error searching users with query '${query}':`, error);
      throw new Error(`Failed to search users due to a database error.`);
    }
  }

  async deleteUser(id: string): Promise<boolean> {
    try {
      const result = await db.delete(users).where(eq(users.id, id));
      return result.rowCount! > 0;
    } catch (error) {
      console.error(`Error deleting user with ID ${id}:`, error);
      throw new Error(`Failed to delete user with ID ${id} due to a database error.`);
    }
  }

  async userHasAccessToBusiness(userId: string, businessId: string): Promise<boolean> {
    try {
      const [businessUser] = await db
        .select()
        .from(businessUsers)
        .where(and(eq(businessUsers.userId, userId), eq(businessUsers.businessId, businessId)));
      return !!businessUser;
    } catch (error) {
      console.error(`Error checking user ${userId} access to business ${businessId}:`, error);
      throw new Error(`Failed to check user access due to a database error.`);
    }
  }

  // Business operations
  async createBusiness(business: InsertBusiness): Promise<Business> {
    try {
      const [newBusiness] = await db.insert(businesses).values(business).returning();
      return newBusiness;
    } catch (error) {
      console.error("Error creating business:", error);
      throw new Error("Failed to create business due to a database error.");
    }
  }

  async getBusiness(id: string): Promise<Business | undefined> {
    try {
      const [business] = await db.select().from(businesses).where(eq(businesses.id, id));
      return business;
    } catch (error) {
      console.error(`Error getting business with ID ${id}:`, error);
      throw new Error(`Failed to retrieve business with ID ${id} due to a database error.`);
    }
  }

  async addBusinessUser(userId: string, businessId: string, role: "owner" | "manager" | "staff"): Promise<BusinessUser> {
    try {
      const [businessUser] = await db.insert(businessUsers).values({ userId, businessId, role }).returning();
      return businessUser;
    } catch (error) {
      console.error(`Error adding user ${userId} to business ${businessId}:`, error);
      throw new Error(`Failed to add business user due to a database error.`);
    }
  }

  async getBusinessUsers(businessId: string): Promise<BusinessUser[]> {
    try {
      return await db.select().from(businessUsers).where(eq(businessUsers.businessId, businessId));
    } catch (error) {
      console.error(`Error getting business users for business ${businessId}:`, error);
      throw new Error(`Failed to retrieve business users due to a database error.`);
    }
  }

  async getUserBusinesses(userId: string): Promise<Business[]> {
    try {
      const result = await db.select({ business: businesses })
        .from(businessUsers)
        .innerJoin(businesses, eq(businessUsers.businessId, businesses.id))
        .where(eq(businessUsers.userId, userId));
      return result.map(r => r.business);
    } catch (error) {
      console.error(`Error getting businesses for user ${userId}:`, error);
      throw new Error(`Failed to retrieve user businesses due to a database error.`);
    }
  }

  async getAllBusinesses(): Promise<Business[]> {
    try {
      return await db.select().from(businesses);
    } catch (error) {
      console.error("Error getting all businesses:", error);
      throw new Error("Failed to retrieve all businesses due to a database error.");
    }
  }

  async getBusinessesByLocation(lat: number, lng: number, radius: number): Promise<Business[]> {
    try {
      const boundingBox = geoLocationService.getBoundingBox(lat, lng, radius);

      return await db
        .select()
        .from(businesses)
        .where(
          and(
            eq(businesses.isActive, true),
            gte(businesses.latitude, boundingBox.minLat.toString()),
            lte(businesses.latitude, boundingBox.maxLat.toString()),
            gte(businesses.longitude, boundingBox.minLon.toString()),
            lte(businesses.longitude, boundingBox.maxLon.toString())
          )
        );
    } catch (error) {
      console.error(`Error getting businesses by location (lat: ${lat}, lng: ${lng}, radius: ${radius}):`, error);
      throw new Error(`Failed to retrieve businesses by location due to a database error.`);
    }
  }

  async updateBusiness(id: string, updates: Partial<Business>): Promise<Business> {
    try {
      const [business] = await db
        .update(businesses)
        .set({ ...updates, updatedAt: new Date() })
        .where(eq(businesses.id, id))
        .returning();
      return business;
    } catch (error) {
      console.error(`Error updating business with ID ${id}:`, error);
      throw new Error(`Failed to update business with ID ${id} due to a database error.`);
    }
  }

  async searchBusinesses(query: string, filters?: any): Promise<Business[]> {
    try {
      let queryBuilder = db.select().from(businesses);

      if (query) {
        queryBuilder = queryBuilder.where(or(
          ilike(businesses.businessName, `%${query}%`),
          ilike(businesses.description, `%${query}%`),
          ilike(businesses.address, `%${query}%`)
        ));
      }

      if (filters) {
        if (filters.businessType) {
          queryBuilder = queryBuilder.where(eq(businesses.businessType, filters.businessType));
        }
        if (filters.verificationStatus) {
          queryBuilder = queryBuilder.where(eq(businesses.verificationStatus, filters.verificationStatus));
        }
        if (filters.isActive !== undefined) {
          queryBuilder = queryBuilder.where(eq(businesses.isActive, filters.isActive));
        }
      }

      return await queryBuilder.orderBy(desc(businesses.createdAt));
    } catch (error) {
      console.error(`Error searching businesses with query '${query}':`, error);
      throw new Error(`Failed to search businesses due to a database error.`);
    }
  }



  async getActiveListingsByBusinessIds(businessIds: string[]): Promise<FoodListing[]> {
    try {
      if (businessIds.length === 0) {
        return [];
      }
      return await db
        .select()
        .from(foodListings)
        .where(
          and(
            inArray(foodListings.businessId, businessIds),
            eq(foodListings.status, "active")
          )
        );
    } catch (error) {
      console.error(`Error getting active listings by business IDs ${businessIds}:`, error);
      throw new Error(`Failed to retrieve active listings due to a database error.`);
    }
  }

      async searchFoodListings(filters: any, query?: string): Promise<FoodListing[]> {
        try {
          let queryBuilder = db
            .select()
            .from(foodListings)
            .where(eq(foodListings.status, "active"));
    
          if (query) {
            queryBuilder = queryBuilder.where(or(
              ilike(foodListings.title, `%${query}%`),
              ilike(foodListings.description, `%${query}%`)
            ));
          }
    
          if (filters.businessType) {
            queryBuilder = queryBuilder
              .innerJoin(businesses, eq(foodListings.businessId, businesses.id))
              .where(and(
                eq(foodListings.status, "active"),
                eq(businesses.businessType, filters.businessType)
              ));
          }
    
          if (filters.maxPrice) {
            queryBuilder = queryBuilder
              .where(and(
                eq(foodListings.status, "active"),
                lte(foodListings.discountedPrice, filters.maxPrice)
              ));
          }
    
          if (filters.expiringBefore) {
            queryBuilder = queryBuilder
              .where(and(
                eq(foodListings.status, "active"),
                lte(foodListings.pickupWindowEnd, filters.expiringBefore)
              ));
          }
    
          return await queryBuilder.orderBy(asc(foodListings.pickupWindowEnd));
        } catch (error) {
          console.error(`Error searching food listings with filters ${JSON.stringify(filters)} and query '${query}':`, error);
          throw new Error(`Failed to search food listings due to a database error.`);
        }
      }
  // Food listing operations
  async createFoodListing(listing: InsertFoodListing): Promise<FoodListing> {
    try {
      const [newListing] = await db.insert(foodListings).values(listing).returning();
      return newListing;
    } catch (error) {
      console.error("Error creating food listing:", error);
      throw new Error("Failed to create food listing due to a database error.");
    }
  }

  async getFoodListing(id: string): Promise<FoodListing | undefined> {
    try {
      const [listing] = await db.select().from(foodListings).where(eq(foodListings.id, id));
      return listing;
    } catch (error) {
      console.error(`Error getting food listing with ID ${id}:`, error);
      throw new Error(`Failed to retrieve food listing with ID ${id} due to a database error.`);
    }
  }

  async getFoodListingsByBusiness(businessId: string): Promise<FoodListing[]> {
    try {
      return await db.select().from(foodListings).where(eq(foodListings.businessId, businessId));
    } catch (error) {
      console.error(`Error getting food listings for business ${businessId}:`, error);
      throw new Error(`Failed to retrieve food listings for business ${businessId} due to a database error.`);
    }
  }

  async updateFoodListing(id: string, updates: Partial<FoodListing>): Promise<FoodListing> {
    try {
      const [listing] = await db
        .update(foodListings)
        .set({ ...updates, updatedAt: new Date() })
        .where(eq(foodListings.id, id))
        .returning();
      return listing;
    } catch (error) {
      console.error(`Error updating food listing with ID ${id}:`, error);
      throw new Error(`Failed to update food listing with ID ${id} due to a database error.`);
    }
  }

  async deleteFoodListing(id: string): Promise<boolean> {
    try {
      const result = await db.delete(foodListings).where(eq(foodListings.id, id));
      return result.rowCount! > 0;
    } catch (error) {
      console.error(`Error deleting food listing with ID ${id}:`, error);
      throw new Error(`Failed to delete food listing with ID ${id} due to a database error.`);
    }
  }

  // Order operations
  async createOrder(order: InsertOrder): Promise<Order> {
    try {
      const pickupCode = this.generatePickupCode();
      const [newOrder] = await db
        .insert(orders)
        .values({ ...order, pickupCode })
        .returning();
      return newOrder;
    } catch (error) {
      console.error("Error creating order:", error);
      throw new Error("Failed to create order due to a database error.");
    }
  }

  async getOrder(id: string): Promise<Order | undefined> {
    try {
      const [order] = await db.select().from(orders).where(eq(orders.id, id));
      return order;
    } catch (error) {
      console.error(`Error getting order with ID ${id}:`, error);
      throw new Error(`Failed to retrieve order with ID ${id} due to a database error.`);
    }
  }

  async getOrdersByUser(userId: string): Promise<Order[]> {
    try {
      return await db
        .select()
        .from(orders)
        .where(eq(orders.userId, userId))
        .orderBy(desc(orders.createdAt));
    } catch (error) {
      console.error(`Error getting orders for user ${userId}:`, error);
      throw new Error(`Failed to retrieve orders for user ${userId} due to a database error.`);
    }
  }

  async getOrdersByBusiness(businessId: string): Promise<Order[]> {
    try {
      return await db
        .select()
        .from(orders)
        .where(eq(orders.businessId, businessId))
        .orderBy(desc(orders.createdAt));
    } catch (error) {
      console.error(`Error getting orders for business ${businessId}:`, error);
      throw new Error(`Failed to retrieve orders for business ${businessId} due to a database error.`);
    }
  }

  async updateOrder(id: string, updates: Partial<Order>): Promise<Order> {
    try {
      const [order] = await db
        .update(orders)
        .set(updates)
        .where(eq(orders.id, id))
        .returning();
      return order;
    } catch (error) {
      console.error(`Error updating order with ID ${id}:`, error);
      throw new Error(`Failed to update order with ID ${id} due to a database error.`);
    }
  }

  async getOrderByPickupCode(code: string): Promise<Order | undefined> {
    try {
      const [order] = await db.select().from(orders).where(eq(orders.pickupCode, code));
      return order;
    } catch (error) {
      console.error(`Error getting order with pickup code ${code}:`, error);
      throw new Error(`Failed to retrieve order with pickup code ${code} due to a database error.`);
    }
  }

  // Order item operations
  async createOrderItems(items: Omit<OrderItem, "id">[]): Promise<OrderItem[]> {
    try {
      return await db.insert(orderItems).values(items).returning();
    } catch (error) {
      console.error("Error creating order items:", error);
      throw new Error("Failed to create order items due to a database error.");
    }
  }

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    try {
      return await db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, orderId));
    } catch (error) {
      console.error(`Error getting order items for order ${orderId}:`, error);
      throw new Error(`Failed to retrieve order items due to a database error.`);
    }
  }

  // Review operations
  async createReview(review: InsertReview): Promise<Review> {
    try {
      const [newReview] = await db.insert(reviews).values(review).returning();
      
      // Update business rating
      await this.updateBusinessRating(review.businessId);
      
      return newReview;
    } catch (error) {
      console.error("Error creating review:", error);
      throw new Error("Failed to create review due to a database error.");
    }
  }

  async getReviewsByBusiness(businessId: string): Promise<Review[]> {
    try {
      return await db
        .select()
        .from(reviews)
        .where(eq(reviews.businessId, businessId))
        .orderBy(desc(reviews.createdAt));
    } catch (error) {
      console.error(`Error getting reviews for business ${businessId}:`, error);
      throw new Error(`Failed to retrieve reviews for business ${businessId} due to a database error.`);
    }
  }

  async getReviewsByUser(userId: string): Promise<Review[]> {
    try {
      return await db
        .select()
        .from(reviews)
        .where(eq(reviews.userId, userId))
        .orderBy(desc(reviews.createdAt));
    } catch (error) {
      console.error(`Error getting reviews for user ${userId}:`, error);
      throw new Error(`Failed to retrieve reviews for user ${userId} due to a database error.`);
    }
  }

  async updateBusinessRating(businessId: string): Promise<void> {
    try {
      const result = await db
        .select({
          avgRating: sql<number>`avg((${reviews.ratingFood} + ${reviews.ratingService}) / 2)`,
          totalReviews: sql<number>`count(*)`,
        })
        .from(reviews)
        .where(eq(reviews.businessId, businessId));

      if (result[0]) {
        await db
          .update(businesses)
          .set({
            averageRating: result[0].avgRating?.toString() || "0",
            totalReviews: result[0].totalReviews || 0,
          })
          .where(eq(businesses.id, businessId));
      }
    } catch (error) {
      console.error(`Error updating business rating for business ${businessId}:`, error);
      throw new Error(`Failed to update business rating due to a database error.`);
    }
  }

  async getReview(id: string): Promise<Review | undefined> {
    try {
      const [review] = await db.select().from(reviews).where(eq(reviews.id, id));
      return review;
    } catch (error) {
      console.error(`Error getting review with ID ${id}:`, error);
      throw new Error(`Failed to retrieve review with ID ${id} due to a database error.`);
    }
  }

  async updateReview(id: string, updates: Partial<Review>): Promise<Review> {
    try {
      const [review] = await db
        .update(reviews)
        .set({ ...updates, updatedAt: new Date() })
        .where(eq(reviews.id, id))
        .returning();
      return review;
    } catch (error) {
      console.error(`Error updating review with ID ${id}:`, error);
      throw new Error(`Failed to update review with ID ${id} due to a database error.`);
    }
  }

  // Wallet operations
  async getWalletBalance(userId: string): Promise<number> {
    try {
      const user = await this.getUser(userId);
      return parseFloat(user?.walletBalance || "0");
    } catch (error) {
      console.error(`Error getting wallet balance for user ${userId}:`, error);
      throw new Error(`Failed to retrieve wallet balance for user ${userId} due to a database error.`);
    }
  }

  async createWalletTransaction(transaction: Omit<WalletTransaction, "id">): Promise<WalletTransaction> {
    try {
      const [newTransaction] = await db.insert(walletTransactions).values(transaction).returning();
      return newTransaction;
    } catch (error) {
      console.error("Error creating wallet transaction:", error);
      throw new Error("Failed to create wallet transaction due to a database error.");
    }
  }

  async getWalletTransactions(userId: string): Promise<WalletTransaction[]> {
    try {
      return await db
        .select()
        .from(walletTransactions)
        .where(eq(walletTransactions.userId, userId))
        .orderBy(desc(walletTransactions.createdAt));
    } catch (error) {
      console.error(`Error getting wallet transactions for user ${userId}:`, error);
      throw new Error(`Failed to retrieve wallet transactions for user ${userId} due to a database error.`);
    }
  }

  async updateWalletBalance(userId: string, amount: number): Promise<User> {
    try {
      const [user] = await db
        .update(users)
        .set({
          walletBalance: sql`${users.walletBalance} + ${amount}`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning();
      return user;
    } catch (error) {
      console.error(`Error updating wallet balance for user ${userId}:`, error);
      throw new Error(`Failed to update wallet balance for user ${userId} due to a database error.`);
    }
  }

  // Points operations
  async addPoints(userId: string, points: number, reason: string, orderId?: string): Promise<PointsHistory> {
    try {
      const [pointsEntry] = await db.insert(pointsHistory).values({
        userId,
        pointsChange: points,
        reason,
        orderId,
      }).returning();

      // Update user points balance
      await db
        .update(users)
        .set({
          pointsBalance: sql`${users.pointsBalance} + ${points}`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));

      return pointsEntry;
    } catch (error) {
      console.error(`Error adding points for user ${userId}:`, error);
      throw new Error(`Failed to add points for user ${userId} due to a database error.`);
    }
  }

  async getPointsHistory(userId: string): Promise<PointsHistory[]> {
    try {
      return await db
        .select()
        .from(pointsHistory)
        .where(eq(pointsHistory.userId, userId))
        .orderBy(desc(pointsHistory.createdAt));
    } catch (error) {
      console.error(`Error getting points history for user ${userId}:`, error);
      throw new Error(`Failed to retrieve points history for user ${userId} due to a database error.`);
    }
  }

  // Password reset operations
  async createPasswordResetToken(email: string, token: string, expiresAt: Date): Promise<void> {
    try {
      await db.insert(passwordResets).values({ email, token, expiresAt }).onConflictDoUpdate({
        target: passwordResets.email,
        set: { token, expiresAt },
      });
    } catch (error) {
      console.error(`Error creating password reset token for email ${email}:`, error);
      throw new Error(`Failed to create password reset token due to a database error.`);
    }
  }

  async getPasswordResetToken(token: string): Promise<typeof passwordResets.$inferSelect | undefined> {
    try {
      const [resetToken] = await db.select().from(passwordResets).where(eq(passwordResets.token, token));
      return resetToken;
    } catch (error) {
      console.error(`Error getting password reset token ${token}:`, error);
      throw new Error(`Failed to retrieve password reset token due to a database error.`);
    }
  }

  async deletePasswordResetToken(token: string): Promise<void> {
    try {
      await db.delete(passwordResets).where(eq(passwordResets.token, token));
    } catch (error) {
      console.error(`Error deleting password reset token ${token}:`, error);
      throw new Error(`Failed to delete password reset token due to a database error.`);
    }
  }

  // Favorites operations
  async addFavorite(userId: string, entityId: string, type: "business" | "listing"): Promise<UserFavorite> {
    try {
      const [favorite] = await db.insert(userFavorites).values({
        userId,
        businessId: type === "business" ? entityId : null,
        listingId: type === "listing" ? entityId : null,
        type,
      }).returning();
      return favorite;
    } catch (error) {
      console.error(`Error adding favorite for user ${userId}, entity ${entityId}, type ${type}:`, error);
      throw new Error(`Failed to add favorite due to a database error.`);
    }
  }

  async removeFavorite(userId: string, entityId: string, type: "business" | "listing"): Promise<boolean> {
    try {
      const result = await db
        .delete(userFavorites)
        .where(
          and(
            eq(userFavorites.userId, userId),
            eq(userFavorites.type, type),
            type === "business" 
              ? eq(userFavorites.businessId, entityId)
              : eq(userFavorites.listingId, entityId)
          )
        );
      return result.rowCount! > 0;
    } catch (error) {
      console.error(`Error removing favorite for user ${userId}, entity ${entityId}, type ${type}:`, error);
      throw new Error(`Failed to remove favorite due to a database error.`);
    }
  }

  async getUserFavorites(userId: string, type?: "business" | "listing"): Promise<UserFavorite[]> {
    try {
      let queryBuilder = db
        .select()
        .from(userFavorites)
        .where(eq(userFavorites.userId, userId));

      if (type) {
        queryBuilder = db
          .select()
          .from(userFavorites)
          .where(and(
            eq(userFavorites.userId, userId),
            eq(userFavorites.type, type)
          ));
      }

      return await queryBuilder.orderBy(desc(userFavorites.createdAt));
    } catch (error) {
      console.error(`Error getting user favorites for user ${userId}, type ${type}:`, error);
      throw new Error(`Failed to retrieve user favorites due to a database error.`);
    }
  }

  // Message operations
  async createMessage(message: InsertMessage): Promise<Message> {
    try {
      const [newMessage] = await db.insert(messages).values(message).returning();
      return newMessage;
    } catch (error) {
      console.error("Error creating message:", error);
      throw new Error("Failed to create message due to a database error.");
    }
  }

  async getMessages(userId: string, businessId?: string): Promise<Message[]> {
    try {
      let queryBuilder = db
        .select()
        .from(messages)
        .where(
          and(
            eq(messages.senderId, userId),
            businessId ? eq(messages.businessId, businessId) : sql`true`
          )
        );

      return await queryBuilder.orderBy(desc(messages.createdAt));
    } catch (error) {
      console.error(`Error getting messages for user ${userId} and business ${businessId}:`, error);
      throw new Error(`Failed to retrieve messages due to a database error.`);
    }
  }

  async markMessageAsRead(messageId: string): Promise<Message> {
    try {
      const [message] = await db
        .update(messages)
        .set({ isRead: true, readAt: new Date() })
        .where(eq(messages.id, messageId))
        .returning();
      return message;
    } catch (error) {
      console.error(`Error marking message ${messageId} as read:`, error);
      throw new Error(`Failed to mark message as read due to a database error.`);
    }
  }

  async deleteMessage(id: string): Promise<boolean> {
    try {
      const result = await db.delete(messages).where(eq(messages.id, id));
      return result.rowCount! > 0;
    } catch (error) {
      console.error(`Error deleting message with ID ${id}:`, error);
      throw new Error(`Failed to delete message with ID ${id} due to a database error.`);
    }
  }

  async getMessage(id: string): Promise<Message | undefined> {
    try {
      const [message] = await db.select().from(messages).where(eq(messages.id, id));
      return message;
    } catch (error) {
      console.error(`Error getting message with ID ${id}:`, error);
      throw new Error(`Failed to retrieve message with ID ${id} due to a database error.`);
    }
  }

  async getConversation(userId: string, otherUserId: string): Promise<Message[]> {
    try {
      return await db.select().from(messages).where(
        or(
          and(eq(messages.senderId, userId), eq(messages.receiverId, otherUserId)),
          and(eq(messages.senderId, otherUserId), eq(messages.receiverId, userId))
        )
      ).orderBy(asc(messages.createdAt));
    } catch (error) {
      console.error(`Error getting conversation between user ${userId} and ${otherUserId}:`, error);
      throw new Error(`Failed to retrieve conversation due to a database error.`);
    }
  }

  async getBusinessConversation(userId: string, businessId: string): Promise<Message[]> {
    try {
      return await db.select().from(messages).where(
        and(
          eq(messages.businessId, businessId),
          or(eq(messages.senderId, userId), eq(messages.receiverId, userId))
        )
      ).orderBy(asc(messages.createdAt));
    } catch (error) {
      console.error(`Error getting business conversation for user ${userId} and business ${businessId}:`, error);
      throw new Error(`Failed to retrieve business conversation due to a database error.`);
    }
  }

  // Notification operations
  async createNotification(notification: InsertNotification): Promise<Notification> {
    try {
      const [newNotification] = await db.insert(notifications).values(notification).returning();
      return newNotification;
    } catch (error) {
      console.error("Error creating notification:", error);
      throw new Error("Failed to create notification due to a database error.");
    }
  }

  async getUserNotifications(userId: string): Promise<Notification[]> {
    try {
      return await db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, userId))
        .orderBy(desc(notifications.createdAt));
    } catch (error) {
      console.error(`Error getting notifications for user ${userId}:`, error);
      throw new Error(`Failed to retrieve user notifications due to a database error.`);
    }
  }

  async markNotificationAsRead(notificationId: string): Promise<Notification> {
    try {
      const [notification] = await db
        .update(notifications)
        .set({ isRead: true, readAt: new Date() })
        .where(eq(notifications.id, notificationId))
        .returning();
      return notification;
    } catch (error) {
      console.error(`Error marking notification ${notificationId} as read:`, error);
      throw new Error(`Failed to mark notification as read due to a database error.`);
    }
  }

  async markAllNotificationsAsRead(userId: string): Promise<void> {
    try {
      await db
        .update(notifications)
        .set({ isRead: true, readAt: new Date() })
        .where(and(
          eq(notifications.userId, userId),
          eq(notifications.isRead, false)
        ));
    } catch (error) {
      console.error(`Error marking all notifications as read for user ${userId}:`, error);
      throw new Error(`Failed to mark all notifications as read due to a database error.`);
    }
  }

  async getNotification(id: string): Promise<Notification | undefined> {
    try {
      const [notification] = await db.select().from(notifications).where(eq(notifications.id, id));
      return notification;
    } catch (error) {
      console.error(`Error getting notification with ID ${id}:`, error);
      throw new Error(`Failed to retrieve notification with ID ${id} due to a database error.`);
    }
  }

  async deleteNotification(id: string): Promise<boolean> {
    try {
      const result = await db.delete(notifications).where(eq(notifications.id, id));
      return result.rowCount! > 0;
    } catch (error) {
      console.error(`Error deleting notification with ID ${id}:`, error);
      throw new Error(`Failed to delete notification with ID ${id} due to a database error.`);
    }
  }

  // Report operations
  async createReport(report: { reporterId?: string; entityType: "business" | "listing" | "user" | "review"; entityId: string; reason: string; description?: string; evidence?: any; }): Promise<typeof reports.$inferSelect> {
    try {
      const [newReport] = await db.insert(reports).values(report).returning();
      return newReport;
    } catch (error) {
      console.error("Error creating report:", error);
      throw new Error("Failed to create report due to a database error.");
    }
  }

  // Dietary tags
  async getDietaryTags(): Promise<DietaryTag[]> {
    try {
      return await db.select().from(dietaryTags).orderBy(asc(dietaryTags.tagName));
    } catch (error) {
      console.error("Error getting dietary tags:", error);
      throw new Error("Failed to retrieve dietary tags due to a database error.");
    }
  }

  async addListingDietaryTags(listingId: string, tagIds: string[]): Promise<void> {
    try {
      const values = tagIds.map(tagId => ({ listingId, tagId }));
      await db.insert(listingDietaryTags).values(values).execute();
    } catch (error) {
      console.error(`Error adding dietary tags for listing ${listingId}:`, error);
      throw new Error(`Failed to add listing dietary tags due to a database error.`);
    }
  }

  // Staff invitation operations
  async createStaffInvitation(businessId: string, email: string, role: "manager" | "staff", token: string, expiresAt: Date): Promise<typeof staffInvitations.$inferSelect> {
    try {
      const [invitation] = await db.insert(staffInvitations).values({ businessId, email, role, token, expiresAt }).returning();
      return invitation;
    } catch (error) {
      console.error(`Error creating staff invitation for business ${businessId}, email ${email}:`, error);
      throw new Error(`Failed to create staff invitation due to a database error.`);
    }
  }

  async getStaffInvitation(token: string): Promise<typeof staffInvitations.$inferSelect | undefined> {
    try {
      const [invitation] = await db.select().from(staffInvitations).where(eq(staffInvitations.token, token));
      return invitation;
    } catch (error) {
      console.error(`Error getting staff invitation with token ${token}:`, error);
      throw new Error(`Failed to retrieve staff invitation due to a database error.`);
    }
  }

  async deleteStaffInvitation(token: string): Promise<void> {
    try {
      await db.delete(staffInvitations).where(eq(staffInvitations.token, token));
    } catch (error) {
      console.error(`Error deleting staff invitation with token ${token}:`, error);
      throw new Error(`Failed to delete staff invitation due to a database error.`);
    }
  }

  // Missing methods implementation
  async getUserByReferralCode(code: string): Promise<User | undefined> {
    try {
      const [user] = await db.select().from(users).where(eq(users.referralCode, code));
      return user;
    } catch (error) {
      console.error(`Error getting user by referral code ${code}:`, error);
      throw new Error(`Failed to retrieve user by referral code due to a database error.`);
    }
  }



  async getReferral(referrerId: string, referredId: string): Promise<typeof referrals.$inferSelect | undefined> {
    try {
      const [referral] = await db.select().from(referrals)
        .where(and(
          eq(referrals.referrerId, referrerId),
          eq(referrals.referredId, referredId)
        ));
      return referral;
    } catch (error) {
      console.error(`Error getting referral for referrer ${referrerId}, referred ${referredId}:`, error);
      throw new Error(`Failed to retrieve referral due to a database error.`);
    }
  }

  async getReferralsByUser(userId: string): Promise<typeof referrals.$inferSelect[]> {
    try {
      return await db.select().from(referrals)
        .where(eq(referrals.referrerId, userId))
        .orderBy(desc(referrals.createdAt));
    } catch (error) {
      console.error(`Error getting referrals for user ${userId}:`, error);
      throw new Error(`Failed to retrieve referrals due to a database error.`);
    }
  }

  async getBusinessAnalytics(businessId: string, startDate?: Date, endDate?: Date): Promise<any[]> {
    try {
      let query = db.select().from(businessAnalytics).where(eq(businessAnalytics.businessId, businessId));
      
      if (startDate) {
        query = query.where(gte(businessAnalytics.date, startDate));
      }
      if (endDate) {
        query = query.where(lte(businessAnalytics.date, endDate));
      }
      
      return await query.orderBy(desc(businessAnalytics.date));
    } catch (error) {
      console.error(`Error getting business analytics for business ${businessId}:`, error);
      throw new Error(`Failed to retrieve business analytics due to a database error.`);
    }
  }

  async getUserImpactStats(userId: string): Promise<any> {
    try {
      const user = await this.getUser(userId);
      return {
        totalMealsRescued: user?.totalMealsRescued || 0,
        co2Saved: 0, // Calculate from orders
        pointsEarned: user?.pointsBalance || 0
      };
    } catch (error) {
      console.error(`Error getting user impact stats for user ${userId}:`, error);
      throw new Error(`Failed to retrieve user impact stats due to a database error.`);
    }
  }

  async getGlobalImpactStats(): Promise<any> {
    try {
      const totalMealsRescuedResult = await db.select({
        sum: sql<number>`sum(${users.totalMealsRescued})`,
      }).from(users);

      const totalMoneySavedResult = await db.select({
        sum: sql<number>`sum(${orders.totalAmount})`,
      }).from(orders);

      const totalBusinessesResult = await db.select({
        count: sql<number>`count(*)`, 
      }).from(businesses);

      const totalUsersResult = await db.select({
        count: sql<number>`count(*)`, 
      }).from(users);

      return {
        totalMealsRescued: totalMealsRescuedResult[0].sum || 0,
        totalMoneySaved: totalMoneySavedResult[0].sum || "0",
        totalBusinesses: totalBusinessesResult[0].count || 0,
        totalUsers: totalUsersResult[0].count || 0,
      };
    } catch (error) {
      console.error("Error getting global impact stats:", error);
      throw new Error("Failed to retrieve global impact stats due to a database error.");
    }
  }

  // Helper methods
  private generatePickupCode(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  // Password reset operations
  async createPasswordReset(data: { email: string; token: string; expiresAt: Date }) {
    try {
      const [reset] = await db.insert(passwordResets).values(data).returning();
      return reset;
    } catch (error) {
      console.error(`Error creating password reset for email ${data.email}:`, error);
      throw new Error(`Failed to create password reset due to a database error.`);
    }
  }

  async getPasswordReset(token: string) {
    try {
      const [reset] = await db.select().from(passwordResets).where(eq(passwordResets.token, token));
      return reset;
    } catch (error) {
      console.error(`Error getting password reset with token ${token}:`, error);
      throw new Error(`Failed to retrieve password reset due to a database error.`);
    }
  }

  async deletePasswordReset(token: string) {
    try {
      await db.delete(passwordResets).where(eq(passwordResets.token, token));
    } catch (error) {
      console.error(`Error deleting password reset with token ${token}:`, error);
      throw new Error(`Failed to delete password reset due to a database error.`);
    }
  }

  async updateUserPassword(email: string, hashedPassword: string) {
    try {
      const [user] = await db
        .update(users)
        .set({ password: hashedPassword, updatedAt: new Date() })
        .where(eq(users.email, email))
        .returning();
      return user;
    } catch (error) {
      console.error(`Error updating password for user with email ${email}:`, error);
      throw new Error(`Failed to update user password due to a database error.`);
    }
  }
}

export const storage = new DatabaseStorage();