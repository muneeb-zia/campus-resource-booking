import { revalidatePath } from 'next/cache';
import { changeBookingStatus } from '@/lib/api';
import { requireRole } from '@/lib/session';
import { withLog } from '@/lib/with-log';

/** Staff only. The role is checked here because this path is not covered by the middleware. */
export const PATCH = withLog<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { token } = await requireRole('staff', req.headers);
  const { id } = await params;
  const { data } = await changeBookingStatus(id, await req.json().catch(() => ({})), token);
  revalidatePath(`/resources/${data.resourceId}`);
  return Response.json({ data });
});
