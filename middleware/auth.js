const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = (...roles) => async (req, res, next) => {
  let payload;
  try {
    payload = jwt.verify((req.headers.authorization || '').split(' ')[1], process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Please log in' });
  }
  req.user = await User.findById(payload.id);
  if (!req.user) return res.status(401).json({ message: 'Please log in' });
  if (req.user.suspended) return res.status(403).json({ message: 'Account suspended' });
  if (roles.length && !roles.includes(req.user.role)) return res.status(403).json({ message: 'Access denied' });
  next();
};

