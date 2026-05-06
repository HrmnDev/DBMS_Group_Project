# ShopMart — Multi-Seller Online Shopping Cart
### DBMS Course Project | MySQL + Node.js + React

---

## Prerequisites

- **MySQL 8.x** installed and running
- **Node.js 18+** with npm

---

## ⚙️ Setup Instructions

### 1. Database Setup

```bash
# Log in to MySQL
mysql -u root -p

# Run SQL files in order:
SOURCE /path/to/shopping-cart/database/schema.sql;
SOURCE /path/to/shopping-cart/database/views.sql;
SOURCE /path/to/shopping-cart/database/triggers.sql;
SOURCE /path/to/shopping-cart/database/procedures.sql;
SOURCE /path/to/shopping-cart/database/seed.sql;
```

### 2. Backend Setup

```bash
cd shopping-cart/server

# Copy environment file and fill in your MySQL password
cp .env.example .env
# Edit .env: set DB_PASSWORD=your_mysql_password

npm install
npm run dev
# Server runs on http://localhost:5000
```

### 3. Frontend Setup

```bash
cd shopping-cart/client

npm install
npm run dev
# App runs on http://localhost:5173
```

---

## 🔑 Demo Accounts

All accounts use the password: **`Password@123`**

| Role   | Email                    |
|--------|--------------------------|
| Admin  | admin@shopmart.com       |
| Seller | rahul@techmart.com       |
| Seller | priya@fashionhub.com     |
| Seller | arjun@sportzone.com      |
| Buyer  | ananya@gmail.com         |
| Buyer  | deepak@gmail.com         |

---

## 📁 Project Structure

```
shopping-cart/
├── database/
│   ├── schema.sql       ← All CREATE TABLE + indexes
│   ├── views.sql        ← 4 reporting views
│   ├── triggers.sql     ← 3 triggers (rating, ledger, coupon)
│   ├── procedures.sql   ← place_order + process_return
│   └── seed.sql         ← Sample data
├── server/              ← Node.js + Express API
│   └── src/
│       ├── server.js
│       ├── db/pool.js
│       ├── middleware/   ← auth.js, roleCheck.js
│       └── routes/       ← auth, products, cart, orders, reviews, seller, admin
└── client/              ← React (Vite)
    └── src/
        ├── pages/buyer/   ← Home, ProductDetail, Cart, Checkout, Orders, Wishlist
        ├── pages/seller/  ← Dashboard, Products, Orders
        ├── pages/admin/   ← Dashboard, Users, Orders, Returns, Coupons, Categories
        ├── components/    ← Navbar, StarRating
        ├── context/       ← AuthContext, ToastContext
        └── services/api.js
```

---

## 🗄️ Key Database Features (DBMS Deliverables)

| Feature | Implementation |
|---------|---------------|
| **Normalization** | 3NF throughout; seller_profiles, order_address_snapshot separate tables |
| **Triggers** | T1: auto-update product avg_rating on review; T2: auto-create seller_ledger on delivery; T3: increment coupon used_count |
| **Stored Procedures** | `place_order` (ACID transaction: stock lock → order creation → stock deduction → cart clear); `process_return` (approve/reject with stock restock) |
| **Views** | `vw_seller_revenue`, `vw_product_listing`, `vw_platform_summary`, `vw_order_summary` |
| **Transactions** | ACID transactions for order placement and return processing |
| **Indexes** | On all FK columns, search columns, and status/price/rating filters |
| **FULLTEXT Search** | MySQL FULLTEXT on products(title, description) |
| **JSON columns** | product_variants.attributes for flexible variant types |

---

## 🛠️ API Base URL: `http://localhost:5000/api/v1`

All protected endpoints require: `Authorization: Bearer <token>`
