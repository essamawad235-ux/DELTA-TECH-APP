// Runs the Vercel-style handlers in /api on Cloudflare Pages Functions.
// There is one copy of the catalog and pricing logic: the code that is live on
// Vercel is the code that runs here, so both hosts answer with the same numbers.

function makeRes() {
  const headers = new Headers();
  let status = 200;
  let body = '';
  return {
    setHeader(name, value) {
      headers.set(String(name), String(value));
    },
    status(code) {
      status = code;
      return this;
    },
    json(value) {
      headers.set('content-type', 'application/json; charset=utf-8');
      body = JSON.stringify(value);
      return this;
    },
    send(value) {
      body = String(value);
      return this;
    },
    _out() {
      return new Response(body, { status, headers });
    },
  };
}

function makeReq(request, rawBody) {
  const url = new URL(request.url);
  const headers = {};
  request.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });
  headers['x-forwarded-for'] =
    request.headers.get('cf-connecting-ip') || headers['x-forwarded-for'] || '';
  return {
    method: request.method,
    url: request.url,
    headers,
    query: Object.fromEntries(url.searchParams.entries()),
    body: rawBody,
  };
}

export async function run(context, handler, options = {}) {
  const { request, env } = context;

  // The handlers read configuration from process.env (Vercel's convention).
  // Workers has no process unless nodejs_compat is on, so provide the same shape
  // from the Pages environment (Settings > Variables and Secrets).
  if (typeof globalThis.process === 'undefined') globalThis.process = { env: {} };
  if (globalThis.process.env === undefined) globalThis.process.env = {};
  Object.assign(globalThis.process.env, env || {});

  const rawBody =
    request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.text();

  const cacheSeconds = Number(options.cacheSeconds) || 0;
  let cache = null;
  if (cacheSeconds > 0 && request.method === 'GET') {
    try {
      cache = caches.default;
    } catch (e) {
      cache = null;
    }
    if (cache) {
      const hit = await cache.match(request.url);
      if (hit) return hit;
    }
  }

  const res = makeRes();
  await handler(makeReq(request, rawBody), res);
  const response = res._out();

  if (cache && response.status === 200) {
    const copy = new Response(response.clone().body, {
      status: response.status,
      headers: response.headers,
    });
    copy.headers.set('cache-control', 'public, max-age=0, s-maxage=' + cacheSeconds);
    context.waitUntil(cache.put(request.url, copy));
  }

  return response;
}

// Triggering the first Cloudflare preview build (2026-12-26).

// Rebuild after setting the valuation bands in the Pages project.
