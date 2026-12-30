import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../../middleware/auth.js';
import { parse, parseId } from '../../middleware/validate.js';
import { TRANSITIONS, changeStatus, createBooking, listAll, listByStudent } from './service.js';

const createSchema = z.object({
  resourceId: z.int('Choose the equipment').positive('Choose the equipment').max(2147483647),
  units: z.int('Units must be a whole number').min(1, 'Request at least 1 unit').max(1000, 'Request at most 1000 units'),
});
const statusSchema = z.object({ status: z.enum(['confirmed', 'completed', 'cancelled']) });
const listSchema = z.object({ status: z.enum(Object.keys(TRANSITIONS)).optional() });

const router = Router();
router.use(authenticate);
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store'); // bookings are personal
  next();
});

// POST /api/v1/bookings   student only → 201 | 409 | 422
router.post('/', authorize('student'), async (req, res) => {
  const input = parse(createSchema, req.body);
  const booking = await createBooking({ ...input, studentId: req.user.id });
  res.status(201).json({ data: booking });
});

// GET /api/v1/bookings/mine   student only
router.get('/mine', authorize('student'), async (req, res) => {
  res.json({ data: await listByStudent(req.user.id) });
});

// GET /api/v1/bookings?status=   staff only. Carried over from the midterm: staff need a list to act on.
router.get('/', authorize('staff'), async (req, res) => {
  const { status } = parse(listSchema, req.query);
  res.json({ data: await listAll(status) });
});

// PATCH /api/v1/bookings/:id/status   staff only, forward only → 200 | 409
router.patch('/:id/status', authorize('staff'), async (req, res) => {
  const id = parseId(req.params.id, 'Booking not found');
  const { status } = parse(statusSchema, req.body);
  res.json({ data: await changeStatus(id, status) });
});

export default router;
