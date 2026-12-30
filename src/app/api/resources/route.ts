import { listResources } from '@/lib/api';
import { withLog } from '@/lib/with-log';

export const dynamic = 'force-dynamic';

/** Live choices for the booking form. */
export const GET = withLog(async () => Response.json(await listResources({ limit: 100 })));
