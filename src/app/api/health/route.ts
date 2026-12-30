import { isApiUp } from '@/lib/api';
import { withLog } from '@/lib/with-log';

export const dynamic = 'force-dynamic';

/** GET /api/health → 200 when the booking API answers, 503 when it does not. */
export const GET = withLog(async () => {
  const up = await isApiUp();
  return Response.json(
    {
      status: up ? 'healthy' : 'unhealthy',
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      dependencies: { api: up ? 'up' : 'down' },
    },
    { status: up ? 200 : 503, headers: { 'Cache-Control': 'no-store' } },
  );
});
