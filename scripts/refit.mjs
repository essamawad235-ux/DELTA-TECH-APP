// Refit report for api/_base.json.
//
// Prints, per model/storage/tax, the trade price the live sources imply right now next to
// the value the valuation table uses, so the table can be refreshed deliberately instead of
// drifting. It never writes: edit api/_base.json (and the `n` on each entry) by hand.
//
//   node scripts/refit.mjs
//
// Sources: the Hawary used list and the site's public catalog snapshot. A catalog asking
// price minus the supplier markup tier is treated as a trade price. Units with a replaced
// screen or back, a broken Face ID or damage are skipped: they inform the condition
// deductions in api/_pricing.js, not the reference.
import fs from 'node:fs';

const BASE = JSON.parse(fs.readFileSync(new URL('../api/_base.json', import.meta.url), 'utf8'));
const MARKUP = (p) => (p < 25000 ? 1000 : p <= 60000 ? 1500 : 2000);
const BAT_REF = 90, BAT_STEP = 0.006;
const batFactor = (b) => 1 + BAT_STEP * Math.max(-15, Math.min(8, (b == null ? 88 : b) - BAT_REF));

function modelOf(name) {
  const m = String(name).toLowerCase().match(/iphone\s*(air|x[sr]?|se|\d{1,2})\s*(pro max|pro|plus|max|mini)?/);
  if (!m) return null;
  const gen = m[1], suf = m[2] || '';
  if (gen === 'air') return 'iPhone Air';
  // "XS Max" carries its own name: without the max suffix an XS Max row reads as an XS,
  // which is exactly how that catalog row looked mislabelled.
  if (['x', 'xs', 'xr', 'se'].includes(gen)) return 'iPhone ' + gen.toUpperCase() + (suf === 'max' ? ' Max' : '');
  return 'iPhone ' + gen + (suf ? ' ' + suf.replace(/\b\w/g, (c) => c.toUpperCase()) : '');
}
const storageOf = (s) => {
  const m = String(s).match(/(\d{2,4})\s*(?:gb|g(?![a-z])|جيجا)/i);
  if (!m) return null;
  const v = Number(m[1]);
  return v >= 1000 ? 1024 : v;
};

async function hawary() {
  const r = await fetch('https://hawarylist.com/', { headers: { 'user-agent': 'Mozilla/5.0 DeltaTech' }, signal: AbortSignal.timeout(20000) });
  const html = await r.text();
  const out = [];
  for (const c of html.split('<article class="row').slice(1)) {
    const head = c.match(/^([^"]*)"\s+data-s="[^"]*"\s+data-c="(new|used)"\s+data-b="([^"]*)"\s+data-stock="(\d)"/);
    const name = c.match(/<div class="name"><span>([^<]*)<\/span>(?:<span class="cap num">([^<]*)<\/span>)?/);
    const price = c.match(/data-price="(\d+)"/);
    if (!head || !name || !price || head[2] !== 'used' || head[4] !== '1') continue;
    const tags = [...c.matchAll(/<span class="t [^"]*">([^<]*)<\/span>/g)].map((x) => x[1].trim()).join(' | ');
    if (/مغير|خلع|بقعه|بقعة|كسر|شاشة|face\s*id/i.test(tags.replace(/بطارية/g, ''))) continue;
    const model = modelOf(name[1]);
    const storage = storageOf(name[2] || '') || storageOf(name[1]);
    if (!model || !storage) continue;
    const p = Number(price[1]);
    const bat = tags.match(/بطارية\s*(\d+)%/);
    out.push({ model, storage, tax: /معفي/.test(tags) ? 'exempt' : /عليه ضريبة/.test(tags) ? 'taxed' : 'exempt', price: p + MARKUP(p), battery: bat ? Number(bat[1]) : null });
  }
  return out;
}

async function catalog() {
  const key = 'AIzaSyDMTlRJIU7n9FS4RwJ8anvXnHG2CEjSMBE';
  const url = `https://firestore.googleapis.com/v1/projects/delta-technoloogy/databases/(default)/documents/artifacts/delta-tech-app/public/data/public_catalog/catalog_snapshot?key=${key}`;
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  const d = await r.json();
  const out = [];
  for (const i of JSON.parse(d.fields.specs.stringValue)) {
    const name = i.deviceName || '';
    if (/case|cover|silicone/i.test(name)) continue;
    const model = modelOf(name);
    if (!model) continue;
    const s = (i.specs || '') + ' ' + name;
    const storage = storageOf(s), price = Number(i.expectedSellPrice);
    if (!storage || !price) continue;
    if (/شاشة متغير|مغير شاشة|ضهر متغير|ظهر متغير|مغير ضهر|face id لا|فيس ايد|بقعة|خبطة|كسر/i.test(s)) continue;
    const bat = s.match(/بطارية\s*(\d{1,3})/);
    out.push({ model, storage, battery: bat ? Number(bat[1]) : null,
      tax: /ضريبة/.test(s) && !/معفي/.test(s) ? 'taxed' : 'exempt', price: price - MARKUP(price) });
  }
  return out;
}

const median = (a) => { const v = [...a].sort((x, y) => x - y); const m = v.length >> 1; return v.length % 2 ? v[m] : Math.round((v[m - 1] + v[m]) / 2); };
const groups = new Map();
for (const o of [...(await hawary()), ...(await catalog())]) {
  const k = `${o.model}|${o.storage}|${o.tax}`;
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push(o.price / batFactor(o.battery));
}

let shown = 0;
for (const [k, v] of [...groups].sort()) {
  const cur = BASE.entries[k];
  const live = Math.round(median(v) / 500) * 500;
  const drift = cur ? Math.round(((live - cur.base) / cur.base) * 100) : null;
  if (cur && cur.n >= 2 && Math.abs(drift) < 5) continue; // settled
  shown++;
  console.log(k.padEnd(34), 'live', String(live).padStart(7), 'n', String(v.length).padStart(2),
    '| table', cur ? String(cur.base).padStart(7) : '   none', cur ? `(${cur.n} units)` : '', drift == null ? '' : `${drift > 0 ? '+' : ''}${drift}%`);
}
console.log(`\n${shown} of ${groups.size} live groups differ from the table by 5% or more, or are not in it.`);
