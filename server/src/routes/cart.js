const express    = require('express');
const router     = express.Router();
const pool       = require('../db/pool');
const auth       = require('../middleware/auth');
const roleCheck  = require('../middleware/roleCheck');

const buyerOnly = [auth, roleCheck('buyer')];

// GET /api/v1/cart
router.get('/', ...buyerOnly, async (req, res) => {
  try {
    const [items] = await pool.query(
      `SELECT ci.id, ci.quantity, ci.variant_id,
              pv.sku, pv.attributes, pv.stock_qty,
              COALESCE(pv.price, p.base_price) AS unit_price,
              p.id AS product_id, p.title, p.status AS product_status,
              pi.image_url AS image
       FROM cart_items ci
       JOIN product_variants pv ON pv.id = ci.variant_id
       JOIN products p ON p.id = pv.product_id
       LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
       WHERE ci.user_id = ?
       ORDER BY ci.added_at DESC`, [req.user.id]
    );
    const subtotal = items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);
    res.json({ success: true, data: { items, subtotal } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch cart.' });
  }
});

// POST /api/v1/cart/items
router.post('/items', ...buyerOnly, async (req, res) => {
  try {
    const { variant_id, quantity = 1 } = req.body;
    if (!variant_id) return res.status(400).json({ success: false, error: 'variant_id required.' });

    // Check stock
    const [varRows] = await pool.query(
      `SELECT pv.stock_qty, p.status FROM product_variants pv
       JOIN products p ON p.id = pv.product_id WHERE pv.id = ?`, [variant_id]
    );
    if (!varRows.length) return res.status(404).json({ success: false, error: 'Variant not found.' });
    if (varRows[0].status !== 'active') return res.status(400).json({ success: false, error: 'Product unavailable.' });
    if (varRows[0].stock_qty < quantity) return res.status(400).json({ success: false, error: 'Insufficient stock.' });

    await pool.query(
      `INSERT INTO cart_items (user_id, variant_id, quantity) VALUES (?,?,?)
       ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
      [req.user.id, variant_id, quantity]
    );
    res.status(201).json({ success: true, data: { message: 'Added to cart.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not add to cart.' });
  }
});

// PATCH /api/v1/cart/items/:id
router.patch('/items/:id', ...buyerOnly, async (req, res) => {
  try {
    const { quantity } = req.body;
    if (!quantity || quantity < 1) {
      // Remove item if qty 0
      await pool.query('DELETE FROM cart_items WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
      return res.json({ success: true, data: { message: 'Item removed.' } });
    }
    await pool.query('UPDATE cart_items SET quantity=? WHERE id=? AND user_id=?', [quantity, req.params.id, req.user.id]);
    res.json({ success: true, data: { message: 'Quantity updated.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not update cart.' });
  }
});

// DELETE /api/v1/cart/items/:id
router.delete('/items/:id', ...buyerOnly, async (req, res) => {
  try {
    await pool.query('DELETE FROM cart_items WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
    res.json({ success: true, data: { message: 'Item removed.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not remove item.' });
  }
});

// POST /api/v1/cart/coupon  — preview coupon discount
router.post('/coupon', ...buyerOnly, async (req, res) => {
  try {
    const { code } = req.body;
    const [rows] = await pool.query(
      `SELECT * FROM coupons WHERE code=? AND is_active=1
       AND (valid_from IS NULL OR valid_from <= NOW())
       AND (valid_until IS NULL OR valid_until >= NOW())`, [code]
    );
    if (!rows.length) return res.status(400).json({ success: false, error: 'Invalid or expired coupon.' });
    const coupon = rows[0];
    if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
      return res.status(400).json({ success: false, error: 'Coupon usage limit reached.' });
    }
    res.json({ success: true, data: coupon });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not validate coupon.' });
  }
});

module.exports = router;
