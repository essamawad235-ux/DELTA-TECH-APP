// POST /api/valuate - buy-price range for any iPhone the shop takes in.
// The reference table and the rules stay on the server; the browser only sees the range
// and the reasons behind it.
const { price, BASE } = require('./_pricing');

const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 2000) hits.clear();
  return arr.length > 12;
}

const MODELS = new Map();
for (const k of Object.keys(BASE.entries)) {
  const [model, storage] = k.split('|');
  if (!MODELS.has(model)) MODELS.set(model, new Set());
  MODELS.get(model).add(Number(storage));
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  // The form asks for the list once so the picker always matches the table.
  if (req.method === 'GET') {
    const models = [...MODELS.entries()].map(([model, storages]) => ({ model, storages: [...storages].sort((a, b) => a - b) }));
    return res.status(200).json({ status: 'ok', builtAt: BASE.builtAt, models });
  }
  if (req.method !== 'POST') return res.status(405).json({ status: 'error' });

  const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim();
  if (limited(ip)) return res.status(429).json({ status: 'error', message: 'rate' });

  const b = typeof req.body === 'string' ? safeJson(req.body) : req.body;
  if (!b || JSON.stringify(b).length > 1000) return res.status(400).json({ status: 'error' });

  const model = String(b.model || '').trim();
  const storage = Number(b.storage);
  const battery = Math.round(Number(b.battery));
  const tax = ['exempt', 'taxed', 'unknown'].includes(b.tax) ? b.tax : null;

  if (!MODELS.has(model) || !MODELS.get(model).has(storage)) {
    return res.status(400).json({ status: 'error', message: 'model' });
  }
  if (!Number.isFinite(battery) || battery < 20 || battery > 100) {
    return res.status(400).json({ status: 'invalid_battery' });
  }
  if (!tax) return res.status(400).json({ status: 'error', message: 'tax' });

  const out = price({
    model, storage, tax, battery,
    back: b.backReplaced === true,
    screen: b.screenReplaced === true,
    noBox: b.noBox === true,
    defect: b.otherDefect === true,
    faceId: b.faceIdBroken === true,
  });
  if (out.status !== 'ok') return res.status(200).json(out);

  return res.status(200).json({ ...out, demo: b.demo === true });
};

function safeJson(s) {
  try { return JSON.parse(s); } catch (e) { return null; }
}
