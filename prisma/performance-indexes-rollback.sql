-- Review dependencies first; run each statement separately in autocommit.
DROP INDEX CONCURRENTLY IF EXISTS "Message_senderId_receiverId_createdAt_id_idx";
DROP INDEX CONCURRENTLY IF EXISTS "Message_receiverId_isRead_senderId_idx";
DROP INDEX CONCURRENTLY IF EXISTS "Notification_userId_createdAt_id_idx";
DROP INDEX CONCURRENTLY IF EXISTS "Notification_userId_isRead_idx";
DROP INDEX CONCURRENTLY IF EXISTS "Product_campusId_status_createdAt_id_idx";
DROP INDEX CONCURRENTLY IF EXISTS "Product_campusId_status_listingType_createdAt_id_idx";
DROP INDEX CONCURRENTLY IF EXISTS "Product_campusId_status_views_createdAt_id_idx";
DROP INDEX CONCURRENTLY IF EXISTS "Wishlist_productId_idx";
DROP INDEX CONCURRENTLY IF EXISTS "UserActivity_userId_type_createdAt_idx";
DROP INDEX CONCURRENTLY IF EXISTS "UserActivity_userId_type_entityId_createdAt_idx";
DROP INDEX CONCURRENTLY IF EXISTS "Subscription_status_expiryDate_idx";
