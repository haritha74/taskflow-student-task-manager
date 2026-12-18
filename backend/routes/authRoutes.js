import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { currentUser, login, logout, register } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { sendApiError } from '../utils/apiResponse.js';

const router = Router();
const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => sendApiError(res, 429, 'RATE_LIMITED', 'Too many sign-in attempts. Wait a few minutes and try again.')
});

router.post('/register', authLimit, register);
router.post('/login', authLimit, login);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, currentUser);

export default router;
