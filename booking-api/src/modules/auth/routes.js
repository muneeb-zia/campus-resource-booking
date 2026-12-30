import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { query } from '../../db/index.js';
import { unauthorized } from '../../errors.js';
import { logger } from '../../logger.js';
import { signToken } from '../../middleware/auth.js';
import { parse } from '../../middleware/validate.js';

const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, 'Username is required').max(60),
  password: z.string().min(1, 'Password is required').max(72),
});

// Counts failed attempts per username. All web logins arrive from the Next.js server, so a limit
// per IP address would lock every user out together.
const loginLimiter = rateLimit({
  windowMs: 60_000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => `login:${String(req.body?.username ?? '').trim().toLowerCase().slice(0, 60)}`,
  message: { error: { status: 429, code: 'TOO_MANY_ATTEMPTS', message: 'Too many failed logins. Try again in a minute.', details: [] } },
});

// Compared against when the username does not exist, so both failures take the same time.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', 10);

const router = Router();

// POST /api/v1/auth/login → 200 { accessToken, user } | 401 | 422
router.post('/login', loginLimiter, async (req, res) => {
  const { username, password } = parse(loginSchema, req.body);
  const { rows } = await query('SELECT * FROM users WHERE username = $1', [username]);
  const user = rows[0];
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) throw unauthorized('Invalid username or password');

  logger.info({ event: 'auth.login', userId: user.id, role: user.role }, 'login succeeded');
  res.set('Cache-Control', 'no-store').json({
    accessToken: signToken(user),
    user: { id: user.id, username: user.username, name: user.name, role: user.role },
  });
});

export default router;
