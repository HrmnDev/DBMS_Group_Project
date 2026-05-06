const jwt = require('jsonwebtoken');

const jwtSecret = () => process.env.JWT_SECRET || 'shopmart_dev_secret_change_me';

const auth = (req, res, next) => {
  const header = req.headers['authorization'];
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'No token provided.' });
  }
  const token = header.split(' ')[1];
  try {
    const payload = jwt.verify(token, jwtSecret());
    req.user = payload; // { id, email, role }
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Token invalid or expired.' });
  }
};

module.exports = auth;
