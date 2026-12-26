// Saves valuation requests as leads in Firestore so the shop has a record of who
// asked for what, even when they don't finish on WhatsApp.
//
// Writing needs an admin session: DELTA_ADMIN_EMAIL and DELTA_ADMIN_PASS in the
// Vercel env. Without them (or if the Firestore rules refuse the write) this returns
// false and the valuation itself is unaffected.
const PROJECT = 'delta-technoloogy';
const KEY = 'AIzaSyDMTlRJIU7n9FS4RwJ8anvXnHG2CEjSMBE';
const LEADS_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/artifacts/delta-tech-app/public/data/leads`;

let token = null;
let tokenAt = 0;

async function adminToken() {
  const email = process.env.DELTA_ADMIN_EMAIL;
  const pass = process.env.DELTA_ADMIN_PASS;
  if (!email || !pass) return null;
  if (token && Date.now() - tokenAt < 50 * 60 * 1000) return token;
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${KEY}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: pass, returnSecureToken: true }),
  });
  if (!r.ok) return null;
  const data = await r.json();
  if (!data.idToken) return null;
  token = data.idToken;
  tokenAt = Date.now();
  return token;
}

const typed = (v) => {
  if (typeof v === 'number' && Number.isFinite(v)) return { integerValue: String(Math.round(v)) };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (v === null || v === undefined) return { nullValue: null };
  return { stringValue: String(v).slice(0, 500) };
};

async function saveLead(lead) {
  try {
    const idToken = await adminToken();
    if (!idToken) return false;
    const fields = {};
    Object.keys(lead).forEach((k) => {
      fields[k] = typed(lead[k]);
    });
    const r = await fetch(LEADS_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + idToken },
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
