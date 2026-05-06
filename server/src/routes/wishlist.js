const express   = require('express');
const router    = express.Router();
const pool      = require('../db/pool');
const auth      = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const buyerOnly = [auth, roleCheck('buyer')];

// GET /api/v1/wishlist
router.get('/', ...buyerOnly, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT wi.id, wi.product_id, wi.added_at,
              p.title, p.base_price, p.avg_rating, p.status,
              pi.image_url AS image
       FROM wishlist_items wi
       JOIN products p ON p.id = wi.product_id
       LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
       WHERE wi.user_id = ?
       ORDER BY wi.added_at DESC`, [req.user.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch wishlist.' });
  }
});

// POST /api/v1/wishlist
router.post('/', ...buyerOnly, async (req, res) => {
  try {
    const { product_id } = req.body;
    await pool.query('INSERT IGNORE INTO wishlist_items (user_id, product_id) VALUES (?,?)', [req.user.id, product_id]);
    res.status(201).json({ success: true, data: { message: 'Added to wishlist.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not add to wishlist.' });
  }
});

// DELETE /api/v1/wishlist/:product_id
router.delete('/:product_id', ...buyerOnly, async (req, res) => {
  try {
    await pool.query('DELETE FROM wishlist_items WHERE user_id=? AND product_id=?', [req.user.id, req.params.product_id]);
    res.json({ success: true, data: { message: 'Removed from wishlist.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not remove from wishlist.' });
  }
});

module.exports = router;
