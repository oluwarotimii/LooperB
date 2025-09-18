-- rls_setup.sql
-- This script enables Row-Level Security (RLS) for the Looper backend.
--
-- IMPORTANT:
-- This script assumes you have a way to set the current user's ID for each
-- transaction. The policies rely on a session variable `app.current_user_id`.
--
-- In your application middleware, you MUST run:
-- SET LOCAL app.current_user_id = '<the-current-user-id>';
-- before any query that should be subject to RLS.

-- -----------------------------------------
-- Helper Function & Admin Role
-- -----------------------------------------

-- Create a function to safely get the current user's ID.
-- It returns NULL if the setting is not available.
CREATE OR REPLACE FUNCTION auth.current_user_id()
RETURNS VARCHAR AS $$
BEGIN
  RETURN current_setting('app.current_user_id', true);
EXCEPTION
  WHEN UNDEFINED_OBJECT THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create a function to check if the current user is an admin.
-- This allows admins to bypass most restrictions.
CREATE OR REPLACE FUNCTION auth.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users
    WHERE id = auth.current_user_id() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql;


-- -----------------------------------------
-- Table: users
-- Policy: Users can see and manage their own profile. Admins can see all.
-- -----------------------------------------
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY select_own_user ON users
  FOR SELECT
  USING (id = auth.current_user_id() OR auth.is_admin());

CREATE POLICY update_own_user ON users
  FOR UPDATE
  USING (id = auth.current_user_id() OR auth.is_admin());

-- Generally, users should not be able to delete their own accounts directly
-- to maintain data integrity (e.g., order history). This should be a
-- handled by a special process (e.g., an admin or a scheduled job).
-- We will only allow admins to delete for now.
CREATE POLICY delete_user_admin_only ON users
  FOR DELETE
  USING (auth.is_admin());


-- -----------------------------------------
-- Table: businesses
-- Policy: Anyone can view businesses. Only associated users can update.
-- -----------------------------------------
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;

-- Allow public read access to all businesses.
CREATE POLICY select_businesses_public ON businesses
  FOR SELECT
  USING (true);

-- Allow business owners/managers/staff to update their own business.
CREATE POLICY update_own_business ON businesses
  FOR UPDATE
  USING (
    auth.is_admin() OR
    id IN (
      SELECT businessId FROM business_users WHERE userId = auth.current_user_id()
    )
  );

-- Allow any authenticated user to create a business.
-- The link to the user is created in the `business_users` table.
CREATE POLICY insert_business_authenticated ON businesses
  FOR INSERT
  WITH CHECK (auth.current_user_id() IS NOT NULL);

-- Only allow the 'owner' of a business to delete it.
CREATE POLICY delete_own_business ON businesses
  FOR DELETE
  USING (
    auth.is_admin() OR
    id IN (
      SELECT businessId FROM business_users
      WHERE userId = auth.current_user_id() AND role = 'owner'
    )
  );


-- -----------------------------------------
-- Table: business_users (Staff Management)
-- Policy: Users see their own association. Managers/owners see all staff.
-- -----------------------------------------
ALTER TABLE business_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY select_business_users ON business_users
  FOR SELECT
  USING (
    auth.is_admin() OR
    userId = auth.current_user_id() OR
    businessId IN (
      SELECT businessId FROM business_users
      WHERE userId = auth.current_user_id() AND role IN ('owner', 'manager')
    )
  );

-- Owners/managers can add/remove staff from their business.
CREATE POLICY manage_business_users ON business_users
  FOR ALL
  USING (
    auth.is_admin() OR
    businessId IN (
      SELECT businessId FROM business_users
      WHERE userId = auth.current_user_id() AND role IN ('owner', 'manager')
    )
  );


-- -----------------------------------------
-- Table: food_listings
-- Policy: Public can read. Business users can manage their own listings.
-- -----------------------------------------
ALTER TABLE food_listings ENABLE ROW LEVEL SECURITY;

-- Allow public read access to all active listings.
CREATE POLICY select_food_listings_public ON food_listings
  FOR SELECT
  USING (status = 'active');

-- Allow business users to manage listings for their business.
CREATE POLICY manage_own_food_listings ON food_listings
  FOR ALL
  USING (
    auth.is_admin() OR
    businessId IN (
      SELECT businessId FROM business_users WHERE userId = auth.current_user_id()
    )
  );


-- -----------------------------------------
-- Table: orders
-- Policy: Users see their own orders. Business users see their business's orders.
-- -----------------------------------------
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY manage_orders ON orders
  FOR ALL
  USING (
    auth.is_admin() OR
    userId = auth.current_user_id() OR
    businessId IN (
      SELECT businessId FROM business_users WHERE userId = auth.current_user_id()
    )
  );


-- -----------------------------------------
-- Table: reviews
-- Policy: Public can read. Users can create/manage their own reviews.
--         Businesses can respond.
-- -----------------------------------------
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Allow public read access to all reviews.
CREATE POLICY select_reviews_public ON reviews
  FOR SELECT
  USING (true);

-- Users can create reviews for their orders.
CREATE POLICY insert_own_review ON reviews
  FOR INSERT
  WITH CHECK (userId = auth.current_user_id());

-- Users can update their own comments. Businesses can update their response.
CREATE POLICY update_own_review_or_response ON reviews
  FOR UPDATE
  USING (
    auth.is_admin() OR
    userId = auth.current_user_id() OR
    businessId IN (
      SELECT businessId FROM business_users WHERE userId = auth.current_user_id()
    )
  );

-- Users can delete their own reviews.
CREATE POLICY delete_own_review ON reviews
  FOR DELETE
  USING (auth.is_admin() OR userId = auth.current_user_id());


-- -----------------------------------------
-- Table: notifications
-- Policy: Users can only see their own notifications.
-- -----------------------------------------
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY manage_own_notifications ON notifications
  FOR ALL
  USING (auth.is_admin() OR userId = auth.current_user_id());


-- -----------------------------------------
-- Table: wallet_transactions
-- Policy: Users can only see their own wallet transactions.
-- -----------------------------------------
ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY manage_own_wallet_transactions ON wallet_transactions
  FOR ALL
  USING (auth.is_admin() OR userId = auth.current_user_id());
