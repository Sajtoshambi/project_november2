import { Router } from 'express';
import { z } from 'zod';
import { registerVisitor, login } from '../services/authService.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  email: z.string({ required_error: 'Az e-mail cím kötelező.' }).email('Érvénytelen e-mail cím.'),
  password: z
    .string({ required_error: 'A jelszó kötelező.' })
    .min(8, 'A jelszónak legalább 8 karakter hosszúnak kell lennie.')
    .max(72, 'A jelszó legfeljebb 72 karakter lehet.'),
  name: z
    .string({ required_error: 'A név kötelező.' })
    .trim()
    .min(2, 'A név legalább 2 karakter legyen.')
    .max(100, 'A név legfeljebb 100 karakter lehet.'),
});

const loginSchema = z.object({
  email: z.string({ required_error: 'Az e-mail cím kötelező.' }),
  password: z.string({ required_error: 'A jelszó kötelező.' }),
});

router.post('/register', (req, res) => {
  const data = registerSchema.parse(req.body);
  res.status(201).json(registerVisitor(data));
});

router.post('/login', (req, res) => {
  const data = loginSchema.parse(req.body);
  res.json(login(data));
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

export default router;
