// Cloudflare Pages Function: the same handler the Vercel site serves at
// /api/valuate. Never cached: every estimate is computed fresh.
import handler from '../../api/valuate.js';
import { run } from '../../pages-shared/adapter.js';

export const onRequest = (context) => run(context, handler, { cacheSeconds: 0 });
