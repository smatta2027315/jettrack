// Purpose: Provide account registration, sign-in, session restoration, and sign-out endpoints.
const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const db = require('../../models');
const User = db.user;

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';

function setTokenCookie(res, token) {
  // Store the signed session token in an HTTP-only cookie with environment-appropriate transport.
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie('token', token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });
}

// Create a pending account after checking required fields and hashing its password.
router.post('/register', async (req, res) => {
  try {
    const { email, password, first_name, last_name } = req.body;

    if (!email || !password || !first_name || !last_name) {
      return res.status(400).json({
        error: 'Email, password, first name, and last name are required'
      });
    }

    const existing = await User.findOne({ where: { email } });

    if (existing) {
      return res.status(409).json({ error: 'Email already in use' });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      email,
      password_hash: hashed,
      first_name,
      last_name,
      role: null,
      accountActiv: 1,
      accountStatus: 'pending'
    });

    return res.status(201).json({
      message: 'Account created. Awaiting approval.',
      user: {
        userID: user.userID,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        accountStatus: user.accountStatus
      }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});



// Validate credentials, issue a signed token, and return the authenticated user's details.
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const user = await User.findOne({ where: { email } });
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const match = await bcrypt.compare(password, user.password_hash || '');
  if (!match) return res.status(401).json({ error: 'Invalid credentials' });

  // Mark an assigned account active only after its owner successfully signs in.
  if (user.role && user.accountStatus === 'pending') {
    await user.update({ accountStatus: 'active' });
  }

  const token = jwt.sign({ userID: user.userID, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  setTokenCookie(res, token);
  return res.json({ user: { userid: user.userID, email: user.email, first_name: user.first_name, last_name: user.last_name, role: user.role, accountStatus: user.accountStatus } });
});

// Return the signed-in account so the frontend can restore its authentication context.
const auth = require('../../middleware/auth');
router.get('/me', auth, async (req, res) => {
  const user = await User.findByPk(req.user.id, { attributes: ['userID','email','first_name','last_name','accountStatus','role'] });
  if (!user) return res.status(404).json({ error: 'User not found' });
  return res.json({ user });
});

// Clear the session cookie to sign the current user out.
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  return res.json({ ok: true });
});

module.exports = router;
