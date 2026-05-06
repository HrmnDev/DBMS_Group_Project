/**
 * Returns middleware that allows only users with the specified role(s).
 * Usage: roleCheck('admin') or roleCheck('seller', 'admin')
 */
const roleCheck = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Not authenticated.' });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, error: 'Access denied.' });
  }
  next();
};

module.exports = roleCheck;
