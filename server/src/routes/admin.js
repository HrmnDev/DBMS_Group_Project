const express   = require('express');
const router    = express.Router();
const pool      = require('../db/pool');
const auth      = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const adminOnly = [auth, roleCheck('admin')];

// GET /api/v1/admin/stats
router.get('/stats', ...adminOnly, async (req, res) => {
  try {
    const [[summary]] = await pool.query('SELECT * FROM vw_platform_summary');
    const [topSellers] = await pool.query(
      'SELECT * FROM vw_seller_revenue ORDER BY total_gross_sales DESC LIMIT 5'
    );
    const [topProducts] = await pool.query(
      `SELECT p.id, p.title, p.avg_rating, p.review_count,
              SUM(oi.quantity) AS units_sold,
              SUM(oi.quantity * oi.unit_price) AS revenue
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
       GROUP BY p.id ORDER BY units_sold DESC LIMIT 5`
    );
    res.json({ success: true, data: { summary, top_sellers: topSellers, top_products: topProducts } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Could not fetch stats.' });
  }
});

// GET /api/v1/admin/users
router.get('/users', ...adminOnly, async (req, res) => {
  try {
    const { role, status, page = 1, limit = 20 } = req.query;
    let sql = `SELECT u.id, u.email, u.full_name, u.role, u.status, u.created_at,
                      sp.business_name
               FROM users u
               LEFT JOIN seller_profiles sp ON sp.seller_id = u.id
               WHERE u.role != 'admin'`;
    const params = [];
    if (role)   { sql += ' AND u.role = ?';   params.push(role); }
    if (status) { sql += ' AND u.status = ?'; params.push(status); }
    sql += ` ORDER BY u.created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), (parseInt(page)-1)*parseInt(limit));
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch users.' });
  }
});

// PATCH /api/v1/admin/users/:id/status
router.patch('/users/:id/status', ...adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    const valid = ['active','pending','suspended','banned'];
    if (!valid.includes(status)) return res.status(400).json({ success: false, error: 'Invalid status.' });
    await pool.query('UPDATE users SET status=? WHERE id=?', [status, req.params.id]);
    if (status === 'active') {
      await pool.query('UPDATE seller_profiles SET approved_at=NOW() WHERE seller_id=? AND approved_at IS NULL', [req.params.id]);
    }
    res.json({ success: true, data: { message: `User status set to ${status}.` } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not update user status.' });
  }
});

// GET /api/v1/admin/orders
router.get('/orders', ...adminOnly, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    let sql = `SELECT o.id, o.placed_at, o.grand_total, o.status, o.payment_status,
                      u.full_name AS buyer_name, oas.city, oas.state
               FROM orders o
               JOIN users u ON u.id = o.buyer_id
               JOIN order_address_snapshot oas ON oas.order_id = o.id
               WHERE 1=1`;
    const params = [];
    if (status) { sql += ' AND o.status=?'; params.push(status); }
    sql += ` ORDER BY o.placed_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), (parseInt(page)-1)*parseInt(limit));
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch orders.' });
  }
});

// PATCH /api/v1/admin/orders/:id/status
router.patch('/orders/:id/status', ...adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    await pool.query('UPDATE sub_orders SET status=? WHERE id=?', [status, req.params.id]);
    res.json({ success: true, data: { message: 'Order updated.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not update order.' });
  }
});

// GET /api/v1/admin/returns
router.get('/returns', ...adminOnly, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT rr.*, so.seller_id, u.full_name AS buyer_name
       FROM return_requests rr
       JOIN sub_orders so ON so.id = rr.sub_order_id
       JOIN orders o ON o.id = so.order_id
       JOIN users u ON u.id = o.buyer_id
       WHERE rr.status = 'pending'
       ORDER BY rr.requested_at DESC`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch returns.' });
  }
});

// POST /api/v1/admin/returns/:id/process
router.post('/returns/:id/process', ...adminOnly, async (req, res) => {
  try {
    const { approve, admin_note } = req.body;
    const conn = await pool.getConnection();
    try {
      await conn.query('CALL process_return(?, ?, ?, @p_msg)', [req.params.id, admin_note || null, approve ? 1 : 0]);
      const [[{ msg }]] = await conn.query('SELECT @p_msg AS msg');
      res.json({ success: true, data: { message: msg } });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Could not process return.' });
  }
});

// GET /api/v1/admin/coupons
router.get('/coupons', ...adminOnly, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM coupons ORDER BY created_at DESC');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch coupons.' });
  }
});

// POST /api/v1/admin/coupons
router.post('/coupons', ...adminOnly, async (req, res) => {
  try {
    const { code, discount_type, discount_value, min_order_value, max_discount, usage_limit, valid_from, valid_until } = req.body;
    if (!code || !discount_type || !discount_value) return res.status(400).json({ success: false, error: 'code, discount_type, discount_value required.' });
    const [result] = await pool.query(
      'INSERT INTO coupons (code, discount_type, discount_value, min_order_value, max_discount, usage_limit, valid_from, valid_until, created_by) VALUES (?,?,?,?,?,?,?,?,?)',
      [code, discount_type, discount_value, min_order_value||0, max_discount||null, usage_limit||null, valid_from||null, valid_until||null, req.user.id]
    );
    res.status(201).json({ success: true, data: { id: result.insertId } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, error: 'Coupon code already exists.' });
    res.status(500).json({ success: false, error: 'Could not create coupon.' });
  }
});

// PATCH /api/v1/admin/coupons/:id
router.patch('/coupons/:id', ...adminOnly, async (req, res) => {
  try {
    const { is_active } = req.body;
    await pool.query('UPDATE coupons SET is_active=? WHERE id=?', [is_active ? 1 : 0, req.params.id]);
    res.json({ success: true, data: { message: 'Coupon updated.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not update coupon.' });
  }
});

// GET /api/v1/admin/categories
router.get('/categories', ...adminOnly, async (req, res) => {
  try {
    const [cats] = await pool.query('SELECT * FROM categories');
    const [subs] = await pool.query('SELECT * FROM subcategories');
    res.json({ success: true, data: cats.map(c => ({ ...c, subcategories: subs.filter(s => s.category_id === c.id) })) });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch categories.' });
  }
});

// POST /api/v1/admin/categories
router.post('/categories', ...adminOnly, async (req, res) => {
  try {
    const { name, slug, description } = req.body;
    const [result] = await pool.query('INSERT INTO categories (name, slug, description) VALUES (?,?,?)', [name, slug, description||null]);
    res.status(201).json({ success: true, data: { id: result.insertId } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not create category.' });
  }
});

// POST /api/v1/admin/subcategories
router.post('/subcategories', ...adminOnly, async (req, res) => {
  try {
    const { category_id, name, slug } = req.body;
    const [result] = await pool.query('INSERT INTO subcategories (category_id, name, slug) VALUES (?,?,?)', [category_id, name, slug]);
    res.status(201).json({ success: true, data: { id: result.insertId } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not create subcategory.' });
  }
});

// GET /api/v1/admin/commission-rates
router.get('/commission-rates', ...adminOnly, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT cr.*, c.name AS category_name FROM commission_rates cr JOIN categories c ON c.id = cr.category_id`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch rates.' });
  }
});

// PUT /api/v1/admin/commission-rates
router.put('/commission-rates', ...adminOnly, async (req, res) => {
  try {
    const { category_id, rate_percentage } = req.body;
    await pool.query(
      'INSERT INTO commission_rates (category_id, rate_percentage) VALUES (?,?) ON DUPLICATE KEY UPDATE rate_percentage=?',
      [category_id, rate_percentage, rate_percentage]
    );
    res.json({ success: true, data: { message: 'Rate updated.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not update rate.' });
  }
});

module.exports = router;
