import { listMyBookings } from '@/lib/api';
import { requireRole } from '@/lib/session';
import { withLog } from '@/lib/with-log';

export const GET = withLog(async (req) => {
  const { token } = await requireRole('student', req.headers);
  return Response.json(await listMyBookings(token));
});
