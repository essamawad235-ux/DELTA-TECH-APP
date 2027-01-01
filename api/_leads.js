// Saves valuation requests as leads in Firestore so the shop has a record of who
// asked for what, even when they don't finish on WhatsApp.
//
// الكتابة بتتم من غير تسجيل دخول: قاعدة Firestore بتسمح بإنشاء مستند في leads لأي حد،
// والقراءة للأدمن بس. من غير القاعدة دي بيرجع false والتقييم نفسه ما بيتأثرش.
const PROJECT = 'delta-technoloogy';
const KEY = 'AIzaSyDMTlRJIU7n9FS4RwJ8anvXnHG2CEjSMBE';
const LEADS_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/artifacts/delta-tech-app/public/data/leads?key=${KEY}`;

const typed = (v) => {
  if (typeof v === 'number' && Number.isFinite(v)) return { integerValue: String(Math.round(v)) };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'object') return { stringValue: JSON.stringify(v).slice(0, 4000) };
  return { stringValue: String(v).slice(0, 500) };
};

async function saveLead(lead) {
  try {
    const fields = {};
    Object.keys(lead).forEach((k) => {
      fields[k] = typed(lead[k]);
    });
    const r = await fetch(LEADS_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fields }),
    });
    if (!r.ok) {
      console.error('lead write failed:', r.status);
      return false;
    }
    return true;
  } catch (e) {
    console.error('lead write error:', e.message);
    return false;
  }
}

// Never let a slow or failing write hold up the visitor's quote.
async function saveLeadWithTimeout(lead, ms = 2500) {
  return Promise.race([saveLead(lead), new Promise((resolve) => setTimeout(() => resolve(false), ms))]);
}

module.exports = { saveLead: saveLeadWithTimeout };
