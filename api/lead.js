// استقبال طلبات التقييم من الزوار: تحقق، حماية من السبام، وتخزين في Firestore.
// التخزين بيشتغل بس لما بيانات دخول الإدارة تكون متسجلة كمتغيرات بيئة في Vercel
// (DELTA_ADMIN_EMAIL / DELTA_ADMIN_PASS). من غيرها الطلب بيرجع stored:false والزائر بيكمل على واتساب.
const PROJECT = 'delta-technoloogy';
const KEY = 'AIzaSyDMTlRJIU7n9FS4RwJ8anvXnHG2CEjSMBE';
const LEADS_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/artifacts/delta-tech-app/public/data/leads`;

const lastHit = new Map();

function typed(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return { integerValue: String(Math.round(value)) };
  if (typeof value === 'boolean') return { booleanValue: value };
  return { stringValue: String(value == null ? '' : value) };
}

async function storeLead(lead) {
  const email = process.env.DELTA_ADMIN_EMAIL;
  const pass = process.env.DELTA_ADMIN_PASS;
  if (!email || !pass) return false;
  const signIn = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${KEY}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: pass, returnSecureToken: true }),
  });
  if (!signIn.ok) return false;
  const { idToken } = await signIn.json();
  if (!idToken) return false;
  const fields = {};
  Object.keys(lead).forEach((k) => {
    fields[k] = typed(lead[k]);
  });
  const write = await fetch(LEADS_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + idToken },
    body: JSON.stringify({ fields }),
  });
  return write.ok;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'method' });
    return;
  }
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (e) {
      body = {};
    }
  }
  body = body || {};

  // فخ العنكبوت: حقل مخفي، أي قيمة فيه معناها بوت
  if (String(body.hp || '').trim() !== '') {
    res.status(200).json({ ok: true, stored: false });
    return;
  }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  if (now - (lastHit.get(ip) || 0) < 15000) {
    res.status(429).json({ ok: false, error: 'slow_down' });
    return;
  }
  if (lastHit.size > 800) lastHit.clear();
  lastHit.set(ip, now);

  const phone = String(body.phone || '').replace(/[^\d]/g, '').replace(/^20/, '0');
  if (!/^01[0125]\d{8}$/.test(phone)) {
    res.status(400).json({ ok: false, error: 'phone' });
    return;
  }
  const model = String(body.model || '').trim().slice(0, 40);
  if (!model) {
    res.status(400).json({ ok: false, error: 'model' });
    return;
  }

  const lead = {
    name: String(body.name || '').trim().slice(0, 60),
    phone,
    model,
    storage: Number(body.storage) || 0,
    condition: String(body.condition || '').slice(0, 200),
    estimateLow: Number(body.estimateLow) || 0,
    estimateHigh: Number(body.estimateHigh) || 0,
    notes: String(body.notes || '').slice(0, 500),
    source: 'website-valuation',
    page: String(body.page || '').slice(0, 200),
    createdAt: new Date().toISOString(),
  };

  let stored = false;
  try {
    stored = await storeLead(lead);
  } catch (e) {
    stored = false;
  }
  res.status(200).json({ ok: true, stored });
};
