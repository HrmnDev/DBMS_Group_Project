const express = require('express');
const router  = express.Router();
const pool    = require('../db/pool');

// GET /api/v1/products
// Query: ?q=&category=&subcategory=&minPrice=&maxPrice=&minRating=&sort=&page=&limit=
router.get('/', async (req, res) => {
  try {
    const { q, category, subcategory, minPrice, maxPrice, minRating, sort, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let sql = `SELECT p.id, p.title, p.base_price, p.compare_price, p.avg_rating, p.review_count,
                      p.status, pi.image_url AS primary_image,
                      u.full_name AS seller_name, sp.business_name,
                      sc.name AS subcategory, c.name AS category,
                      (SELECT SUM(stock_qty) FROM product_variants WHERE product_id = p.id) AS total_stock
               FROM products p
               LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
               JOIN users u ON u.id = p.seller_id
               JOIN seller_profiles sp ON sp.seller_id = u.id
               JOIN subcategories sc ON sc.id = p.subcategory_id
               JOIN categories c ON c.id = sc.category_id
               WHERE p.status = 'active'`;

    const params = [];

    if (q) {
      sql += ` AND MATCH(p.title, p.description) AGAINST (? IN BOOLEAN MODE)`;
      params.push(q + '*');
    }
    if (category) {
      sql += ` AND c.slug = ?`;
      params.push(category);
    }
    if (subcategory) {
      sql += ` AND sc.slug = ?`;
      params.push(subcategory);
    }
    if (minPrice) { sql += ` AND p.base_price >= ?`; params.push(parseFloat(minPrice)); }
    if (maxPrice) { sql += ` AND p.base_price <= ?`; params.push(parseFloat(maxPrice)); }
    if (minRating) { sql += ` AND p.avg_rating >= ?`; params.push(parseFloat(minRating)); }

    const sortMap = {
      'price_asc':   'p.base_price ASC',
      'price_desc':  'p.base_price DESC',
      'rating':      'p.avg_rating DESC',
      'newest':      'p.created_at DESC',
    };
    sql += ` ORDER BY ${sortMap[sort] || 'p.created_at DESC'}`;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);

    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Could not fetch products.' });
  }
});

// GET /api/v1/products/categories  ← must be before /:id
router.get('/categories', async (req, res) => {
  try {
    const [cats] = await pool.query('SELECT * FROM categories ORDER BY name');
    const [subs] = await pool.query('SELECT * FROM subcategories ORDER BY name');
    const data = cats.map(c => ({ ...c, subcategories: subs.filter(s => s.category_id === c.id) }));
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Could not fetch categories.' });
  }
});

// GET /api/v1/products/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [products] = await pool.query(
      `SELECT p.*, sc.name AS subcategory, c.name AS category, c.slug AS category_slug,
              u.full_name AS seller_name, sp.business_name, sp.tagline, sp.logo_url
       FROM products p
       JOIN subcategories sc ON sc.id = p.subcategory_id
       JOIN categories c ON c.id = sc.category_id
       JOIN users u ON u.id = p.seller_id
       JOIN seller_profiles sp ON sp.seller_id = u.id
       WHERE p.id = ?`, [id]
    );
    if (!products.length) return res.status(404).json({ success: false, error: 'Product not found.' });

    const [images]   = await pool.query('SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order', [id]);
    const [variants] = await pool.query('SELECT * FROM product_variants WHERE product_id = ?', [id]);
    const [reviews]  = await pool.query(
      `SELECT r.*, u.full_name AS buyer_name, u.profile_img,
              rr.body AS seller_response
       FROM reviews r
       JOIN users u ON u.id = r.buyer_id
       LEFT JOIN review_responses rr ON rr.review_id = r.id
       WHERE r.product_id = ? ORDER BY r.created_at DESC LIMIT 20`, [id]
    );

    res.json({ success: true, data: { ...products[0], images, variants, reviews } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Could not fetch product.' });
  }
});

module.exports = router;
