-- Apply only after review/backup on the intended database, via a direct connection.
-- Run each statement separately in autocommit; CREATE INDEX CONCURRENTLY
-- cannot run inside an explicit transaction. Check pg_index.indisvalid after
-- each statement; IF NOT EXISTS does not repair an invalid interrupted index.
-- No table rewrites or data changes are intended. Benchmark before/after.
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Message_senderId_receiverId_createdAt_id_idx" ON "Message" ("senderId", "receiverId", "createdAt", "id");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Message_receiverId_isRead_senderId_idx" ON "Message" ("receiverId", "isRead", "senderId");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Notification_userId_createdAt_id_idx" ON "Notification" ("userId", "createdAt", "id");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Notification_userId_isRead_idx" ON "Notification" ("userId", "isRead");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Product_campusId_status_createdAt_id_idx" ON "Product" ("campusId", "status", "createdAt", "id");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Product_campusId_status_listingType_createdAt_id_idx" ON "Product" ("campusId", "status", "listingType", "createdAt", "id");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Product_campusId_status_views_createdAt_id_idx" ON "Product" ("campusId", "status", "views", "createdAt", "id");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Wishlist_productId_idx" ON "Wishlist" ("productId");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "UserActivity_userId_type_createdAt_idx" ON "UserActivity" ("userId", "type", "createdAt");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "UserActivity_userId_type_entityId_createdAt_idx" ON "UserActivity" ("userId", "type", "entityId", "createdAt");
CREATE INDEX CONCURRENTLY IF NOT EXISTS "Subscription_status_expiryDate_idx" ON "Subscription" ("status", "expiryDate");
