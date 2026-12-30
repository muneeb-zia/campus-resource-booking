import { handlers } from '@/auth';
import { withLog } from '@/lib/with-log';

export const GET = withLog(handlers.GET);
export const POST = withLog(handlers.POST);
