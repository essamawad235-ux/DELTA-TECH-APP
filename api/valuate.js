// Server-side iPhone buy-price estimate. The rule table never leaves the server.
// Pilot bands come from env VALUATION_PILOT (JSON). When no band matches, ranges are
// derived from the live supplier used-list (hawarylist.com) at a conservative buy factor.
const { normModel, normStorage, load } = require('./_hawary');
const { saveLead } = require('./_leads');

const MODELS = new Set();
['11', '12', '13', '14', '15', '16', '17', '18'].forEach((n) => ['', ' plus', ' pro', ' pro max', ' mini'].forEach((s) => MODELS.add(n + s)));
MODELS.add('air');
const STORAGES = new Set([64, 128, 256, 512, 1024]);
const hits = new Map();

// Buy-from-customer factor vs the supplier used price, calibrated against the
// approved pilots (iPhone 13 128: supplier 29,000 -> approved buy 20,000-21,000).
const BUY_LOW = 0.66;
const BUY_HIGH = 0.72;
const BAT_STEP = 0.0075; // per battery point vs the reference unit

function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 2000) hits.clear();
  return arr.length > 12;
}

// Pilot bands: JSON array in env VALUATION_PILOT, e.g. [{model,storage,tax,minBattery,maxBattery,low,high}].
function parseBands() {
  try {
    const r = JSON.parse(process.env.VALUATION_PILOT || '');
    if (!Array.isArray(r) || !r.length) return null;
    const ok = r.every((x) => typeof x.model === 'string' && Number.isFinite(x.storage) && ['exempt', 'taxed'].includes(x.tax) &&
      Number.isFinite(x.minBattery) && Number.isFinite(x.maxBattery) && Number.isFinite(x.low) && Number.isFinite(x.high) && x.low > 0 && x.high >= x.low);
    return ok ? r : null;
  } catch (e) {
    return null;
  }
}

const median = (arr) => arr[Math.floor((arr.length - 1) / 2)];
const r500 = (n) => Math.round(n / 500) * 500;

// Derive a buy range from the supplier's in-stock used units for the same model/storage.
// Prefers units with the customer's tax status; battery-adjusts around the reference unit.
async function deriveRange(q) {
  const data = await load();
  if (!data) return null;
  let units = data.units.filter((u) => u.condition === 'used' && u.inStock && !u.modified &&
    u.model === q.model && u.storage === q.storage && Number.isFinite(u.price) && u.price > 0);
  if (!units.length) return null;
  // same tax status required: never price across tax statuses
  units = units.filter((u) => u.tax === q.tax);
  if (!units.length) return null;
  const price = median(units.map((u) => u.price).sort((a, b) => a - b));
  const bats = units.filter((u) => Number.isFinite(u.battery)).map((u) => u.battery).sort((a, b) => a - b);
  const refBat = bats.length ? median(bats) : 90;
  const delta = Math.max(-15, Math.min(5, q.battery - refBat));
  const adj = price * (1 + BAT_STEP * delta);
  const low = r500(adj * BUY_LOW);
  const high = r500(adj * BUY_HIGH);
  if (!(low > 0) || high < low) return null;
  return { low, high };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ status: 'error' });
  const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim();
  if (limited(ip)) return res.status(429).json({ status: 'error', message: 'rate' });

  const b = typeof req.body === 'string' ? safeJson(req.body) : req.body;
  if (!b || JSON.stringify(b).length > 1600) return res.status(400).json({ status: 'error' });
  const q = {
    model: normModel(b.model),
    storage: normStorage(String(b.storage).replace(/^(\d+)$/, '$1GB')),
    tax: b.tax,
    battery: Math.round(Number(b.battery)),
    back: b.backReplaced === true,
    screen: b.screenReplaced === true,
    noBox: b.noBox === true,
    defect: b.otherDefect === true,
  };
  if (!q.model || !MODELS.has(q.model) || !STORAGES.has(q.storage) || !['exempt', 'taxed', 'unknown'].includes(q.tax) ||
      !Number.isFinite(q.battery) || q.battery < 50 || q.battery > 100) {
    return res.status(400).json({ status: 'error', message: 'invalid' });
  }

  // كل طلب تقييم بيتسجل عند المحل (موديل، مساحة، بطارية، حالة، والملاحظات) مع الرقم اللي اتعرض عليه.
  const lead = {
    model: String(b.model || '').slice(0, 40),
    storage: q.storage,
    tax: q.tax,
    battery: q.battery,
    backReplaced: q.back,
    screenReplaced: q.screen,
    noBox: q.noBox,
    otherDefect: q.defect,
    notes: String(b.notes || '').replace(/\s+/g, ' ').trim().slice(0, 500),
    at: new Date().toISOString(),
    source: 'valuation-form',
  };
  // كل رد بيخرج من هنا: بيسجل الطلب، ووضع التجربة (?demo=1) بياخد علامة إن الرقم مش عرض حقيقي
  const answer = async (out) => {
    const stored = await saveLead({ ...lead, status: out.status, low: out.low || 0, high: out.high || 0, reason: out.reason || '' });
    return res.status(200).json({ ...out, stored, ...(b.demo === true ? { demo: true } : {}) });
  };

  if (q.defect) return answer({ status: 'inspection', reason: 'defect' });
  if (q.screen) return answer({ status: 'inspection', reason: 'screen' });
  if (q.back) return answer({ status: 'inspection', reason: 'back' });
  if (q.noBox) return answer({ status: 'inspection', reason: 'box' });
  if (q.tax === 'unknown') return answer({ status: 'inspection', reason: 'tax' });

  const bands = parseBands();
  if (bands) {
    const hit = bands.find((x) => normModel(x.model) === q.model && x.storage === q.storage && x.tax === q.tax &&
      q.battery >= x.minBattery && q.battery <= x.maxBattery);
    if (hit) return answer({ status: 'ok', low: hit.low, high: hit.high, pilot: true });
  }
  try {
    const derived = await deriveRange(q);
    if (derived) return answer({ status: 'ok', low: derived.low, high: derived.high, derived: true });
  } catch (e) { /* fall through to inspection */ }
  return answer({ status: 'inspection', reason: 'nomatch' });
};

function safeJson(s) {
  try { return JSON.parse(s); } catch (e) { return null; }
}
