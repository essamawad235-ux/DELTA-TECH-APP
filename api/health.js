// GET /api/health — one JSON for a monitor (or a person with a browser):
// is the public catalog there and how old is it, is the supplier list readable,
// and is the valuation pricing configured. Nothing private, nothing that writes.
const { load, ageDays } = require('./_hawary');

const PROJECT = 'delta-technoloogy';
const APP_ID = 'delta-tech-app';
const KEY = 'AIzaSyDMTlRJIU7n9FS4RwJ8anvXnHG2CEjSMBE';

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const out = { ok: true, checkedAt: new Date().toISOString(), catalog: null, supplier: null, valuation: null };

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/artifacts/${APP_ID}/public/data/public_catalog/catalog_snapshot?key=${KEY}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error('firestore ' + r.status);
    const doc = await r.json();
    const items = JSON.parse((doc.fields && doc.fields.specs && doc.fields.specs.stringValue) || '[]');
    const updatedAt = (doc.fields && doc.fields.createdAt && doc.fields.createdAt.timestampValue) || null;
    const ageMinutes = updatedAt ? Math.round((Date.now() - Date.parse(updatedAt)) / 60000) : null;
    out.catalog = {
      ok: Array.isArray(items) && items.length > 0,
      devices: Array.isArray(items) ? items.length : 0,
      updatedAt,
      ageMinutes,
    };
  } catch (e) {
    out.catalog = { ok: false, error: e.message };
  }

  try {
    const data = await load();
    const days = ageDays(data && data.updated);
    out.supplier = {
      ok: Boolean(data),
      units: data && data.units ? data.units.length : 0,
      listUpdatedAt: data && data.updated ? data.updated.toISOString().slice(0, 10) : null,
      ageDays: Number.isFinite(days) ? Math.round(days) : null,
    };
  } catch (e) {
    out.supplier = { ok: false, error: e.message };
  }

  out.valuation = { pilotBands: Boolean(process.env.VALUATION_PILOT) };

  // The supplier list being unreachable is a warning, not an outage: the catalog
  // still serves, only the new-iPhones section and derived valuations go quiet.
  out.ok = Boolean(out.catalog.ok);
  return res.status(200).json(out);
};
