const express   = require('express');
const router    = express.Router();
const pool      = require('../db/pool');
const auth      = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const buyerOnly = [auth, roleCheck('buyer')];

// POST /api/v1/orders  — place order via stored procedure
router.post('/', ...buyerOnly, async (req, res) => {
  try {
    const { address_id, payment_method, coupon_code = null } = req.body;
    if (!address_id || !payment_method) {
      return res.status(400).json({ success: false, error: 'address_id and payment_method required.' });
    }

    // Verify address belongs to buyer
    const [addrRows] = await pool.query('SELECT id FROM addresses WHERE id=? AND user_id=?', [address_id, req.user.id]);
    if (!addrRows.length) return res.status(400).json({ success: false, error: 'Invalid address.' });

    // Check cart is not empty
    const [cartRows] = await pool.query('SELECT COUNT(*) AS cnt FROM cart_items WHERE user_id=?', [req.user.id]);
    if (cartRows[0].cnt === 0) return res.status(400).json({ success: false, error: 'Cart is empty.' });

    const conn = await pool.getConnection();
    try {
      await conn.query('SET @p_order_id = NULL, @p_error_msg = NULL');
      await conn.query(
        'CALL place_order(?, ?, ?, ?, @p_order_id, @p_error_msg)',
        [req.user.id, address_id, payment_method, coupon_code || null]
      );
      const [[{ order_id, error_msg }]] = await conn.query('SELECT @p_order_id AS order_id, @p_error_msg AS error_msg');

      if (error_msg) return res.status(400).json({ success: false, error: error_msg });
      res.status(201).json({ success: true, data: { order_id } });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Order placement failed.' });
  }
});

// GET /api/v1/orders
router.get('/', ...buyerOnly, async (req, res) => {
  try {
    const [orders] = await pool.query(
      `SELECT o.id, o.placed_at, o.grand_total, o.status, o.payment_method, o.payment_status,
              oas.city, oas.state,
              COUNT(oi.id) AS item_count
       FROM orders o
       JOIN order_address_snapshot oas ON oas.order_id = o.id
       JOIN sub_orders so ON so.order_id = o.id
       JOIN order_items oi ON oi.sub_order_id = so.id
       WHERE o.buyer_id = ?
       GROUP BY o.id
       ORDER BY o.placed_at DESC`, [req.user.id]
    );
    res.json({ success: true, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch orders.' });
  }
});

// GET /api/v1/orders/:id
router.get('/:id', ...buyerOnly, async (req, res) => {
  try {
    const [orders] = await pool.query(
      `SELECT o.*, oas.* FROM orders o
       JOIN order_address_snapshot oas ON oas.order_id = o.id
       WHERE o.id = ? AND o.buyer_id = ?`, [req.params.id, req.user.id]
    );
    if (!orders.length) return res.status(404).json({ success: false, error: 'Order not found.' });

    const [subOrders] = await pool.query(
      `SELECT so.*, sp.business_name, u.full_name AS seller_name
       FROM sub_orders so
       JOIN users u ON u.id = so.seller_id
       JOIN seller_profiles sp ON sp.seller_id = u.id
       WHERE so.order_id = ?`, [req.params.id]
    );

    for (const so of subOrders) {
      const [items] = await pool.query(
        `SELECT oi.*, pi.image_url AS image
         FROM order_items oi
         LEFT JOIN product_images pi ON pi.product_id = oi.product_id AND pi.is_primary = 1
         WHERE oi.sub_order_id = ?`, [so.id]
      );
      so.items = items;
    }

    res.json({ success: true, data: { ...orders[0], sub_orders: subOrders } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Could not fetch order details.' });
  }
});

// POST /api/v1/orders/:subOrderId/cancel
router.post('/:subOrderId/cancel', ...buyerOnly, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT so.id, so.status, o.buyer_id FROM sub_orders so
       JOIN orders o ON o.id = so.order_id
       WHERE so.id = ?`, [req.params.subOrderId]
    );
    if (!rows.length || rows[0].buyer_id !== req.user.id) {
      return res.status(404).json({ success: false, error: 'Sub-order not found.' });
    }
    if (!['placed','confirmed'].includes(rows[0].status)) {
      return res.status(400).json({ success: false, error: 'Cannot cancel at this stage.' });
    }

    // Restore stock
    await pool.query(
      `UPDATE product_variants pv
       JOIN order_items oi ON oi.variant_id = pv.id
       SET pv.stock_qty = pv.stock_qty + oi.quantity
       WHERE oi.sub_order_id = ?`, [req.params.subOrderId]
    );
    await pool.query("UPDATE sub_orders SET status='cancelled' WHERE id=?", [req.params.subOrderId]);
    res.json({ success: true, data: { message: 'Sub-order cancelled.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not cancel order.' });
  }
});

// POST /api/v1/orders/:subOrderId/return
router.post('/:subOrderId/return', ...buyerOnly, async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ success: false, error: 'Reason required.' });

    const [rows] = await pool.query(
      `SELECT so.id, so.status, so.delivered_at, o.buyer_id FROM sub_orders so
       JOIN orders o ON o.id = so.order_id WHERE so.id = ?`, [req.params.subOrderId]
    );
    if (!rows.length || rows[0].buyer_id !== req.user.id) {
      return res.status(404).json({ success: false, error: 'Sub-order not found.' });
    }
    if (rows[0].status !== 'delivered') {
      return res.status(400).json({ success: false, error: 'Only delivered orders can be returned.' });
    }
    // 30-day return window
    const delivered = new Date(rows[0].delivered_at);
    const diff = (Date.now() - delivered.getTime()) / (1000 * 60 * 60 * 24);
    if (diff > 30) return res.status(400).json({ success: false, error: 'Return window of 30 days has passed.' });

    await pool.query("INSERT INTO return_requests (sub_order_id, reason) VALUES (?,?)", [req.params.subOrderId, reason]);
    await pool.query("UPDATE sub_orders SET status='return_requested' WHERE id=?", [req.params.subOrderId]);
    res.status(201).json({ success: true, data: { message: 'Return request submitted.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not submit return.' });
  }
});

// GET /api/v1/orders/addresses  — buyer's saved addresses
router.get('/addresses/list', auth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM addresses WHERE user_id=? ORDER BY is_default DESC', [req.user.id]);
    res.json({ success: true, data: rows });
  } catch(err) {
    res.status(500).json({ success: false, error: 'Could not fetch addresses.' });
  }
});

// POST /api/v1/orders/addresses
router.post('/addresses/new', auth, async (req, res) => {
  try {
    const { label, full_name, phone, address_line1, address_line2, city, state, pincode, country, is_default } = req.body;
    if (is_default) {
      await pool.query('UPDATE addresses SET is_default=0 WHERE user_id=?', [req.user.id]);
    }
    const [result] = await pool.query(
      'INSERT INTO addresses (user_id,label,full_name,phone,address_line1,address_line2,city,state,pincode,country,is_default) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      [req.user.id, label, full_name, phone, address_line1, address_line2||null, city, state, pincode, country||'India', is_default?1:0]
    );
    res.status(201).json({ success: true, data: { id: result.insertId } });
  } catch(err) {
    res.status(500).json({ success: false, error: 'Could not add address.' });
  }
});

module.exports = router;
