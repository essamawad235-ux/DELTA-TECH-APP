// Cloudflare Pages Function: the same handler the Vercel site serves at
// /api/public-catalog, with the same five-minute edge cache.
import handler from '../../api/public-catalog.js';
import { run } from '../../pages-shared/adapter.js';

export const onRequest = (context) => run(context, handler, { cacheSeconds: 300 });
