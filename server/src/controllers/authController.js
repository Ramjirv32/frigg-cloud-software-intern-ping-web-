const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const {
  REFRESH_COOKIE,
  setAuthCookies,
  clearAuthCookies,
  issueCsrfCookie,
} = require('../utils/tokens');

const getCsrfToken = (req, res) => {
  const csrfToken = issueCsrfCookie(res);
  return sendSuccess(res, { data: { csrfToken } });
};

const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.register(req.body);
  setAuthCookies(res, accessToken, refreshToken);
  issueCsrfCookie(res);
  return sendSuccess(res, { statusCode: 201, message: 'Account created', data: { user } });
});

const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.login(req.body);
  setAuthCookies(res, accessToken, refreshToken);
  issueCsrfCookie(res);
  return sendSuccess(res, { message: 'Logged in', data: { user } });
});

const refresh = asyncHandler(async (req, res) => {
  try {
    const { user, accessToken, refreshToken } = await authService.refreshSession(
      req.cookies?.[REFRESH_COOKIE]
    );
    setAuthCookies(res, accessToken, refreshToken);
    return sendSuccess(res, { message: 'Session refreshed', data: { user } });
  } catch (err) {
    clearAuthCookies(res);
    throw err;
  }
});

const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.cookies?.[REFRESH_COOKIE]);
  clearAuthCookies(res);
  return sendSuccess(res, { message: 'Logged out' });
});

const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, { data: { user: req.user.toSafeJSON() } });
});

const changePassword = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.changePassword(
    req.user._id,
    req.body
  );
  setAuthCookies(res, accessToken, refreshToken);
  return sendSuccess(res, { message: 'Password updated', data: { user } });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user._id, req.body);
  return sendSuccess(res, { message: 'Profile updated', data: { user } });
});

module.exports = {
  getCsrfToken,
  register,
  login,
  refresh,
  logout,
  me,
  changePassword,
  updateProfile,
};
