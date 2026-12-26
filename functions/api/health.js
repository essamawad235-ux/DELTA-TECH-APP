// Cloudflare Pages Function: the same handler the Vercel site serves at
// /api/health. Never cached: it reports the state of things right now.
import handler from '../../api/health.js';
import { run } from '../../pages-shared/adapter.js';

export const onRequest = (context) => run(context, handler, { cacheSeconds: 0 });
