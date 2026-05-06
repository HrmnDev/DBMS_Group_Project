const express   = require('express');
const router    = express.Router();
const pool      = require('../db/pool');
const auth      = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// POST /api/v1/reviews
router.post('/', auth, roleCheck('buyer'), async (req, res) => {
  try {
    const { product_id, sub_order_id, rating, title, body } = req.body;
    if (!product_id || !sub_order_id || !rating) {
      return res.status(400).json({ success: false, error: 'product_id, sub_order_id, rating required.' });
    }
    if (rating < 1 || rating > 5) return res.status(400).json({ success: false, error: 'Rating must be 1-5.' });

    // Eligibility: buyer must have a delivered sub_order containing this product
    const [eligible] = await pool.query(
      `SELECT COUNT(*) AS cnt FROM sub_orders so
       JOIN order_items oi ON oi.sub_order_id = so.id
       JOIN orders o ON o.id = so.order_id
       WHERE so.id = ? AND so.status = 'delivered'
         AND oi.product_id = ? AND o.buyer_id = ?`,
      [sub_order_id, product_id, req.user.id]
    );
    if (!eligible[0].cnt) {
      return res.status(403).json({ success: false, error: 'Not eligible to review this product.' });
    }

    await pool.query(
      'INSERT INTO reviews (product_id, buyer_id, sub_order_id, rating, title, body) VALUES (?,?,?,?,?,?)',
      [product_id, req.user.id, sub_order_id, rating, title || null, body || null]
    );
    res.status(201).json({ success: true, data: { message: 'Review submitted.' } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, error: 'You have already reviewed this product.' });
    }
    console.error(err);
    res.status(500).json({ success: false, error: 'Could not submit review.' });
  }
});

// GET /api/v1/reviews?productId=
router.get('/', async (req, res) => {
  try {
    const { productId } = req.query;
    if (!productId) return res.status(400).json({ success: false, error: 'productId required.' });
    const [rows] = await pool.query(
      `SELECT r.id, r.rating, r.title, r.body, r.created_at,
              u.full_name AS buyer_name, u.profile_img,
              rr.body AS seller_response, rr.created_at AS response_at
       FROM reviews r
       JOIN users u ON u.id = r.buyer_id
       LEFT JOIN review_responses rr ON rr.review_id = r.id
       WHERE r.product_id = ? ORDER BY r.created_at DESC`, [productId]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch reviews.' });
  }
});

// POST /api/v1/reviews/:id/response
router.post('/:id/response', auth, roleCheck('seller'), async (req, res) => {
  try {
    const { body } = req.body;
    if (!body) return res.status(400).json({ success: false, error: 'Response body required.' });

    // Verify review is for a product owned by this seller
    const [rows] = await pool.query(
      `SELECT r.id FROM reviews r
       JOIN products p ON p.id = r.product_id
       WHERE r.id = ? AND p.seller_id = ?`, [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(403).json({ success: false, error: 'Not authorized to respond to this review.' });

    await pool.query(
      'INSERT INTO review_responses (review_id, seller_id, body) VALUES (?,?,?)',
      [req.params.id, req.user.id, body]
    );
    res.status(201).json({ success: true, data: { message: 'Response posted.' } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, error: 'Already responded to this review.' });
    }
    res.status(500).json({ success: false, error: 'Could not post response.' });
  }
});

module.exports = router;
