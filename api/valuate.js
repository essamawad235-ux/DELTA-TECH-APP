// Server-side iPhone buy-price estimate.
// كل الأرقام جاية من ملف المكتب: api/valuation-data.json (وسيط إعلانات دوبيزل ٢٩ ديسمبر ٢٠٢٦).
// أقصى سعر شراء = ٨٢٪ من سعر السوق، والتعديلات (حالة الجهاز ثم البطارية) نِسب على سعر الشراء.
// الناتج دايمًا مدى + سبب + درجة ثقة. مفيش صفر ومفيش «اتأكد مننا» — الاستثناء الوحيد «مكبوت» = محتاج فحص.
const DATA = require('./valuation-data.json');
const { saveLead } = require('./_leads');

const MODELS = new Set();
['11', '12', '13', '14', '15', '16', '17', '18'].forEach((n) => ['', ' plus', ' pro', ' pro max', ' mini'].forEach((s) => MODELS.add(n + s)));
MODELS.add('air');
const STORAGES = new Set([64, 128, 256, 512, 1024]);
const hits = new Map();

const M = DATA.modifiers || {};
const BASE = new Map();
for (const row of DATA.base || []) BASE.set(`${String(row.model).toLowerCase()}|${row.storage}`, row);

function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 2000) hits.clear();
  return arr.length > 20;
}

function normModel(raw) {
  const s = String(raw || '').toLowerCase().replace(/[`'"]/g, '').replace(/iphone\s*/g, '').replace(/\s+/g, ' ').trim();
  if (s === 'air') return 'air';
  const m = s.match(/^(\d{1,2})\s*(plus|pro max|pro|mini)?$/);
  return m ? m[1] + (m[2] ? ' ' + m[2] : '') : null;
}
function normStorage(raw) {
  const s = String(raw || '').toUpperCase().replace(/\s/g, '');
  const m = s.match(/^(\d+)(GB|G|TB|T)?$/);
  if (!m) return null;
  return (m[2] || '').startsWith('T') ? Number(m[1]) * 1024 : Number(m[1]);
}
const r500 = (n) => Math.round(n / 500) * 500;
const egp = (n) => Math.round(n).toLocaleString('en-US');

function batteryStep(pct) {
  const steps = (M.battery || []).slice().sort((a, b) => b.min - a.min);
  for (const s of steps) if (pct >= s.min) return s;
  return steps.length ? steps[steps.length - 1] : { min: 0, pct: 0 };
}

function price(q) {
  const row = BASE.get(`${q.model}|${q.storage}`);
  if (!row) return { status: 'inspection', reason: 'nomatch' };
  const notes = [];
  let factor = 1;

  // ١) حالة الجهاز الأول
  if (q.screen) { factor *= 1 + (M.screenCopy || -0.12); notes.push(`شاشة متغيرة (${Math.round(-(M.screenCopy || -0.12) * 100)}٪−)`); }
  if (q.back) { factor *= 1 + (M.batteryReplaced || -0.05); notes.push(`ضهر/بطارية متغيرة (${Math.round(-(M.batteryReplaced || -0.05) * 100)}٪−)`); }
  if (q.defect) { factor *= 0.92; notes.push('عيب آخر (٨٪− تقديري)'); }
  if (q.hasBox) { factor *= 1 + (M.box || 0.02); notes.push('بالكرتونة (٢٪+)'); }
  if (q.tax === 'taxed') { factor *= 1 + (M.noTax || -0.25); notes.push('الرسوم مش مسددة (٢٥٪−)'); }

  // ٢) البطارية بعد الحالة
  const step = batteryStep(q.battery);
  if (step.pct) { factor *= 1 + step.pct; notes.push(`بطارية ${q.battery}٪ (${Math.round(-step.pct * 100)}٪−)`); }

  // +١٢ نقطة مئوية على نسبة التقييم (٣١ ديسمبر ٢٠٢٦): نفس المعامل على كل الموديلات،
  // والنطاق والهامش النسبي زي ما هما — السقفين بيتحركوا بنفس المعامل عشان ما يقصّوش الزيادة.
  const LIFT = 1.17;
  // أعلى سعر شراء مايعديش ٨٢٪ من السوق، ومايعديش سعر البيع المتوقع ÷ ١٫٢ (هامش ٢٠٪ على الأقل)
  const cap = Math.min(row.market * ((DATA.meta && DATA.meta.buyRatio) || 0.82), (row.saleLow || row.market) / 1.2) * LIFT;
  const max = Math.min(Math.max(0, row.buy * factor * LIFT), cap);
  const spread = (row.derived ? 0.06 : 0.03) + (q.tax === 'unknown' ? 0.05 : 0) + (q.defect ? 0.04 : 0);
  const high = Math.floor(max / 500) * 500;
  const low = Math.max(0, Math.min(Math.floor((max * (1 - spread)) / 500) * 500, high - 500));
  if (!(high > 0) || low >= high) return { status: 'inspection', reason: 'nomatch' };

  const confidence = q.tax === 'unknown' || q.defect ? 'low' : row.derived ? 'medium' : 'high';
  const reason = [
    row.derived ? 'السعر مبني على وسيط النسخة × معامل السعة' : 'السعر مبني على إعلانات بنفس السعة',
    ...notes,
    q.tax === 'unknown' ? 'الضريبة مش معروفة — المدى أوسع' : '',
  ].filter(Boolean).join(' · ');

  // التفصيل بيروح للإدارة في الطلب — مش بيرجع في رد الـAPI للعميل
  return {
    status: 'ok',
    low,
    high,
    currency: 'EGP',
    detail: {
      confidence,
      reason,
      market: row.market,
      saleLow: row.saleLow,
      saleHigh: row.saleHigh,
      source: row.source,
      basis: `أقصى سعر شراء ${egp(row.buy)} ج.م (٨٢٪ من سوق ${egp(row.market)} ج.م)`,
    },
  };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    const models = {};
    for (const row of DATA.base || []) (models[row.model] = models[row.model] || []).push(row.storage);
    Object.keys(models).forEach((k) => models[k].sort((a, b) => a - b));
    return res.status(200).json({ status: 'ok', models, updated: DATA.meta && DATA.meta.updated, base: (DATA.base || []).length });
  }
  if (req.method !== 'POST') return res.status(405).json({ status: 'error' });
  const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim();
  if (limited(ip)) return res.status(429).json({ status: 'error', message: 'rate' });

  const b = typeof req.body === 'string' ? safeJson(req.body) : req.body;
  if (!b || JSON.stringify(b).length > 1600) return res.status(400).json({ status: 'error' });
  const q = {
    model: normModel(b.model),
    storage: normStorage(b.storage),
    tax: b.tax,
    battery: Math.round(Number(b.battery)),
    back: b.backReplaced === true,
    screen: b.screenReplaced === true,
    defect: b.otherDefect === true,
    blocked: b.blocked === true,
    hasBox: b.hasBox === true || b.noBox === false,
  };
  if (!q.model || !MODELS.has(q.model) || !STORAGES.has(q.storage) || !['exempt', 'taxed', 'unknown'].includes(q.tax) ||
      !Number.isFinite(q.battery) || q.battery < 50 || q.battery > 100) {
    return res.status(400).json({ status: 'error', message: 'invalid' });
  }

  const lead = {
    model: String(b.model || '').slice(0, 40),
    storage: q.storage,
    tax: q.tax,
    battery: q.battery,
    backReplaced: q.back,
    screenReplaced: q.screen,
    noBox: !q.hasBox,
    otherDefect: q.defect,
    blocked: q.blocked,
    notes: String(b.notes || '').replace(/\s+/g, ' ').trim().slice(0, 500),
    at: new Date().toISOString(),
    source: 'valuation-form',
  };
  const answer = async (out) => {
    const stored = await saveLead({
      ...lead,
      status: out.status,
      low: out.low || 0,
      high: out.high || 0,
      reason: (out.detail && out.detail.reason) || out.reason || '',
      // التفصيل الكامل للحسبة بيقعد في الطلب للإدارة، ومش بيرجع في الرد
      detail: out.detail || null,
    });
    const pub = { status: out.status, stored };
    if (Number.isFinite(out.low)) pub.low = out.low;
    if (Number.isFinite(out.high)) pub.high = out.high;
    if (out.currency) pub.currency = out.currency;
    if (out.message) pub.message = out.message;
    if (b.demo === true) pub.demo = true;
    return res.status(200).json(pub);
  };

  // المكبوت هو الاستثناء الوحيد المسموح: مفيش سعر، ورسالة واحدة واضحة
  if (q.blocked) return answer({ status: 'blocked', reason: 'blocked', message: 'الجهاز المكبوت محتاج فحص قبل ما نحدد سعر — كلمنا واتساب' });

  return answer(price(q));
};

function safeJson(s) {
  try { return JSON.parse(s); } catch (e) { return null; }
}
