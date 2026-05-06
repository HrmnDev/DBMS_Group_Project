-- ============================================================
-- Multi-Seller Shopping Cart — Stored Procedures
-- ============================================================
USE shopping_cart;

DELIMITER $$

-- ============================================================
-- SP1: place_order — ACID transaction for order placement
-- ============================================================
CREATE PROCEDURE place_order(
    IN  p_buyer_id       INT,
    IN  p_address_id     INT,
    IN  p_payment_method VARCHAR(20),
    IN  p_coupon_code    VARCHAR(50),
    OUT p_order_id       INT,
    OUT p_error_msg      VARCHAR(500)
)
place_order: BEGIN
    DECLARE v_coupon_id       INT DEFAULT NULL;
    DECLARE v_discount        DECIMAL(12,2) DEFAULT 0;
    DECLARE v_subtotal        DECIMAL(12,2) DEFAULT 0;
    DECLARE v_grand_total     DECIMAL(12,2);
    DECLARE v_seller_id       INT;
    DECLARE v_variant_id      INT;
    DECLARE v_qty             INT;
    DECLARE v_stock           INT;
    DECLARE v_unit_price      DECIMAL(12,2);
    DECLARE v_sub_order_id    INT;
    DECLARE done              INT DEFAULT FALSE;

    -- Cursor over active cart items for this buyer
    DECLARE cart_cur CURSOR FOR
        SELECT ci.variant_id, ci.quantity,
               COALESCE(pv.price, p.base_price) AS unit_price,
               p.seller_id, pv.stock_qty
        FROM cart_items ci
        JOIN product_variants pv ON pv.id = ci.variant_id
        JOIN products p ON p.id = pv.product_id
        WHERE ci.user_id = p_buyer_id AND p.status = 'active';

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_error_msg = 'Transaction failed. Order rolled back.';
        SET p_order_id  = NULL;
    END;

    SET p_error_msg = NULL;
    SET p_order_id  = NULL;

    -- 1. Validate coupon if provided
    IF p_coupon_code IS NOT NULL AND p_coupon_code != '' THEN
        SELECT id INTO v_coupon_id
        FROM coupons
        WHERE code = p_coupon_code
          AND is_active = 1
          AND (valid_from IS NULL OR valid_from <= NOW())
          AND (valid_until IS NULL OR valid_until >= NOW())
        LIMIT 1;

        IF v_coupon_id IS NULL THEN
            SET p_error_msg = 'Invalid or expired coupon.';
            LEAVE place_order;
        END IF;

        -- Check usage limit
        IF EXISTS (
            SELECT 1 FROM coupons
            WHERE id = v_coupon_id
              AND usage_limit IS NOT NULL
              AND used_count >= usage_limit
        ) THEN
            SET p_error_msg = 'Coupon usage limit reached.';
            LEAVE place_order;
        END IF;
    END IF;

    START TRANSACTION;

    -- 2. First pass: validate stock and compute subtotal
    OPEN cart_cur;
    read_loop: LOOP
        FETCH cart_cur INTO v_variant_id, v_qty, v_unit_price, v_seller_id, v_stock;
        IF done THEN LEAVE read_loop; END IF;
        IF v_stock < v_qty THEN
            ROLLBACK;
            SET p_error_msg = CONCAT('Insufficient stock for variant ID: ', v_variant_id);
            SET p_order_id = NULL;
            LEAVE place_order;
        END IF;
        SET v_subtotal = v_subtotal + (v_unit_price * v_qty);
    END LOOP;
    CLOSE cart_cur;
    SET done = FALSE;

    -- 3. Apply coupon discount
    IF v_coupon_id IS NOT NULL THEN
        BEGIN
            DECLARE v_dtype  VARCHAR(20);
            DECLARE v_dval   DECIMAL(10,2);
            DECLARE v_minval DECIMAL(12,2);
            DECLARE v_maxd   DECIMAL(12,2);

            SELECT discount_type, discount_value, min_order_value, max_discount
            INTO v_dtype, v_dval, v_minval, v_maxd
            FROM coupons WHERE id = v_coupon_id;

            IF v_subtotal < v_minval THEN
                ROLLBACK;
                SET p_error_msg = CONCAT('Order must be at least ', v_minval, ' to use this coupon.');
                SET p_order_id = NULL;
                LEAVE place_order;
            END IF;

            IF v_dtype = 'percentage' THEN
                SET v_discount = ROUND(v_subtotal * v_dval / 100, 2);
                IF v_maxd IS NOT NULL THEN SET v_discount = LEAST(v_discount, v_maxd); END IF;
            ELSE
                SET v_discount = v_dval;
            END IF;
        END;
    END IF;

    SET v_grand_total = v_subtotal - v_discount;

    -- 4. Create main order record
    INSERT INTO orders (buyer_id, address_id, payment_method, coupon_id,
                        subtotal, discount_amt, grand_total, payment_status)
    VALUES (p_buyer_id, p_address_id, p_payment_method, v_coupon_id,
            v_subtotal, v_discount, v_grand_total,
            IF(p_payment_method = 'cod', 'pending', 'paid'));

    SET p_order_id = LAST_INSERT_ID();

    -- 5. Snapshot shipping address
    INSERT INTO order_address_snapshot
        (order_id, full_name, phone, address_line1, address_line2, city, state, pincode, country)
    SELECT p_order_id, full_name, phone, address_line1, address_line2, city, state, pincode, country
    FROM addresses WHERE id = p_address_id;

    -- 6. Second pass: create sub-orders, insert order items, deduct stock
    OPEN cart_cur;
    read_loop2: LOOP
        FETCH cart_cur INTO v_variant_id, v_qty, v_unit_price, v_seller_id, v_stock;
        IF done THEN LEAVE read_loop2; END IF;

        -- Upsert sub_order for this seller
        SET v_sub_order_id = NULL;
        SELECT id INTO v_sub_order_id
        FROM sub_orders
        WHERE order_id = p_order_id AND seller_id = v_seller_id
        LIMIT 1;

        IF v_sub_order_id IS NULL THEN
            INSERT INTO sub_orders (order_id, seller_id, subtotal)
            VALUES (p_order_id, v_seller_id, 0);
            SET v_sub_order_id = LAST_INSERT_ID();
        END IF;

        -- Accumulate subtotal on sub_order
        UPDATE sub_orders
        SET subtotal = subtotal + (v_unit_price * v_qty)
        WHERE id = v_sub_order_id;

        -- Insert order item with product/variant snapshot
        INSERT INTO order_items (sub_order_id, variant_id, product_id, product_title, variant_attrs, quantity, unit_price)
        SELECT v_sub_order_id, pv.id, p.id, p.title, pv.attributes, v_qty, v_unit_price
        FROM product_variants pv
        JOIN products p ON p.id = pv.product_id
        WHERE pv.id = v_variant_id;

        -- Atomically deduct stock
        UPDATE product_variants
        SET stock_qty = stock_qty - v_qty
        WHERE id = v_variant_id;

    END LOOP;
    CLOSE cart_cur;

    -- 7. Clear buyer's cart
    DELETE FROM cart_items WHERE user_id = p_buyer_id;

    COMMIT;
END$$

-- ============================================================
-- SP2: process_return — Approve or reject a return request
-- ============================================================
CREATE PROCEDURE process_return(
    IN  p_return_id  INT,
    IN  p_admin_note TEXT,
    IN  p_approve    TINYINT,
    OUT p_msg        VARCHAR(200)
)
BEGIN
    DECLARE v_sub_order_id INT;
    DECLARE v_order_id     INT;

    SELECT sub_order_id INTO v_sub_order_id
    FROM return_requests WHERE id = p_return_id;

    SELECT order_id INTO v_order_id
    FROM sub_orders WHERE id = v_sub_order_id;

    START TRANSACTION;

    IF p_approve = 1 THEN
        UPDATE return_requests
        SET status = 'approved', resolved_at = NOW(), admin_note = p_admin_note
        WHERE id = p_return_id;

        UPDATE sub_orders SET status = 'returned'  WHERE id = v_sub_order_id;
        UPDATE orders SET payment_status = 'refunded' WHERE id = v_order_id;

        -- Re-stock returned items
        UPDATE product_variants pv
        JOIN order_items oi ON oi.variant_id = pv.id
        SET pv.stock_qty = pv.stock_qty + oi.quantity
        WHERE oi.sub_order_id = v_sub_order_id;

        SET p_msg = 'Return approved and stock restocked.';
    ELSE
        UPDATE return_requests
        SET status = 'rejected', resolved_at = NOW(), admin_note = p_admin_note
        WHERE id = p_return_id;

        UPDATE sub_orders SET status = 'delivered' WHERE id = v_sub_order_id;
        SET p_msg = 'Return rejected.';
    END IF;

    COMMIT;
END$$

DELIMITER ;
