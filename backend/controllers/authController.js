import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { cookieOptions } from '../middleware/authMiddleware.js';
import { sendApiError } from '../utils/apiResponse.js';

const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email });
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function issueSession(user, res) {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    subject: user.id,
    issuer: 'taskflow',
    expiresIn: '8h'
  });
  res.cookie('taskflow_session', token, cookieOptions());
  return res.json({ user: publicUser(user) });
}

export async function register(req, res, next) {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (name.length < 2 || name.length > 60) return sendApiError(res, 400, 'VALIDATION_ERROR', 'Name must be between 2 and 60 characters.');
    if (email.length > 254 || !emailPattern.test(email)) return sendApiError(res, 400, 'VALIDATION_ERROR', 'Enter a valid email address.');
    if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) return sendApiError(res, 400, 'VALIDATION_ERROR', 'Password must be at least 8 characters and no more than 72 UTF-8 bytes.');

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash });
    return issueSession(user, res.status(201));
  } catch (error) {
    if (error.code === 11000) return sendApiError(res, 409, 'EMAIL_IN_USE', 'An account with this email already exists.');
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!emailPattern.test(email) || !password || Buffer.byteLength(password, 'utf8') > 72) return sendApiError(res, 401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) return sendApiError(res, 401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    return issueSession(user, res);
  } catch (error) { next(error); }
}

export async function currentUser(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return sendApiError(res, 401, 'ACCOUNT_UNAVAILABLE', 'Your account is no longer available. Please sign in again.');
    res.json({ user: publicUser(user) });
  } catch (error) { next(error); }
}

export function logout(req, res) {
  const { maxAge, ...options } = cookieOptions();
  res.clearCookie('taskflow_session', options);
  res.status(204).end();
}
