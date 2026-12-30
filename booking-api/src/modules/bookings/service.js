import { query, tx } from '../../db/index.js';
import { conflict, invalid, notFound } from '../../errors.js';
import { logger } from '../../logger.js';

const SELECT = `
  SELECT b.id, b.resource_id AS "resourceId", r.name AS "resourceName", r.lab_location AS "labLocation",
         b.units, b.status, b.created_at AS "createdAt", b.updated_at AS "updatedAt",
         json_build_object('id', u.id, 'name', u.name, 'username', u.username) AS student
    FROM bookings b
    JOIN resources r ON r.id = b.resource_id
    JOIN users u ON u.id = b.student_id`;

/** Forward only. completed and cancelled are final. */
export const TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const getBooking = async (id) => (await query(`${SELECT} WHERE b.id = $1`, [id])).rows[0];

export const listByStudent = async (studentId) =>
  (await query(`${SELECT} WHERE b.student_id = $1 ORDER BY b.id DESC LIMIT 200`, [studentId])).rows;

export const listAll = async (status) =>
  (await query(`${SELECT} WHERE ($1::text IS NULL OR b.status = $1) ORDER BY b.id DESC LIMIT 200`, [status ?? null])).rows;

/**
 * The 409 rule. FOR UPDATE locks the resource row, so when two students ask for the last unit
 * the second transaction waits and then counts the first one's booking.
 */
export async function createBooking({ resourceId, studentId, units }) {
  const id = await tx(async (c) => {
    const found = await c.query('SELECT total_quantity FROM resources WHERE id = $1 FOR UPDATE', [resourceId]);
    if (!found.rows[0]) throw invalid([{ field: 'resourceId', message: 'This equipment does not exist' }]);

    const held = await c.query(
      "SELECT COALESCE(SUM(units), 0)::int AS n FROM bookings WHERE resource_id = $1 AND status IN ('pending', 'confirmed')",
      [resourceId],
    );
    const available = found.rows[0].total_quantity - held.rows[0].n;
    if (units > available) {
      throw conflict('NOT_ENOUGH_UNITS', `Not enough units left: you asked for ${units}, ${available} available.`, [
        { field: 'units', requested: units, available },
      ]);
    }
    const inserted = await c.query(
      'INSERT INTO bookings (resource_id, student_id, units) VALUES ($1, $2, $3) RETURNING id',
      [resourceId, studentId, units],
    );
    return inserted.rows[0].id;
  });
  logger.info({ event: 'booking.created', bookingId: id, resourceId, units }, 'db: booking saved');
  return getBooking(id);
}

export async function changeStatus(id, status) {
  const from = await tx(async (c) => {
    const { rows } = await c.query('SELECT status FROM bookings WHERE id = $1 FOR UPDATE', [id]);
    if (!rows[0]) throw notFound('Booking not found');
    const current = rows[0].status;
    if (!TRANSITIONS[current].includes(status)) {
      throw conflict('INVALID_TRANSITION', `A ${current} booking cannot become ${status}. Bookings only move forward.`, [
        { field: 'status', from: current, to: status, allowed: TRANSITIONS[current] },
      ]);
    }
    await c.query('UPDATE bookings SET status = $1, updated_at = now() WHERE id = $2', [status, id]);
    return current;
  });
  logger.info({ event: 'booking.status', bookingId: id, from, to: status }, 'db: booking status changed');
  return getBooking(id);
}
