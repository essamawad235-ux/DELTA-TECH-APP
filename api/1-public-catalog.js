// Serves the single catalog snapshot document through Vercel's CDN.
// One Firestore read per cache window for all visitors; stale copy is kept if Firestore errors.
const PROJECT = 'delta-technoloogy';
const APP_ID = 'delta-tech-app';
const KEY = 'AIzaSyDMTlRJIU7n9FS4RwJ8anvXnHG2CEjSMBE';

module.exports = async (req, res) => {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/artifacts/${APP_ID}/public/data/public_catalog/catalog_snapshot?key=${KEY}`;
  try {
    const r = await fetch(url);
    if (!r.ok) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(502).json({ error: 'upstream ' + r.status });
      return;
    }
    const data = await r.json();
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=86400, stale-if-error=86400');
    res.status(200).json(data);
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'fetch failed' });
  }
};
