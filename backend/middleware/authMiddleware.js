const jwt  = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    const token   = auth.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await User.findById(decoded.id).select(
      '-password -refreshToken -emailVerificationToken -passwordResetToken'
    );

    if (!user || user.deletedAt) {
      return res.status(401).json({ message: 'User no longer exists' });
    }

    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Not authorized, token invalid or expired' });
  }
};

const authorizeRoles = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return res.status(403).json({
      message: `Access denied. Required role: ${roles.join(' or ')}`,
    });
  }
  next();
};

// Like protect, but does not reject unauthenticated requests — attaches req.user if a
// valid Bearer token is present, otherwise calls next() silently. Used on public
// endpoints that have different behaviour for authenticated vs anonymous visitors.
const optionalProtect = async (req, res, next) => {
  try {
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) return next();
    const token   = auth.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await User.findById(decoded.id).select(
      '-password -refreshToken -emailVerificationToken -passwordResetToken'
    );
    if (user && !user.deletedAt) req.user = user;
  } catch { /* invalid / expired token — proceed as guest */ }
  next();
};

module.exports = { protect, authorizeRoles, optionalProtect };
