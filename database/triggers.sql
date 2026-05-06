-- ============================================================
-- Multi-Seller Shopping Cart — Triggers
-- ============================================================
USE shopping_cart;

DELIMITER $$

-- ============================================================
-- T1: Update product avg_rating and review_count after review insert
-- ============================================================
CREATE TRIGGER trg_rating_after_insert
AFTER INSERT ON reviews
FOR EACH ROW
BEGIN
    UPDATE products
    SET avg_rating   = (SELECT AVG(rating) FROM reviews WHERE product_id = NEW.product_id),
        review_count = (SELECT COUNT(*)    FROM reviews WHERE product_id = NEW.product_id)
    WHERE id = NEW.product_id;
END$$

-- ============================================================
-- T1b: Update product avg_rating and review_count after review update
-- ============================================================
CREATE TRIGGER trg_rating_after_update
AFTER UPDATE ON reviews
FOR EACH ROW
BEGIN
    UPDATE products
    SET avg_rating   = (SELECT AVG(rating) FROM reviews WHERE product_id = NEW.product_id),
        review_count = (SELECT COUNT(*)    FROM reviews WHERE product_id = NEW.product_id)
    WHERE id = NEW.product_id;
END$$

-- ============================================================
-- T1c: Update product avg_rating and review_count after review delete
-- ============================================================
CREATE TRIGGER trg_rating_after_delete
AFTER DELETE ON reviews
FOR EACH ROW
BEGIN
    UPDATE products
    SET avg_rating   = COALESCE((SELECT AVG(rating) FROM reviews WHERE product_id = OLD.product_id), 0),
        review_count = (SELECT COUNT(*) FROM reviews WHERE product_id = OLD.product_id)
    WHERE id = OLD.product_id;
END$$

-- ============================================================
-- T2: Auto-create seller_ledger entry when a sub_order is delivered
-- ============================================================
CREATE TRIGGER trg_ledger_on_delivery
AFTER UPDATE ON sub_orders
FOR EACH ROW
BEGIN
    DECLARE v_comm_pct DECIMAL(5,2) DEFAULT 10.00;
    DECLARE v_gross    DECIMAL(12,2);

    -- Only act on transition to 'delivered'
    IF NEW.status = 'delivered' AND OLD.status != 'delivered' THEN

        -- Get category commission rate (default 10% if not set)
        SELECT COALESCE(cr.rate_percentage, 10.00) INTO v_comm_pct
        FROM order_items oi
        JOIN products p       ON p.id = oi.product_id
        JOIN subcategories sc ON sc.id = p.subcategory_id
        LEFT JOIN commission_rates cr ON cr.category_id = sc.category_id
        WHERE oi.sub_order_id = NEW.id
        LIMIT 1;

        SET v_gross = NEW.subtotal;

        -- Only insert if ledger entry doesn't already exist
        IF NOT EXISTS (SELECT 1 FROM seller_ledger WHERE sub_order_id = NEW.id) THEN
            INSERT INTO seller_ledger
                (seller_id, sub_order_id, gross_amount, commission_pct, commission_amt, net_amount)
            VALUES (
                NEW.seller_id,
                NEW.id,
                v_gross,
                v_comm_pct,
                ROUND(v_gross * v_comm_pct / 100, 2),
                ROUND(v_gross * (1 - v_comm_pct / 100), 2)
            );
        END IF;

    END IF;
END$$

-- ============================================================
-- T3: Increment coupon used_count when an order is placed with a coupon
-- ============================================================
CREATE TRIGGER trg_coupon_usage_on_order
AFTER INSERT ON orders
FOR EACH ROW
BEGIN
    IF NEW.coupon_id IS NOT NULL THEN
        UPDATE coupons
        SET used_count = used_count + 1
        WHERE id = NEW.coupon_id;
    END IF;
END$$

DELIMITER ;
