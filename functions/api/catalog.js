// Cloudflare Pages Function: the same handler the Vercel site serves at
// /api/catalog (new iPhones from the supplier list), with a five-minute edge cache.
import handler from '../../api/catalog.js';
import { run } from '../../pages-shared/adapter.js';

export const onRequest = (context) => run(context, handler, { cacheSeconds: 300 });
