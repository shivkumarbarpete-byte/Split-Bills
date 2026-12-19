// JWT auth middleware: reads Bearer token, verifies it, and sets req.user.id.
const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (!token) {
    return res.status(401).json({ message: 'Token missing' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: String(payload.id) };
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};
