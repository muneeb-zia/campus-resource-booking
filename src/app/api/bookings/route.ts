import { revalidatePath } from 'next/cache';
import { createBooking } from '@/lib/api';
import { requireRole } from '@/lib/session';
import { withLog } from '@/lib/with-log';

/** Creates a booking for the logged-in student. The API validates the body and applies the 409 rule. */
export const POST = withLog(async (req) => {
  const { token } = await requireRole('student', req.headers);
  const { data } = await createBooking(await req.json().catch(() => ({})), token);
  revalidatePath(`/resources/${data.resourceId}`); // its availability just changed
  return Response.json({ data }, { status: 201 });
});
