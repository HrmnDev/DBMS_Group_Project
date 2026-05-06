-- ============================================================
-- Multi-Seller Shopping Cart — Seed Data
-- ============================================================
USE shopping_cart;

-- ============================================================
-- USERS (passwords are bcrypt of 'Password@123')
-- ============================================================
INSERT INTO users (email, password_hash, full_name, role, status) VALUES
('admin@shopmart.com',  '$2a$10$kfnmeqb4yykFZKZ5fR4w/Oltw1B0ZocL46abi0FA356M9I/T9F8UK', 'Admin User',      'admin',  'active'),
('rahul@techmart.com',  '$2a$10$kfnmeqb4yykFZKZ5fR4w/Oltw1B0ZocL46abi0FA356M9I/T9F8UK', 'Rahul Mehta',     'seller', 'active'),
('priya@fashionhub.com','$2a$10$kfnmeqb4yykFZKZ5fR4w/Oltw1B0ZocL46abi0FA356M9I/T9F8UK', 'Priya Sharma',    'seller', 'active'),
('arjun@sportzone.com', '$2a$10$kfnmeqb4yykFZKZ5fR4w/Oltw1B0ZocL46abi0FA356M9I/T9F8UK', 'Arjun Patel',     'seller', 'active'),
('ananya@gmail.com',    '$2a$10$kfnmeqb4yykFZKZ5fR4w/Oltw1B0ZocL46abi0FA356M9I/T9F8UK', 'Ananya Krishnan', 'buyer',  'active'),
('deepak@gmail.com',    '$2a$10$kfnmeqb4yykFZKZ5fR4w/Oltw1B0ZocL46abi0FA356M9I/T9F8UK', 'Deepak Singh',    'buyer',  'active'),
('meera@gmail.com',     '$2a$10$kfnmeqb4yykFZKZ5fR4w/Oltw1B0ZocL46abi0FA356M9I/T9F8UK', 'Meera Nair',      'buyer',  'active');

-- ============================================================
-- SELLER PROFILES
-- ============================================================
INSERT INTO seller_profiles (seller_id, business_name, tagline, bank_account, bank_ifsc, approved_at) VALUES
(2, 'TechMart Electronics', 'Best gadgets at best prices', '123456789012', 'HDFC0001234', NOW()),
(3, 'Fashion Hub India',    'Trending fashion for everyone', '987654321098', 'ICIC0005678', NOW()),
(4, 'SportZone Pro',        'Gear up for greatness',         '112233445566', 'SBIN0009012', NOW());

-- ============================================================
-- ADDRESSES
-- ============================================================
INSERT INTO addresses (user_id, label, full_name, phone, address_line1, city, state, pincode, is_default) VALUES
(5, 'Home', 'Ananya Krishnan', '9876543210', '12, MG Road, Koramangala', 'Bengaluru', 'Karnataka', '560034', 1),
(6, 'Home', 'Deepak Singh',    '9865432100', '45, Sector 18, Noida',     'Noida',     'Uttar Pradesh', '201301', 1),
(7, 'Home', 'Meera Nair',      '9854321000', '8, Anna Nagar',            'Chennai',   'Tamil Nadu', '600040', 1);

-- ============================================================
-- CATEGORIES & SUBCATEGORIES
-- ============================================================
INSERT INTO categories (name, slug, description) VALUES
('Electronics',   'electronics',  'Gadgets, devices and accessories'),
('Fashion',       'fashion',      'Clothing, footwear and accessories'),
('Sports',        'sports',       'Sports equipment and fitness gear');

INSERT INTO subcategories (category_id, name, slug) VALUES
(1, 'Mobile Phones',    'mobile-phones'),
(1, 'Laptops',          'laptops'),
(1, 'Headphones',       'headphones'),
(2, 'Men Clothing',     'men-clothing'),
(2, 'Women Clothing',   'women-clothing'),
(3, 'Running',          'running'),
(3, 'Fitness Equipment','fitness-equipment');

-- ============================================================
-- COMMISSION RATES
-- ============================================================
INSERT INTO commission_rates (category_id, rate_percentage) VALUES
(1, 8.00),
(2, 12.00),
(3, 10.00);

-- ============================================================
-- PRODUCTS
-- ============================================================
INSERT INTO products (seller_id, subcategory_id, title, description, base_price, compare_price, status) VALUES
-- TechMart Electronics (seller_id=2)
(2, 1, 'Samsung Galaxy S24 Ultra', 'Latest Samsung flagship with 200MP camera, S-Pen, AI features.', 124999, 134999, 'active'),
(2, 2, 'Apple MacBook Air M3',     'Ultra-thin laptop with Apple M3 chip, 15-inch Retina display.', 114900, 124900, 'active'),
(2, 3, 'Sony WH-1000XM5',          'Industry-leading noise cancelling wireless headphones.', 24990, 29990, 'active'),
-- Fashion Hub India (seller_id=3)
(3, 4, 'Classic Oxford Formal Shirt', 'Premium cotton formal shirt for men. Wrinkle-resistant fabric.', 1299, 2499, 'active'),
(3, 5, 'Floral Wrap Dress',           'Elegant floral print wrap dress for women. Soft chiffon.', 1599, 2999, 'active'),
-- SportZone Pro (seller_id=4)
(4, 6, 'Nike Air Zoom Pegasus 41',  'Responsive cushioning running shoe for everyday training.', 10995, 12995, 'active'),
(4, 7, 'PowerFlex Adjustable Dumbbell Set', '2.5kg to 25kg fully adjustable dumbbell pair. Quick-lock.', 8999, 11999, 'active');

-- ============================================================
-- PRODUCT VARIANTS
-- ============================================================
INSERT INTO product_variants (product_id, sku, attributes, price, stock_qty) VALUES
-- Galaxy S24 Ultra
(1, 'SAM-S24U-256-TIT', '{"storage":"256GB","color":"Titanium Black"}', 124999, 25),
(1, 'SAM-S24U-512-TIT', '{"storage":"512GB","color":"Titanium Black"}', 139999, 10),
-- MacBook Air M3
(2, 'APPLE-MBA-M3-8-256',  '{"ram":"8GB","storage":"256GB","color":"Midnight"}',  114900, 15),
(2, 'APPLE-MBA-M3-16-512', '{"ram":"16GB","storage":"512GB","color":"Silver"}',   134900, 8),
-- Sony WH-1000XM5
(3, 'SONY-WH1000XM5-BLK', '{"color":"Black"}', 24990, 40),
(3, 'SONY-WH1000XM5-SLV', '{"color":"Silver"}', 24990, 20),
-- Formal Shirt
(4, 'FASH-SHIRT-S-WHT', '{"size":"S","color":"White"}', 1299, 50),
(4, 'FASH-SHIRT-M-WHT', '{"size":"M","color":"White"}', 1299, 75),
(4, 'FASH-SHIRT-L-WHT', '{"size":"L","color":"White"}', 1299, 60),
-- Floral Wrap Dress
(5, 'FASH-DRESS-S-FLR', '{"size":"S","color":"Floral Blue"}', 1599, 30),
(5, 'FASH-DRESS-M-FLR', '{"size":"M","color":"Floral Blue"}', 1599, 45),
-- Nike Running Shoes
(6, 'NIKE-PEG41-8-BLK', '{"size":"UK 8","color":"Black"}', 10995, 20),
(6, 'NIKE-PEG41-9-BLK', '{"size":"UK 9","color":"Black"}', 10995, 18),
(6, 'NIKE-PEG41-10-BLK','{"size":"UK 10","color":"Black"}', 10995, 12),
-- Dumbbell Set
(7, 'SPRT-DUMB-SET',    '{}',                                8999, 35);

-- ============================================================
-- PRODUCT IMAGES
-- ============================================================
INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES
(1, 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=600', 1, 0),
(2, 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600', 1, 0),
(3, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600', 1, 0),
(4, 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=600', 1, 0),
(5, 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=600', 1, 0),
(6, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600', 1, 0),
(7, 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600', 1, 0);

-- ============================================================
-- COUPONS
-- ============================================================
INSERT INTO coupons (code, discount_type, discount_value, min_order_value, max_discount, usage_limit, valid_until, is_active, created_by) VALUES
('WELCOME10', 'percentage', 10.00, 500,   500,   100, DATE_ADD(NOW(), INTERVAL 30 DAY), 1, 1),
('FLAT200',   'fixed',      200.00, 1000, NULL,  50,  DATE_ADD(NOW(), INTERVAL 15 DAY), 1, 1),
('TECHSAVE5', 'percentage', 5.00,  5000,  2000,  200, DATE_ADD(NOW(), INTERVAL 60 DAY), 1, 1);

-- Done
SELECT 'Seed data inserted successfully.' AS status;
