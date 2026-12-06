import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { register, cancel, mySchedule } from '../services/registrationService.js';
import { parseId } from './classes.js';

const router = Router();

router.use(authenticate, requireRole('visitor'));

// Saját menetrend
router.get('/me', (req, res) => {
  res.json(mySchedule(req.user.id));
});

// Jelentkezés órára
router.post('/:classId', (req, res) => {
  const reg = register(req.user.id, parseId(req.params.classId));
  res.status(201).json(reg);
});

// Jelentkezés visszamondása
router.delete('/:classId', (req, res) => {
  cancel(req.user.id, parseId(req.params.classId));
  res.status(204).end();
});

export default router;
