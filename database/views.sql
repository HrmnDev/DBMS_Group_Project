-- ============================================================
-- Multi-Seller Shopping Cart — Views
-- ============================================================
USE shopping_cart;

-- ============================================================
-- V1: Seller Revenue Dashboard
-- ============================================================
CREATE VIEW vw_seller_revenue AS
SELECT
    u.id                             AS seller_id,
    u.full_name                      AS seller_name,
    sp.business_name,
    COUNT(DISTINCT so.id)            AS total_sub_orders,
    SUM(sl.gross_amount)             AS total_gross_sales,
    SUM(sl.commission_amt)           AS total_commission,
    SUM(sl.net_amount)               AS total_net_earnings,
    SUM(CASE WHEN sl.payout_id IS NULL THEN sl.net_amount ELSE 0 END)
                                     AS pending_payout
FROM users u
JOIN seller_profiles sp ON sp.seller_id = u.id
JOIN sub_orders so      ON so.seller_id = u.id AND so.status = 'delivered'
JOIN seller_ledger sl   ON sl.sub_order_id = so.id
GROUP BY u.id, u.full_name, sp.business_name;

-- ============================================================
-- V2: Product Listing with Seller & Category Info
-- ============================================================
CREATE VIEW vw_product_listing AS
SELECT
    p.id,
    p.title,
    p.base_price,
    p.compare_price,
    p.avg_rating,
    p.review_count,
    p.status,
    pi.image_url                    AS primary_image,
    u.full_name                     AS seller_name,
    sp.business_name,
    sc.name                         AS subcategory,
    c.name                          AS category,
    c.id                            AS category_id,
    sc.id                           AS subcategory_id,
    p.seller_id,
    (SELECT SUM(stock_qty) FROM product_variants WHERE product_id = p.id) AS total_stock
FROM products p
LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
JOIN users u                ON u.id = p.seller_id
JOIN seller_profiles sp     ON sp.seller_id = u.id
JOIN subcategories sc       ON sc.id = p.subcategory_id
JOIN categories c           ON c.id = sc.category_id;

-- ============================================================
-- V3: Admin Platform Summary
-- ============================================================
CREATE VIEW vw_platform_summary AS
SELECT
    (SELECT COUNT(*) FROM users WHERE role = 'buyer')         AS total_buyers,
    (SELECT COUNT(*) FROM users WHERE role = 'seller')        AS total_sellers,
    (SELECT COUNT(*) FROM products WHERE status = 'active')   AS active_products,
    (SELECT COUNT(*) FROM orders)                             AS total_orders,
    (SELECT COALESCE(SUM(grand_total), 0) FROM orders WHERE payment_status = 'paid')
                                                              AS total_gmv,
    (SELECT COALESCE(SUM(commission_amt), 0) FROM seller_ledger)
                                                              AS total_commission_earned;

-- ============================================================
-- V4: Order Summary for Buyers
-- ============================================================
CREATE VIEW vw_order_summary AS
SELECT
    o.id           AS order_id,
    o.placed_at,
    o.grand_total,
    o.status       AS order_status,
    o.payment_method,
    o.payment_status,
    o.buyer_id,
    COUNT(oi.id)   AS item_count,
    u.full_name    AS buyer_name,
    oas.city,
    oas.state
FROM orders o
JOIN users u                   ON u.id = o.buyer_id
JOIN order_address_snapshot oas ON oas.order_id = o.id
JOIN sub_orders so             ON so.order_id = o.id
JOIN order_items oi            ON oi.sub_order_id = so.id
GROUP BY o.id, o.placed_at, o.grand_total, o.status,
         o.payment_method, o.payment_status, o.buyer_id, u.full_name, oas.city, oas.state;
