import { Router } from 'express';
import { z } from 'zod';
import { query } from '../../db/index.js';
import { notFound } from '../../errors.js';
import { parse, parseId } from '../../middleware/validate.js';

const listSchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  q: z.string().trim().max(100).default(''),
});

// available = total − units held by pending and confirmed bookings. Computed, never stored, so it cannot drift.
const SELECT = `
  SELECT r.id, r.name, r.description, r.lab_location AS "labLocation", r.total_quantity AS "totalQuantity",
         r.total_quantity - COALESCE((
           SELECT SUM(b.units) FROM bookings b
            WHERE b.resource_id = r.id AND b.status IN ('pending', 'confirmed')), 0)::int AS available
    FROM resources r`;

// % and _ are wildcards in ILIKE. Escaping them makes a search for "%" match only a literal percent sign.
const escapeLike = (s) => s.replace(/[\\%_]/g, '\\$&');

const router = Router();

// GET /api/v1/resources?page=&limit=&q=   (public)
router.get('/', async (req, res) => {
  const { page, limit, q } = parse(listSchema, req.query);
  const where = "WHERE (r.name ILIKE $1 OR r.description ILIKE $1 OR r.lab_location ILIKE $1)";
  const like = `%${escapeLike(q)}%`;
  const [count, list] = await Promise.all([
    query(`SELECT COUNT(*)::int AS n FROM resources r ${where}`, [like]),
    query(`${SELECT} ${where} ORDER BY r.name LIMIT $2 OFFSET $3`, [like, limit, (page - 1) * limit]),
  ]);
  const total = count.rows[0].n;
  res.json({ data: list.rows, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

// GET /api/v1/resources/:id   (public)
router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id, 'Resource not found');
  const { rows } = await query(`${SELECT} WHERE r.id = $1`, [id]);
  if (!rows[0]) throw notFound('Resource not found');
  res.json({ data: rows[0] });
});

export default router;
