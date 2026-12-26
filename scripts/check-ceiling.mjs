// Guard: the top of a range must stay below what the shop itself asks for that unit.
// If the ceiling ever reaches the asking price, the site is promising a customer more than
// the device is worth to him.
//
//   node scripts/check-ceiling.mjs
//
// Compares, for every model/storage/tax in the table, the ceiling at 90% battery and no
// declared defect against the lowest clean catalog ask for the same combination. Units with
// a replaced part or damage are skipped: they are not the same product. Prints BREACH when
// the ceiling reaches the ask, and "thin" when the margin is under 15%.
import fs from 'node:fs';

const BASE = JSON.parse(fs.readFileSync(new URL('../api/_base.json', import.meta.url), 'utf8'));
const KEY = 'AIzaSyDMTlRJIU7n9FS4RwJ8anvXnHG2CEjSMBE';
const SNAP = `https://firestore.googleapis.com/v1/projects/delta-technoloogy/databases/(default)/documents/artifacts/delta-tech-app/public/data/public_catalog/catalog_snapshot?key=${KEY}`;

function modelOf(name) {
  const m = String(name).toLowerCase().match(/iphone\s*(air|x[sr]?|se|\d{1,2})\s*(pro max|pro|plus|max|mini)?/);
  if (!m) return null;
  const gen = m[1], suf = m[2] || '';
  if (gen === 'air') return 'iPhone Air';
  if (['x', 'xs', 'xr', 'se'].includes(gen)) return 'iPhone ' + gen.toUpperCase() + (suf === 'max' ? ' Max' : '');
  return 'iPhone ' + gen + (suf ? ' ' + suf.replace(/\b\w/g, (c) => c.toUpperCase()) : '');
}
const storageOf = (s) => {
  const m = String(s).match(/(\d{2,4})\s*(?:gb|g(?![a-z])|جيجا)/i);
  if (!m) return null;
  const v = Number(m[1]);
  return v >= 1000 ? 1024 : v;
};

const d = await (await fetch(SNAP, { signal: AbortSignal.timeout(20000) })).json();
const rows = [];
for (const i of JSON.parse(d.fields.specs.stringValue)) {
  const name = i.deviceName || '';
  if (/case|cover|silicone/i.test(name)) continue;
  const model = modelOf(name);
  if (!model) continue;
  const s = (i.specs || '') + ' ' + name;
  const storage = storageOf(s), price = Number(i.expectedSellPrice);
  if (!storage || !price) continue;
  const tax = /ضريبة/.test(s) && !/معفي/.test(s) ? 'taxed' : 'exempt';
  const damaged = /شاشة متغير|مغير شاشة|ضهر متغير|ظهر متغير|مغير ضهر|face id لا|فيس ايد|بقعة|خبطة|كسر/i.test(s);
  rows.push({ model, storage, tax, price, damaged });
}

const penalty = (e) => (e.src === 'data' && e.n >= 5 ? 0 : e.src === 'data' ? 0.02 : e.src === 'data1' ? 0.04 : 0.07);
let breaches = 0, thin = 0;
for (const [k, e] of Object.entries(BASE.entries)) {
  const [model, storage, tax] = k.split('|');
  const ceiling = Math.round((e.base * (0.73 - penalty(e) / 2)) / 100) * 100;
  let pool = rows.filter((r) => r.model === model && Number(storage) === r.storage && r.tax === tax && !r.damaged);
  if (!pool.length) pool = rows.filter((r) => r.model === model && Number(storage) === r.storage && !r.damaged);
  if (!pool.length) continue;
  const ask = Math.min(...pool.map((r) => r.price));
  const margin = ((ask - ceiling) / ask) * 100;
  if (ceiling >= ask) { breaches++; console.log(`BREACH ${k}  ceiling ${ceiling}  ask ${ask}`); }
  else if (margin < 15) { thin++; console.log(`thin   ${k}  ceiling ${ceiling}  ask ${ask}  margin ${margin.toFixed(1)}%`); }
}
console.log(`\n${breaches} breaches, ${thin} thin margins (under 15%) across ${Object.keys(BASE.entries).length} combinations.`);
