const bcrypt = require('bcrypt');
const User = require('../models/User');
const Setting = require('../models/Setting');
const AppError = require('../utils/AppError');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require('../utils/tokens');

const BCRYPT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ACTIVE_SESSIONS = 5;

function pruneAndAddRefreshToken(user, refreshToken) {
  const now = Date.now();
  const active = (user.refreshTokens || []).filter((t) => t.expiresAt.getTime() > now);
  active.push({
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(now + REFRESH_TTL_MS),
  });
  user.refreshTokens = active.slice(-MAX_ACTIVE_SESSIONS);
}

async function register({ name, email, password, timezone }) {
  const settings = await Setting.getGlobal();
  if (!settings.registrationEnabled) {
    throw new AppError(403, 'REGISTRATION_DISABLED', 'New user registration is currently disabled');
  }

  const normalizedEmail = email.toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = new User({
    name,
    email: normalizedEmail,
    passwordHash,
    role: 'user',
    timezone: timezone || 'UTC',
    lastLoginAt: new Date(),
  });

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  pruneAndAddRefreshToken(user, refreshToken);
  await user.save();

  return { user: user.toSafeJSON(), accessToken, refreshToken };
}

async function login({ email, password }) {
  const normalizedEmail = email.toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash +refreshTokens');

  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (user.isDisabled) {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'Your account has been disabled');
  }

  if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
    const minsLeft = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
    throw new AppError(
      423,
      'ACCOUNT_LOCKED',
      `Too many failed attempts. Try again in ${minsLeft} minute(s).`
    );
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    user.failedLoginAttempts += 1;
    if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
      user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
      user.failedLoginAttempts = 0;
    }
    await user.save();
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  user.lastLoginAt = new Date();

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  pruneAndAddRefreshToken(user, refreshToken);
  await user.save();

  return { user: user.toSafeJSON(), accessToken, refreshToken };
}

async function refreshSession(rawRefreshToken) {
  if (!rawRefreshToken) {
    throw new AppError(401, 'NO_REFRESH_TOKEN', 'Refresh token missing');
  }

  let payload;
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired');
  }

  const user = await User.findById(payload.sub).select('+refreshTokens');
  if (!user || user.isDisabled) {
    throw new AppError(401, 'UNAUTHORIZED', 'Session is no longer valid');
  }

  const incomingHash = hashToken(rawRefreshToken);
  const matchIndex = user.refreshTokens.findIndex((t) => t.tokenHash === incomingHash);

  if (matchIndex === -1) {
    user.refreshTokens = [];
    await user.save();
    throw new AppError(401, 'TOKEN_REUSE_DETECTED', 'Session revoked due to token reuse');
  }

  user.refreshTokens.splice(matchIndex, 1);

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  pruneAndAddRefreshToken(user, refreshToken);
  await user.save();

  return { user: user.toSafeJSON(), accessToken, refreshToken };
}

async function logout(rawRefreshToken) {
  if (!rawRefreshToken) return;
  try {
    const payload = verifyRefreshToken(rawRefreshToken);
    const user = await User.findById(payload.sub).select('+refreshTokens');
    if (!user) return;
    const incomingHash = hashToken(rawRefreshToken);
    user.refreshTokens = user.refreshTokens.filter((t) => t.tokenHash !== incomingHash);
    await user.save();
  } catch {
    // Ignore expired/invalid token on logout
  }
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash +refreshTokens');
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Current password is incorrect');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.refreshTokens = [];
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  pruneAndAddRefreshToken(user, refreshToken);
  await user.save();

  return { user: user.toSafeJSON(), accessToken, refreshToken };
}

async function updateProfile(userId, { name, timezone }) {
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (timezone !== undefined) updates.timezone = timezone;

  const user = await User.findByIdAndUpdate(userId, updates, {
    new: true,
    runValidators: true,
  });
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }
  return user.toSafeJSON();
}

module.exports = {
  register,
  login,
  refreshSession,
  logout,
  changePassword,
  updateProfile,
};
