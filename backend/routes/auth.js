const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');
const User = require('../models/User');
// Google OAuth client
const { OAuth2Client } = require('google-auth-library');
// Updated to include client secret and redirect URI for server-side OAuth code flow
const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

// Define the single authorized admin email
const AUTHORIZED_ADMIN_EMAIL = 'admin@hrsystem.com';

// @route   POST api/auth/register
// @desc    Register a user
// @access  Public
router.post('/register', async (req, res) => {
  const { name, email, password, role, department, position } = req.body;

  try {
    // Check if user exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    // Restrict admin role to only one specific email
    if (role === 'admin' && email !== AUTHORIZED_ADMIN_EMAIL) {
      return res.status(403).json({ 
        msg: 'Admin access is restricted. Only the authorized administrator can have admin privileges.' 
      });
    }

    // Create new user
    user = new User({
      name,
      email,
      password,
      role,
      department,
      position
    });

    await user.save();

    // Create JWT
    const payload = {
      user: {
        id: user.id,
        role: user.role
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET || 'hrsystemsecret',
      { expiresIn: '24h' },
      (err, token) => {
        if (err) throw err;
        res.json({ token });
      }
    );
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    // Additional security: Restrict admin login to only authorized admin
    if (user.role === 'admin' && email !== AUTHORIZED_ADMIN_EMAIL) {
      return res.status(403).json({ 
        msg: 'Admin access is restricted. Unauthorized admin account detected.' 
      });
    }

    // Create JWT
    const payload = {
      user: {
        id: user.id,
        role: user.role
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET || 'hrsystemsecret',
      { expiresIn: '24h' },
      (err, token) => {
        if (err) throw err;
        res.json({ token });
      }
    );
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/auth/google
// @desc    Authenticate via Google ID token & get JWT
// @access  Public
router.post('/google', async (req, res) => {
  const { credential } = req.body; // Google ID token from client
  if (!credential) {
    return res.status(400).json({ msg: 'Missing Google credential' });
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    const payload = ticket.getPayload();
    const { sub, email, name } = payload;

    if (!email) {
      return res.status(400).json({ msg: 'Google account must have an email' });
    }

    let user = await User.findOne({ $or: [{ googleId: sub }, { email }] });
    if (!user) {
      user = new User({
        name: name || email,
        email,
        role: 'employee',
        googleId: sub
      });
      await user.save();
    } else if (!user.googleId) {
      user.googleId = sub;
      await user.save();
    }

    // Admin restriction check
    if (user.role === 'admin' && email !== AUTHORIZED_ADMIN_EMAIL) {
      return res.status(403).json({ 
        msg: 'Admin access is restricted. Unauthorized admin account detected.' 
      });
    }

    const tokenPayload = { user: { id: user.id, role: user.role } };
    jwt.sign(
      tokenPayload,
      process.env.JWT_SECRET || 'hrsystemsecret',
      { expiresIn: '24h' },
      (err, token) => {
        if (err) throw err;
        return res.json({ token });
      }
    );
  } catch (err) {
    console.error('Google auth error:', err.message);
    return res.status(401).json({ msg: 'Google authentication failed' });
  }
});

// Server-side OAuth 2.0 code flow to avoid JavaScript origin restrictions
// @route   GET api/auth/google/start
// @desc    Redirect user to Google OAuth consent screen
// @access  Public
router.get('/google/start', (req, res) => {
  // Ensure server-side OAuth is configured
  if (!process.env.GOOGLE_CLIENT_SECRET || !process.env.GOOGLE_REDIRECT_URI) {
    return res.status(500).json({ msg: 'Google OAuth is not configured on the server' });
  }

  const front = req.query.front || 'http://localhost:3000';
  const state = Buffer.from(JSON.stringify({ front })).toString('base64');

  const url = googleClient.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['openid', 'email', 'profile'],
    state,
    // Explicitly set redirect_uri; must match Google Cloud Console exactly
    redirect_uri: process.env.GOOGLE_REDIRECT_URI
  });

  console.log('Google OAuth start URL using redirect_uri:', process.env.GOOGLE_REDIRECT_URI);
  return res.redirect(url);
});

// @route   GET api/auth/google/callback
// @desc    Handle OAuth callback, create/login user, then redirect back with JWT
// @access  Public
router.get('/google/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code) {
      return res.status(400).send('Missing authorization code');
    }

    // Exchange code for tokens using the same redirect_uri
    const { tokens } = await googleClient.getToken({
      code,
      redirect_uri: process.env.GOOGLE_REDIRECT_URI
    });

    // tokens.id_token contains a JWT we can verify to get user profile
    const ticket = await googleClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    const payload = ticket.getPayload();
    const { sub, email, name } = payload;

    if (!email) {
      return res.status(400).send('Google account must have an email');
    }

    let user = await User.findOne({ $or: [{ googleId: sub }, { email }] });
    if (!user) {
      user = new User({
        name: name || email,
        email,
        role: 'employee',
        googleId: sub
      });
      await user.save();
    } else if (!user.googleId) {
      user.googleId = sub;
      await user.save();
    }

    if (user.role === 'admin' && email !== AUTHORIZED_ADMIN_EMAIL) {
      return res.status(403).send('Admin access is restricted. Unauthorized admin account detected.');
    }

    const tokenPayload = { user: { id: user.id, role: user.role } };
    const jwtToken = await new Promise((resolve, reject) => {
      jwt.sign(
        tokenPayload,
        process.env.JWT_SECRET || 'hrsystemsecret',
        { expiresIn: '24h' },
        (err, token) => (err ? reject(err) : resolve(token))
      );
    });

    const parsedState = state ? JSON.parse(Buffer.from(state, 'base64').toString()) : {};
    const front = parsedState.front || 'http://localhost:3000';
    const redirectUrl = `${front}/login?token=${encodeURIComponent(jwtToken)}`;

    return res.redirect(redirectUrl);
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    return res.status(500).send(`Google OAuth failed: ${err?.message || 'Unknown error'}`);
  }
});

// @route   GET api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT api/auth/password
// @desc    Change current user's password
// @access  Private
router.put('/password', auth, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ msg: 'oldPassword and newPassword are required' });
    }

    const user = await User.findById(req.user.id);
    if (!user || !user.password) {
      return res.status(400).json({ msg: 'Password change not available for this account' });
    }

    const isMatch = await user.comparePassword(oldPassword);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Old password is incorrect' });
    }

    user.password = newPassword; // pre-save hook hashes
    await user.save();
    return res.json({ msg: 'Password updated successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;