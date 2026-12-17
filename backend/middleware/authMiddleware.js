import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next) {
  const token = req.cookies?.taskflow_session;
  if (!token) return res.status(401).json({ message: 'Please sign in to continue.' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'taskflow' });
    req.user = { id: payload.sub };
    next();
  } catch {
    res.clearCookie('taskflow_session', cookieOptions());
    return res.status(401).json({ message: 'Your session expired. Please sign in again.' });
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
