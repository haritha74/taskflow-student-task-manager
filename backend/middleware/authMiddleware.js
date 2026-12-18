import jwt from 'jsonwebtoken';
import { sendApiError } from '../utils/apiResponse.js';

export function requireAuth(req, res, next) {
  const token = req.cookies?.taskflow_session;
  if (!token) return sendApiError(res, 401, 'AUTH_REQUIRED', 'Please sign in to continue.');

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'taskflow' });
    req.user = { id: payload.sub };
    next();
  } catch {
    res.clearCookie('taskflow_session', cookieOptions());
    return sendApiError(res, 401, 'SESSION_EXPIRED', 'Your session expired. Please sign in again.');
  }
}

export function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 8 * 60 * 60 * 1000
  };
}
