const express   = require('express');
const router    = express.Router();
const pool      = require('../db/pool');
const auth      = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const sellerOnly = [auth, roleCheck('seller')];

// GET /api/v1/seller/dashboard
router.get('/dashboard', ...sellerOnly, async (req, res) => {
  try {
    const [revenue] = await pool.query('SELECT * FROM vw_seller_revenue WHERE seller_id = ?', [req.user.id]);
    const [pendingOrders] = await pool.query(
      "SELECT COUNT(*) AS cnt FROM sub_orders WHERE seller_id=? AND status NOT IN ('delivered','cancelled','returned')",
      [req.user.id]
    );
    const [recentOrders] = await pool.query(
      `SELECT so.id, so.status, so.subtotal, o.placed_at, COUNT(oi.id) AS item_count
       FROM sub_orders so
       JOIN orders o ON o.id = so.order_id
       JOIN order_items oi ON oi.sub_order_id = so.id
       WHERE so.seller_id = ?
       GROUP BY so.id ORDER BY o.placed_at DESC LIMIT 5`, [req.user.id]
    );
    res.json({ success: true, data: { revenue: revenue[0] || {}, pending_orders: pendingOrders[0].cnt, recent_orders: recentOrders } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Could not fetch dashboard.' });
  }
});

// GET /api/v1/seller/inventory
router.get('/inventory', ...sellerOnly, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.title, p.base_price, p.status,
              pv.id AS variant_id, pv.sku, pv.attributes, pv.stock_qty
       FROM products p
       JOIN product_variants pv ON pv.product_id = p.id
       WHERE p.seller_id = ? AND p.status != 'deleted'
       ORDER BY p.id, pv.id`, [req.user.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch inventory.' });
  }
});

// GET /api/v1/seller/orders
router.get('/orders', ...sellerOnly, async (req, res) => {
  try {
    const { status } = req.query;
    let sql = `SELECT so.id, so.status, so.subtotal, so.tracking_no, so.shipped_at, so.delivered_at,
                      o.placed_at, o.payment_method,
                      u.full_name AS buyer_name, u.phone AS buyer_phone,
                      oas.city, oas.state
               FROM sub_orders so
               JOIN orders o ON o.id = so.order_id
               JOIN users u ON u.id = o.buyer_id
               JOIN order_address_snapshot oas ON oas.order_id = o.id
               WHERE so.seller_id = ?`;
    const params = [req.user.id];
    if (status) { sql += ' AND so.status = ?'; params.push(status); }
    sql += ' ORDER BY o.placed_at DESC';
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch orders.' });
  }
});

// GET /api/v1/seller/orders/:id
router.get('/orders/:id', ...sellerOnly, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT so.*, o.placed_at, o.payment_method, u.full_name AS buyer_name, u.phone AS buyer_phone,
              oas.full_name AS ship_name, oas.phone AS ship_phone, oas.address_line1, oas.address_line2,
              oas.city, oas.state, oas.pincode, oas.country
       FROM sub_orders so
       JOIN orders o ON o.id = so.order_id
       JOIN users u ON u.id = o.buyer_id
       JOIN order_address_snapshot oas ON oas.order_id = o.id
       WHERE so.id = ? AND so.seller_id = ?`, [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, error: 'Order not found.' });
    const [items] = await pool.query(
      `SELECT oi.*, pi.image_url AS image FROM order_items oi
       LEFT JOIN product_images pi ON pi.product_id = oi.product_id AND pi.is_primary=1
       WHERE oi.sub_order_id = ?`, [req.params.id]
    );
    res.json({ success: true, data: { ...rows[0], items } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch order.' });
  }
});

// PATCH /api/v1/seller/orders/:id/status
router.patch('/orders/:id/status', ...sellerOnly, async (req, res) => {
  try {
    const { status, tracking_no } = req.body;
    const valid = ['confirmed','shipped','delivered'];
    if (!valid.includes(status)) return res.status(400).json({ success: false, error: `Status must be one of: ${valid.join(', ')}` });

    const [rows] = await pool.query('SELECT * FROM sub_orders WHERE id=? AND seller_id=?', [req.params.id, req.user.id]);
    if (!rows.length) return res.status(404).json({ success: false, error: 'Order not found.' });

    const updates = { status };
    if (status === 'shipped') {
      if (!tracking_no) return res.status(400).json({ success: false, error: 'tracking_no required for shipped status.' });
      updates.tracking_no = tracking_no;
      updates.shipped_at  = new Date();
    }
    if (status === 'delivered') updates.delivered_at = new Date();

    await pool.query('UPDATE sub_orders SET ? WHERE id=?', [updates, req.params.id]);
    res.json({ success: true, data: { message: `Order marked as ${status}.` } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Could not update order status.' });
  }
});

// GET /api/v1/seller/products
router.get('/products', ...sellerOnly, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.title, p.base_price, p.compare_price, p.status,
              p.avg_rating, p.review_count, p.created_at,
              sc.name AS subcategory, c.name AS category,
              pi.image_url AS primary_image,
              (SELECT SUM(stock_qty) FROM product_variants WHERE product_id=p.id) AS total_stock
       FROM products p
       JOIN subcategories sc ON sc.id = p.subcategory_id
       JOIN categories c ON c.id = sc.category_id
       LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
       WHERE p.seller_id = ? AND p.status != 'deleted'
       ORDER BY p.created_at DESC`, [req.user.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch products.' });
  }
});

// POST /api/v1/seller/products
router.post('/products', ...sellerOnly, async (req, res) => {
  try {
    const { subcategory_id, title, description, base_price, compare_price, variants, images } = req.body;
    if (!subcategory_id || !title || !base_price) {
      return res.status(400).json({ success: false, error: 'subcategory_id, title, base_price required.' });
    }
    const [result] = await pool.query(
      'INSERT INTO products (seller_id, subcategory_id, title, description, base_price, compare_price, status) VALUES (?,?,?,?,?,?,?)',
      [req.user.id, subcategory_id, title, description||null, base_price, compare_price||null, 'active']
    );
    const productId = result.insertId;

    if (variants && variants.length > 0) {
      for (const v of variants) {
        await pool.query(
          'INSERT INTO product_variants (product_id, sku, attributes, price, stock_qty) VALUES (?,?,?,?,?)',
          [productId, v.sku, JSON.stringify(v.attributes || {}), v.price||null, v.stock_qty||0]
        );
      }
    } else {
      // Default single variant
      const sku = `PROD-${productId}-DEFAULT`;
      await pool.query('INSERT INTO product_variants (product_id, sku, attributes, stock_qty) VALUES (?,?,?,?)',
        [productId, sku, '{}', 0]);
    }

    if (images && images.length > 0) {
      for (let i = 0; i < images.length; i++) {
        await pool.query('INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?,?,?,?)',
          [productId, images[i], i === 0 ? 1 : 0, i]);
      }
    }

    res.status(201).json({ success: true, data: { product_id: productId } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Could not create product.' });
  }
});

// PATCH /api/v1/seller/products/:id
router.patch('/products/:id', ...sellerOnly, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id FROM products WHERE id=? AND seller_id=?', [req.params.id, req.user.id]);
    if (!rows.length) return res.status(404).json({ success: false, error: 'Product not found.' });

    const { title, description, base_price, compare_price, status } = req.body;
    await pool.query(
      'UPDATE products SET title=COALESCE(?,title), description=COALESCE(?,description), base_price=COALESCE(?,base_price), compare_price=?, status=COALESCE(?,status) WHERE id=?',
      [title||null, description||null, base_price||null, compare_price||null, status||null, req.params.id]
    );
    res.json({ success: true, data: { message: 'Product updated.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not update product.' });
  }
});

// DELETE /api/v1/seller/products/:id  (soft delete)
router.delete('/products/:id', ...sellerOnly, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id FROM products WHERE id=? AND seller_id=?', [req.params.id, req.user.id]);
    if (!rows.length) return res.status(404).json({ success: false, error: 'Product not found.' });
    await pool.query("UPDATE products SET status='deleted' WHERE id=?", [req.params.id]);
    res.json({ success: true, data: { message: 'Product deleted.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not delete product.' });
  }
});

module.exports = router;
