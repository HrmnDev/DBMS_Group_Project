require('dotenv').config();
const express  = require('express');
const cors     = require('cors');

const app = express();

// ── Middleware ──────────────────────────────────────────────
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Routes ──────────────────────────────────────────────────
app.use('/api/v1/auth',     require('./routes/auth'));
app.use('/api/v1/products', require('./routes/products'));
app.use('/api/v1/cart',     require('./routes/cart'));
app.use('/api/v1/orders',   require('./routes/orders'));
app.use('/api/v1/reviews',  require('./routes/reviews'));
app.use('/api/v1/seller',   require('./routes/seller'));
app.use('/api/v1/admin',    require('./routes/admin'));
app.use('/api/v1/wishlist', require('./routes/wishlist'));

// ── Health check ─────────────────────────────────────────────
app.get('/api/v1/health', (_, res) => res.json({ status: 'ok' }));

// ── 404 handler ──────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ success: false, error: 'Route not found.' }));

// ── Global error handler ─────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ success: false, error: err.message || 'Internal server error.' });
});

// ── Start ─────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
