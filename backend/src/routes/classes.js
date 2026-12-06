import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.js';
import { listClasses, createClass, deleteClass } from '../services/classService.js';
import { AppError } from '../utils/errors.js';

const router = Router();

const dateField = (label) =>
  z
    .string({ required_error: `${label} kötelező.` })
    .refine((s) => !Number.isNaN(Date.parse(s)), `${label} érvénytelen dátum.`)
    .transform((s) => new Date(s));

const createSchema = z
  .object({
    subject: z.string({ required_error: 'A tantárgy kötelező.' }).trim().min(1, 'A tantárgy kötelező.').max(100),
    teacher: z.string({ required_error: 'A tanár neve kötelező.' }).trim().min(1, 'A tanár neve kötelező.').max(100),
    room: z.string({ required_error: 'A terem kötelező.' }).trim().min(1, 'A terem kötelező.').max(50),
    startTime: dateField('A kezdési időpont'),
    endTime: dateField('A befejezési időpont'),
    capacity: z
      .number({ required_error: 'A kapacitás kötelező.', invalid_type_error: 'A kapacitás szám legyen.' })
      .int('A kapacitás egész szám legyen.')
      .min(1, 'A kapacitás legalább 1 legyen.')
      .max(1000, 'A kapacitás legfeljebb 1000 lehet.'),
  })
  .refine((d) => d.endTime > d.startTime, {
    message: 'A befejezés időpontjának a kezdés után kell lennie.',
    path: ['endTime'],
  });

export const parseId = (raw) => {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'Érvénytelen azonosító.', 'BAD_ID');
  return id;
};

router.use(authenticate);

router.get('/', (req, res) => {
  res.json(listClasses(req.user.id));
});

router.post('/', requireRole('admin'), (req, res) => {
  const data = createSchema.parse(req.body);
  res.status(201).json(createClass(data));
});

router.delete('/:id', requireRole('admin'), (req, res) => {
  deleteClass(parseId(req.params.id));
  res.status(204).end();
});

export default router;
