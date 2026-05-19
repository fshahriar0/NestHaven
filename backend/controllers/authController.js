const crypto = require('crypto');
const User   = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const sendEmail       = require('../utils/sendEmail');
const { processImages } = require('../config/cloudinary');

const generateAccessToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1h' });

const generateRefreshToken = () =>
  crypto.randomBytes(40).toString('hex');

const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

const REFRESH_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

// Minimal HTML escaper for user-controlled values placed inside email templates
const esc = (s) =>
  String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

// httpOnly cookie settings — Secure + SameSite=None in production for cross-origin
const cookieOptions = () => ({
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge:   REFRESH_EXPIRY_MS,
  path:     '/',
});

// clearCookie must match the same attributes used when the cookie was set,
// otherwise some browsers (Safari, Firefox strict) will not clear it.
const clearCookieOptions = () => ({
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  path:     '/',
});

// Shared user shape returned in auth responses
const userPayload = (user) => ({
  _id:                     user._id,
  name:                    user.name,
  email:                   user.email,
  role:                    user.role,
  emailVerified:           user.emailVerified,
  agentVerified:           user.agentVerified,
  agentVerificationStatus: user.agentVerificationStatus,
  avatar:                  user.avatar,
  phone:                   user.phone,
});

// ── Register ────────────────────────────────────────────────────────────────
const register = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { name, email, password, role, phone } = req.body;

    // Email enumeration fix: never confirm whether an address is registered.
    // If the email already exists, notify the owner silently and return the
    // same generic message as a successful registration.
    const existingUser = await User.findOne({ email, deletedAt: null });
    if (existingUser) {
      const loginUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/login`;
      const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/forgot-password`;
      sendEmail({
        to:      email,
        subject: 'NestHaven — Someone tried to register with your email',
        html: `
          <div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#0f0f0d;padding:40px;color:#f5f0e8">
            <h2 style="color:#c9a96e;font-weight:300;margin-bottom:8px">Unexpected registration attempt</h2>
            <p style="color:#e8dece;margin-bottom:24px">
              Hi ${esc(existingUser.name)}, someone tried to create a NestHaven account using your email address.
              If that was you and you forgot your password, you can reset it below.
              If you did not attempt this, no action is needed — your account is safe.
            </p>
            <a href="${loginUrl}" style="display:inline-block;background:#c9a96e;color:#0f0f0d;padding:12px 28px;text-decoration:none;font-weight:600;letter-spacing:1px;margin-right:8px">
              SIGN IN
            </a>
            <a href="${resetUrl}" style="display:inline-block;border:1px solid #c9a96e;color:#c9a96e;padding:12px 28px;text-decoration:none;font-weight:600;letter-spacing:1px">
              RESET PASSWORD
            </a>
          </div>`,
      }).catch(() => {});
      // Return the identical message — client cannot distinguish new vs existing
      return res.status(200).json({ message: 'Check your email to complete registration.' });
    }

    const allowedRoles   = ['buyer', 'seller', 'agent'];
    const safeRole       = allowedRoles.includes(role) ? role : 'buyer';
    const hashedPassword = await bcrypt.hash(password, 12);

    const rawVerifyToken    = crypto.randomBytes(32).toString('hex');
    const hashedVerifyToken = hashToken(rawVerifyToken);

    // Agents start as unverified and need admin approval
    const agentFields = safeRole === 'agent'
      ? { agentVerified: false, agentVerificationStatus: 'pending' }
      : {};

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role:     safeRole,
      phone:    phone || '',
      emailVerificationToken:   hashedVerifyToken,
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      ...agentFields,
    });

    const verifyUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/verify-email/${rawVerifyToken}`;
    try {
      await sendEmail({
        to:      user.email,
        subject: 'Verify your NestHaven account',
        html: `
          <div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#0f0f0d;padding:40px;color:#f5f0e8">
            <h2 style="color:#c9a96e;font-weight:300;margin-bottom:8px">Welcome to NestHaven</h2>
            <p style="color:#e8dece;margin-bottom:24px">Hi ${esc(user.name)}, please verify your email to activate your account.</p>
            <a href="${verifyUrl}" style="display:inline-block;background:#c9a96e;color:#0f0f0d;padding:12px 28px;text-decoration:none;font-weight:600;letter-spacing:1px">
              VERIFY EMAIL
            </a>
            <p style="color:#888;font-size:12px;margin-top:24px">Link expires in 24 hours. If you did not sign up, ignore this email.</p>
          </div>`,
      });
    } catch (emailErr) {
      console.error('Verification email failed:', emailErr.message);
    }

    const accessToken = generateAccessToken(user._id);
    const rawRefresh  = generateRefreshToken();
    user.refreshToken        = hashToken(rawRefresh);
    user.refreshTokenExpires = new Date(Date.now() + REFRESH_EXPIRY_MS);
    await user.save();

    res.cookie('nhRefresh', rawRefresh, cookieOptions());
    res.status(201).json({ ...userPayload(user), token: accessToken });
  } catch (err) {
    next(err);
  }
};

// ── Login ────────────────────────────────────────────────────────────────────
const login = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email, deletedAt: null });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const accessToken = generateAccessToken(user._id);
    const rawRefresh  = generateRefreshToken();
    user.refreshToken        = hashToken(rawRefresh);
    user.refreshTokenExpires = new Date(Date.now() + REFRESH_EXPIRY_MS);
    await user.save();

    res.cookie('nhRefresh', rawRefresh, cookieOptions());
    res.json({ ...userPayload(user), token: accessToken });
  } catch (err) {
    next(err);
  }
};

// ── Get profile ──────────────────────────────────────────────────────────────
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select(
      '-password -refreshToken -emailVerificationToken -passwordResetToken'
    );
    if (!user || user.deletedAt) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    next(err);
  }
};

// ── Refresh access token ─────────────────────────────────────────────────────
// Returns both the new token AND the user profile so the frontend can restore
// full auth state on app mount from the httpOnly cookie alone (no localStorage).
const refreshAccessToken = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.nhRefresh;
    if (!refreshToken) return res.status(401).json({ message: 'Refresh token required' });

    const hashed = hashToken(refreshToken);
    const user   = await User.findOne({
      refreshToken:        hashed,
      refreshTokenExpires: { $gt: Date.now() },
      deletedAt:           null,
    });

    if (!user) return res.status(401).json({ message: 'Invalid or expired refresh token' });

    // Rotate refresh token
    const rawRefresh         = generateRefreshToken();
    user.refreshToken        = hashToken(rawRefresh);
    user.refreshTokenExpires = new Date(Date.now() + REFRESH_EXPIRY_MS);
    await user.save();

    res.cookie('nhRefresh', rawRefresh, cookieOptions());
    res.json({ token: generateAccessToken(user._id), user: userPayload(user) });
  } catch (err) {
    next(err);
  }
};

// ── Verify email ─────────────────────────────────────────────────────────────
const verifyEmail = async (req, res, next) => {
  try {
    const hashed = hashToken(req.params.token);
    const user   = await User.findOne({
      emailVerificationToken:   hashed,
      emailVerificationExpires: { $gt: Date.now() },
      deletedAt:                null,
    });

    if (!user) return res.status(400).json({ message: 'Invalid or expired verification link' });

    user.emailVerified            = true;
    user.emailVerificationToken   = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    res.json({ message: 'Email verified successfully' });
  } catch (err) {
    next(err);
  }
};

// ── Forgot password ───────────────────────────────────────────────────────────
const forgotPassword = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email, deletedAt: null });
    // Always respond 200 to prevent email enumeration
    if (!user) return res.json({ message: 'If that email exists, a reset link has been sent' });

    const rawToken          = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken   = hashToken(rawToken);
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 h
    await user.save();

    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${rawToken}`;
    try {
      await sendEmail({
        to:      user.email,
        subject: 'Reset your NestHaven password',
        html: `
          <div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#0f0f0d;padding:40px;color:#f5f0e8">
            <h2 style="color:#c9a96e;font-weight:300;margin-bottom:8px">Password Reset</h2>
            <p style="color:#e8dece;margin-bottom:24px">You requested a password reset. This link expires in 1 hour.</p>
            <a href="${resetUrl}" style="display:inline-block;background:#c9a96e;color:#0f0f0d;padding:12px 28px;text-decoration:none;font-weight:600;letter-spacing:1px">
              RESET PASSWORD
            </a>
            <p style="color:#888;font-size:12px;margin-top:24px">If you did not request this, ignore this email — your password will not change.</p>
          </div>`,
      });
    } catch (emailErr) {
      console.error('Reset email failed:', emailErr.message);
    }

    res.json({ message: 'If that email exists, a reset link has been sent' });
  } catch (err) {
    next(err);
  }
};

// ── Update profile ────────────────────────────────────────────────────────────
const updateProfile = async (req, res, next) => {
  try {
    const updates = {};
    const { name, phone } = req.body;
    if (name?.trim())        updates.name  = name.trim();
    if (phone !== undefined) updates.phone = (phone || '').trim();
    if (req.file) {
      const [url] = await processImages([req.file]);
      updates.avatar = url;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id, updates, { new: true, runValidators: true }
    ).select('-password -refreshToken -emailVerificationToken -passwordResetToken');

    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    next(err);
  }
};

// ── Logout ────────────────────────────────────────────────────────────────────
const logout = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.nhRefresh;
    if (refreshToken) {
      const hashed = hashToken(refreshToken);
      await User.findOneAndUpdate(
        { refreshToken: hashed, deletedAt: null },
        { $unset: { refreshToken: '', refreshTokenExpires: '' } }
      );
    }
    // Must match the same attributes the cookie was set with, or browsers won't clear it
    res.clearCookie('nhRefresh', clearCookieOptions());
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

// ── Resend verification email ─────────────────────────────────────────────────
const resendVerification = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user || user.deletedAt) return res.status(404).json({ message: 'User not found' });
    if (user.emailVerified) return res.status(400).json({ message: 'Email already verified' });

    // Cooldown: don't allow resend if a token was issued in the last 2 minutes
    if (user.emailVerificationExpires) {
      const issued = new Date(user.emailVerificationExpires) - 24 * 60 * 60 * 1000;
      if (Date.now() - issued < 2 * 60 * 1000) {
        return res.status(429).json({ message: 'Please wait 2 minutes before requesting another email.' });
      }
    }

    const rawToken    = crypto.randomBytes(32).toString('hex');
    const hashedToken = hashToken(rawToken);
    user.emailVerificationToken   = hashedToken;
    user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    const verifyUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/verify-email/${rawToken}`;
    try {
      await sendEmail({
        to:      user.email,
        subject: 'Verify your NestHaven account',
        html: `
          <div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#0f0f0d;padding:40px;color:#f5f0e8">
            <h2 style="color:#c9a96e;font-weight:300;margin-bottom:8px">Verify your email</h2>
            <p style="color:#e8dece;margin-bottom:24px">Hi ${esc(user.name)}, here is your new verification link. It expires in 24 hours.</p>
            <a href="${verifyUrl}" style="display:inline-block;background:#c9a96e;color:#0f0f0d;padding:12px 28px;text-decoration:none;font-weight:600;letter-spacing:1px">
              VERIFY EMAIL
            </a>
            <p style="color:#888;font-size:12px;margin-top:24px">If you did not request this, ignore this email.</p>
          </div>`,
      });
    } catch (emailErr) {
      console.error('Resend verification email failed:', emailErr.message);
      return res.status(500).json({ message: 'Failed to send verification email. Please try again later.' });
    }

    res.json({ message: 'Verification email sent. Check your inbox.' });
  } catch (err) {
    next(err);
  }
};

// ── Reset password ────────────────────────────────────────────────────────────
const resetPassword = async (req, res, next) => {
  try {
    const hashed = hashToken(req.params.token);
    const user   = await User.findOne({
      passwordResetToken:   hashed,
      passwordResetExpires: { $gt: Date.now() },
      deletedAt:            null,
    });

    if (!user) return res.status(400).json({ message: 'Invalid or expired reset link' });

    user.password             = await bcrypt.hash(req.body.password, 12);
    user.passwordResetToken   = undefined;
    user.passwordResetExpires = undefined;
    // Invalidate all sessions after password change
    user.refreshToken         = undefined;
    user.refreshTokenExpires  = undefined;
    await user.save();

    res.clearCookie('nhRefresh', clearCookieOptions());
    res.json({ message: 'Password reset successful. Please log in.' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  refreshAccessToken,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
};
