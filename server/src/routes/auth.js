const express  = require('express');
const router   = express.Router();
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const pool     = require('../db/pool');
const auth     = require('../middleware/auth');

const jwtSecret = () => process.env.JWT_SECRET || 'shopmart_dev_secret_change_me';
const allowDemoFallback = () => process.env.ALLOW_DEMO_LOGIN_FALLBACK !== 'false';
const isDbConnectionError = err => [
  'ECONNREFUSED',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'PROTOCOL_CONNECTION_LOST',
].includes(err.code);

const demoUsers = [
  { id: 1, email: 'admin@shopmart.com', full_name: 'Admin User', role: 'admin', status: 'active' },
  { id: 2, email: 'rahul@techmart.com', full_name: 'Rahul Mehta', role: 'seller', status: 'active', business_name: 'TechMart Electronics' },
  { id: 3, email: 'priya@fashionhub.com', full_name: 'Priya Sharma', role: 'seller', status: 'active', business_name: 'Fashion Hub India' },
  { id: 4, email: 'arjun@sportzone.com', full_name: 'Arjun Patel', role: 'seller', status: 'active', business_name: 'SportZone Pro' },
  { id: 5, email: 'ananya@gmail.com', full_name: 'Ananya Krishnan', role: 'buyer', status: 'active' },
  { id: 6, email: 'deepak@gmail.com', full_name: 'Deepak Singh', role: 'buyer', status: 'active' },
  { id: 7, email: 'meera@gmail.com', full_name: 'Meera Nair', role: 'buyer', status: 'active' },
];

function demoLogin(email, password) {
  if (!allowDemoFallback() || password !== 'Password@123') return null;
  return demoUsers.find(user => user.email === email) || null;
}

function sendLogin(res, user, demo = false) {
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, demo },
    jwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
  res.json({
    success: true,
    data: {
      token,
      role: user.role,
      status: user.status,
      full_name: user.full_name,
      email: user.email,
      id: user.id,
      ...(user.business_name ? { business_name: user.business_name } : {}),
    },
  });
}

// POST /api/v1/auth/register
router.post('/register', async (req, res) => {
  try {
    const { password, full_name, role, phone, business_name } = req.body;
    const email = req.body.email?.trim().toLowerCase();
    if (!email || !password || !full_name || !role) {
      return res.status(400).json({ success: false, error: 'Missing required fields.' });
    }
    if (!['buyer', 'seller'].includes(role)) {
      return res.status(400).json({ success: false, error: 'Role must be buyer or seller.' });
    }
    if (role === 'seller' && !business_name?.trim()) {
      return res.status(400).json({ success: false, error: 'business_name required for sellers.' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) return res.status(409).json({ success: false, error: 'Email already registered.' });

    const hash   = await bcrypt.hash(password, 10);
    const status = role === 'seller' ? 'pending' : 'active';
    const [result] = await pool.query(
      'INSERT INTO users (email, password_hash, full_name, role, status, phone) VALUES (?,?,?,?,?,?)',
      [email, hash, full_name, role, status, phone || null]
    );
    const userId = result.insertId;

    if (role === 'seller') {
      await pool.query(
        'INSERT INTO seller_profiles (seller_id, business_name) VALUES (?,?)',
        [userId, business_name.trim()]
      );
    }

    const token = jwt.sign({ id: userId, email, role }, jwtSecret(), { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
    res.status(201).json({ success: true, data: { token, role, status, full_name, email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Registration failed.' });
  }
});

// POST /api/v1/auth/login
router.post('/login', async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const { password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, error: 'Email and password required.' });

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (!rows.length) return res.status(401).json({ success: false, error: 'Invalid credentials.' });

    const user = rows[0];
    if (user.status === 'banned' || user.status === 'suspended') {
      return res.status(403).json({ success: false, error: `Account ${user.status}.` });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ success: false, error: 'Invalid credentials.' });

    sendLogin(res, user);
  } catch (err) {
    const fallbackUser = demoLogin(req.body.email?.trim().toLowerCase(), req.body.password);
    if (fallbackUser && isDbConnectionError(err)) {
      console.warn(`Using demo login fallback because database connection failed: ${err.code}`);
      return sendLogin(res, fallbackUser, true);
    }

    console.error(err);
    res.status(500).json({ success: false, error: 'Login failed.' });
  }
});

// GET /api/v1/auth/me
router.get('/me', auth, async (req, res) => {
  try {
    if (req.user.demo) {
      const user = demoUsers.find(item => item.id === req.user.id);
      if (user) return res.json({ success: true, data: user });
    }

    const [rows] = await pool.query(
      `SELECT u.id, u.email, u.full_name, u.role, u.status, u.phone, u.profile_img, u.created_at,
              sp.business_name, sp.tagline, sp.logo_url
       FROM users u
       LEFT JOIN seller_profiles sp ON sp.seller_id = u.id
       WHERE u.id = ?`, [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, error: 'User not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Could not fetch profile.' });
  }
});

// PATCH /api/v1/auth/profile
router.patch('/profile', auth, async (req, res) => {
  try {
    const { full_name, phone, business_name, tagline } = req.body;
    await pool.query('UPDATE users SET full_name=?, phone=? WHERE id=?', [full_name, phone, req.user.id]);
    if (req.user.role === 'seller' && (business_name || tagline)) {
      await pool.query('UPDATE seller_profiles SET business_name=?, tagline=? WHERE seller_id=?', [business_name, tagline, req.user.id]);
    }
    res.json({ success: true, data: { message: 'Profile updated.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Update failed.' });
  }
});

// PATCH /api/v1/auth/password
router.patch('/password', auth, async (req, res) => {
  try {
    const { current_password, new_password } = req.body;
    const [rows] = await pool.query('SELECT password_hash FROM users WHERE id=?', [req.user.id]);
    const match = await bcrypt.compare(current_password, rows[0].password_hash);
    if (!match) return res.status(400).json({ success: false, error: 'Current password incorrect.' });
    const hash = await bcrypt.hash(new_password, 10);
    await pool.query('UPDATE users SET password_hash=? WHERE id=?', [hash, req.user.id]);
    res.json({ success: true, data: { message: 'Password changed.' } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Password change failed.' });
  }
});

module.exports = router;
