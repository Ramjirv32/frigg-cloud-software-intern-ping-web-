const crypto = require('crypto');
const AppError = require('../utils/AppError');
const { CSRF_COOKIE } = require('../utils/tokens');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || typeof headerToken !== 'string') {
    return next(new AppError(403, 'CSRF_INVALID', 'Missing CSRF token'));
  }

  const a = Buffer.from(cookieToken);
  const b = Buffer.from(headerToken);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return next(new AppError(403, 'CSRF_INVALID', 'Invalid CSRF token'));
  }

  return next();
}

module.exports = { csrfProtection };
