// Purpose: Authenticate bearer-token or cookie requests and attach the current database user.
const jwt = require('jsonwebtoken');
const db = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';

function getTokenFromHeaderOrCookie(req) {
  // Prefer an Authorization bearer token, then fall back to the session cookie.
  const auth = req.headers.authorization;
  if (auth) {
    const parts = auth.split(' ');
    if (parts.length === 2 && parts[0] === 'Bearer') return parts[1];
  }

  const cookieHeader = req.headers.cookie; // simple parsing to avoid extra dependency
  if (cookieHeader) {
    const parts = cookieHeader.split(';').map(p => p.trim());
    for (const p of parts) {
      if (p.startsWith('token=')) return p.slice('token='.length);
    }
  }
  return null;
}

module.exports = async function (req, res, next) {
  // Verify the token, reload the account, and reject requests without a valid user.
  const token = getTokenFromHeaderOrCookie(req);
  if (!token) return res.status(401).json({ error: 'No token provided' });

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  const userID = payload !== null && typeof payload === 'object'
    ? payload.userID ?? payload.userid ?? payload.id
    : null;
  if (!Number.isInteger(userID)) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  const user = await db.user.findByPk(userID);
  if (!user) return res.status(401).json({ error: 'Invalid token' });

  req.user = { id: user.userID, email: user.email, role:user.role };
  return next();
};
