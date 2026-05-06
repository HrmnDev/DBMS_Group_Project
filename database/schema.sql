-- ============================================================
-- Multi-Seller Shopping Cart — Database Schema
-- MySQL 8.x
-- ============================================================

CREATE DATABASE IF NOT EXISTS shopping_cart CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE shopping_cart;

SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- USERS & AUTH
-- ============================================================

CREATE TABLE users (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    email         VARCHAR(255)  NOT NULL UNIQUE,
    password_hash VARCHAR(255)  NOT NULL,
    full_name     VARCHAR(150)  NOT NULL,
    role          ENUM('buyer','seller','admin') NOT NULL,
    status        ENUM('pending','active','suspended','banned') DEFAULT 'pending',
    phone         VARCHAR(20),
    profile_img   VARCHAR(500),
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE seller_profiles (
    seller_id     INT PRIMARY KEY,
    business_name VARCHAR(200) NOT NULL,
    business_addr TEXT,
    tax_id        VARCHAR(50),
    bank_account  VARCHAR(50),
    bank_ifsc     VARCHAR(20),
    logo_url      VARCHAR(500),
    banner_url    VARCHAR(500),
    tagline       VARCHAR(300),
    approved_at   DATETIME,
    FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE addresses (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    user_id       INT NOT NULL,
    label         VARCHAR(50),
    full_name     VARCHAR(150),
    phone         VARCHAR(20),
    address_line1 VARCHAR(300) NOT NULL,
    address_line2 VARCHAR(300),
    city          VARCHAR(100) NOT NULL,
    state         VARCHAR(100) NOT NULL,
    pincode       VARCHAR(10)  NOT NULL,
    country       VARCHAR(50)  DEFAULT 'India',
    is_default    TINYINT(1)   DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================
-- CATEGORIES
-- ============================================================

CREATE TABLE categories (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    slug        VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE subcategories (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    name        VARCHAR(100) NOT NULL,
    slug        VARCHAR(100) NOT NULL,
    UNIQUE KEY uq_sub (category_id, slug),
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

-- ============================================================
-- PRODUCTS & VARIANTS
-- ============================================================

CREATE TABLE products (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    seller_id       INT NOT NULL,
    subcategory_id  INT NOT NULL,
    title           VARCHAR(500) NOT NULL,
    description     TEXT,
    base_price      DECIMAL(12,2) NOT NULL,
    compare_price   DECIMAL(12,2),
    avg_rating      DECIMAL(3,2) DEFAULT 0.00,
    review_count    INT DEFAULT 0,
    status          ENUM('draft','active','inactive','deleted') DEFAULT 'draft',
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (seller_id)      REFERENCES users(id),
    FOREIGN KEY (subcategory_id) REFERENCES subcategories(id),
    FULLTEXT KEY ft_product_search (title, description)
);

CREATE TABLE product_images (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    image_url  VARCHAR(500) NOT NULL,
    is_primary TINYINT(1) DEFAULT 0,
    sort_order TINYINT DEFAULT 0,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE product_variants (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    product_id  INT NOT NULL,
    sku         VARCHAR(100) NOT NULL UNIQUE,
    attributes  JSON,
    price       DECIMAL(12,2),
    stock_qty   INT NOT NULL DEFAULT 0,
    weight_g    INT,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- ============================================================
-- CART & WISHLIST
-- ============================================================

CREATE TABLE cart_items (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT NOT NULL,
    variant_id  INT NOT NULL,
    quantity    INT NOT NULL DEFAULT 1,
    added_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_cart (user_id, variant_id),
    FOREIGN KEY (user_id)    REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE
);

CREATE TABLE wishlist_items (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    user_id    INT NOT NULL,
    product_id INT NOT NULL,
    added_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_wish (user_id, product_id),
    FOREIGN KEY (user_id)   REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- ============================================================
-- COUPONS
-- ============================================================

CREATE TABLE coupons (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    code            VARCHAR(50) NOT NULL UNIQUE,
    discount_type   ENUM('percentage','fixed') NOT NULL,
    discount_value  DECIMAL(10,2) NOT NULL,
    min_order_value DECIMAL(12,2) DEFAULT 0,
    max_discount    DECIMAL(12,2),
    usage_limit     INT,
    used_count      INT DEFAULT 0,
    valid_from      DATETIME,
    valid_until     DATETIME,
    is_active       TINYINT(1) DEFAULT 1,
    created_by      INT,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- ============================================================
-- ORDERS
-- ============================================================

CREATE TABLE orders (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    buyer_id        INT NOT NULL,
    address_id      INT NOT NULL,
    status          ENUM('placed','confirmed','partially_shipped','shipped','delivered','cancelled','returned') DEFAULT 'placed',
    payment_method  ENUM('credit_card','debit_card','upi','cod','wallet') NOT NULL,
    payment_status  ENUM('pending','paid','failed','refunded') DEFAULT 'pending',
    coupon_id       INT,
    subtotal        DECIMAL(12,2) NOT NULL,
    discount_amt    DECIMAL(12,2) DEFAULT 0.00,
    shipping_total  DECIMAL(12,2) DEFAULT 0.00,
    grand_total     DECIMAL(12,2) NOT NULL,
    notes           TEXT,
    placed_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (buyer_id)   REFERENCES users(id),
    FOREIGN KEY (address_id) REFERENCES addresses(id),
    FOREIGN KEY (coupon_id)  REFERENCES coupons(id)
);

CREATE TABLE order_address_snapshot (
    order_id      INT PRIMARY KEY,
    full_name     VARCHAR(150),
    phone         VARCHAR(20),
    address_line1 VARCHAR(300),
    address_line2 VARCHAR(300),
    city          VARCHAR(100),
    state         VARCHAR(100),
    pincode       VARCHAR(10),
    country       VARCHAR(50),
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE sub_orders (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    order_id      INT NOT NULL,
    seller_id     INT NOT NULL,
    status        ENUM('placed','confirmed','shipped','delivered','cancelled','return_requested','returned') DEFAULT 'placed',
    subtotal      DECIMAL(12,2) NOT NULL,
    shipping_cost DECIMAL(12,2) DEFAULT 0.00,
    tracking_no   VARCHAR(100),
    shipped_at    DATETIME,
    delivered_at  DATETIME,
    FOREIGN KEY (order_id)  REFERENCES orders(id)  ON DELETE CASCADE,
    FOREIGN KEY (seller_id) REFERENCES users(id)
);

CREATE TABLE order_items (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    sub_order_id    INT NOT NULL,
    variant_id      INT NOT NULL,
    product_id      INT NOT NULL,
    product_title   VARCHAR(500),
    variant_attrs   JSON,
    quantity        INT NOT NULL,
    unit_price      DECIMAL(12,2) NOT NULL,
    FOREIGN KEY (sub_order_id) REFERENCES sub_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id)   REFERENCES product_variants(id),
    FOREIGN KEY (product_id)   REFERENCES products(id)
);

CREATE TABLE return_requests (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    sub_order_id    INT NOT NULL UNIQUE,
    reason          TEXT NOT NULL,
    status          ENUM('pending','approved','rejected','completed') DEFAULT 'pending',
    requested_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    resolved_at     DATETIME,
    admin_note      TEXT,
    FOREIGN KEY (sub_order_id) REFERENCES sub_orders(id)
);

-- ============================================================
-- REVIEWS
-- ============================================================

CREATE TABLE reviews (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    product_id   INT NOT NULL,
    buyer_id     INT NOT NULL,
    sub_order_id INT NOT NULL,
    rating       TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title        VARCHAR(200),
    body         TEXT,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_review (product_id, buyer_id),
    FOREIGN KEY (product_id)   REFERENCES products(id),
    FOREIGN KEY (buyer_id)     REFERENCES users(id),
    FOREIGN KEY (sub_order_id) REFERENCES sub_orders(id)
);

CREATE TABLE review_responses (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    review_id   INT NOT NULL UNIQUE,
    seller_id   INT NOT NULL,
    body        TEXT NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (review_id)  REFERENCES reviews(id) ON DELETE CASCADE,
    FOREIGN KEY (seller_id)  REFERENCES users(id)
);

-- ============================================================
-- SELLER FINANCIALS
-- ============================================================

CREATE TABLE commission_rates (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    category_id     INT NOT NULL UNIQUE,
    rate_percentage DECIMAL(5,2) NOT NULL,
    effective_from  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE seller_ledger (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    seller_id       INT NOT NULL,
    sub_order_id    INT NOT NULL UNIQUE,
    gross_amount    DECIMAL(12,2) NOT NULL,
    commission_pct  DECIMAL(5,2)  NOT NULL,
    commission_amt  DECIMAL(12,2) NOT NULL,
    net_amount      DECIMAL(12,2) NOT NULL,
    payout_id       INT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (seller_id)    REFERENCES users(id),
    FOREIGN KEY (sub_order_id) REFERENCES sub_orders(id)
);

CREATE TABLE payouts (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    seller_id    INT NOT NULL,
    total_amount DECIMAL(12,2) NOT NULL,
    status       ENUM('pending','processed') DEFAULT 'pending',
    initiated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    processed_at DATETIME,
    FOREIGN KEY (seller_id) REFERENCES users(id)
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_users_email        ON users(email);
CREATE INDEX idx_users_role         ON users(role);
CREATE INDEX idx_products_seller    ON products(seller_id);
CREATE INDEX idx_products_subcat    ON products(subcategory_id);
CREATE INDEX idx_products_status    ON products(status);
CREATE INDEX idx_products_price     ON products(base_price);
CREATE INDEX idx_products_rating    ON products(avg_rating);
CREATE INDEX idx_variants_product   ON product_variants(product_id);
CREATE INDEX idx_cart_user          ON cart_items(user_id);
CREATE INDEX idx_orders_buyer       ON orders(buyer_id);
CREATE INDEX idx_orders_status      ON orders(status);
CREATE INDEX idx_orders_placed      ON orders(placed_at);
CREATE INDEX idx_suborders_order    ON sub_orders(order_id);
CREATE INDEX idx_suborders_seller   ON sub_orders(seller_id);
CREATE INDEX idx_suborders_status   ON sub_orders(status);
CREATE INDEX idx_reviews_product    ON reviews(product_id);
CREATE INDEX idx_reviews_buyer      ON reviews(buyer_id);
CREATE INDEX idx_ledger_seller      ON seller_ledger(seller_id);
CREATE INDEX idx_ledger_payout      ON seller_ledger(payout_id);

SET FOREIGN_KEY_CHECKS = 1;
