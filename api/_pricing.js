// The iPhone buy-price model behind /api/valuate.
//
// What the shop pays a customer is a share of what the same unit is worth in the trade
// market (the "reference"): what a dealer asks for the same model, storage and tax status
// in good condition at about 90% battery. _base.json holds that reference per combination,
// built from the Hawary used list and the shop's own catalog asks by scripts/build-base.mjs.
//
// Two rules drive every number here:
//   1. The top of the range is the most the shop is willing to pay. It is never a promise
//      the shop would have to break at the counter.
//   2. Less evidence means a lower ceiling and a wider range, never a confident guess.
const BASE = require('./_base.json');

const BUY_LOW = 0.685;  // bottom of the range, share of the reference
const BUY_HIGH = 0.73;  // top of the range = the ceiling the shop honours
const BAT_REF = 90;     // battery % the reference is normalised to
const BAT_STEP = 0.006; // value per battery point, as a share of the reference
const BAT_FLOOR = 50;

// Uncertainty: how much the band widens and the ceiling drops as evidence thins.
//   n >= 5  a real sample        0.00
//   n 2-4   a few units          0.02
//   n = 1   a single unit        0.04
//   ladder  no unit, derived     0.07
const UNCERTAINTY = { sample: 0, few: 0.02, single: 0.04, ladder: 0.07 };

// Condition deductions, as a share of the reference. Fitted from the difference between
// otherwise-similar units in the catalog snapshot (e.g. a 13 128 with a replaced screen
// and battery at 20,200 against 29,300 for the same model clean).
const DEDUCT = { screen: 0.20, back: 0.04, noBox: 0.03, defect: 0.10, faceId: 0.18 };

const round100 = (n) => Math.round(n / 100) * 100;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

function entry(model, storage, tax) {
  return BASE.entries[`${model}|${storage}|${tax}`] || null;
}

function confidenceOf(e) {
  if (!e) return null;
  if (e.src === 'ladder') return { key: 'ladder', w: UNCERTAINTY.ladder, n: 0 };
  if (e.n >= 5) return { key: 'sample', w: UNCERTAINTY.sample, n: e.n };
  if (e.n >= 2) return { key: 'few', w: UNCERTAINTY.few, n: e.n };
  return { key: 'single', w: UNCERTAINTY.single, n: 1 };
}

// q: {model, storage, tax, battery, back, screen, noBox, defect, faceId}
// returns {status:'ok', low, high, ref, conf, n, parts[], notes[]} or {status:'inspection', reason}
function price(q) {
  const notes = [];
  let tax = q.tax;
  let ref = entry(q.model, q.storage, tax);

  // Unknown tax: price the exempt case but hold back for the risk, and say so.
  if (tax === 'unknown') {
    const ex = entry(q.model, q.storage, 'exempt');
    if (ex) {
      ref = { base: round100(ex.base * 0.85), n: ex.n, src: ex.src };
      tax = 'exempt';
      notes.push('tax_unknown');
    }
  }
  if (!ref) return { status: 'inspection', reason: 'nomatch' };

  const conf = confidenceOf(ref);

  // Work in whole pounds and carry the running band through every deduction, so the amount
  // a customer reads for a deduction is exactly what it removed from the ceiling.
  const lowF = BUY_LOW - conf.w;
  const highF = BUY_HIGH - conf.w / 2;
  const baseLow = Math.round(ref.base * lowF);
  const baseHigh = Math.round(ref.base * highF);
  let low = baseLow;
  let high = baseHigh;
  const parts = [];
  const apply = (k, factor, extra) => {
    const nl = Math.round(low * factor);
    const nh = Math.round(high * factor);
    parts.push({ k, pct: Math.round((factor - 1) * 1000) / 10, egp: nh - high, egpLow: nl - low, ...extra });
    low = nl;
    high = nh;
  };

  // battery
  const delta = clamp(q.battery - BAT_REF, -15, 8);
  const batFactor = 1 + BAT_STEP * delta;
  if (delta !== 0) apply('battery', batFactor, { battery: q.battery });

  // condition
  if (q.screen) apply('screen', 1 - DEDUCT.screen);
  if (q.back) apply('back', 1 - DEDUCT.back);
  if (q.faceId) apply('faceId', 1 - DEDUCT.faceId);
  if (q.noBox) apply('noBox', 1 - DEDUCT.noBox);
  if (q.defect) apply('defect', 1 - DEDUCT.defect);

  if (q.battery < 70) notes.push('low_battery');
  // A replaced part or an open defect is checked at the counter; a missing box is not.
  if (q.screen || q.back || q.faceId || q.defect) notes.push('inspect');

  return {
    status: 'ok',
    low, high,
    baseLow, baseHigh,
    ref: ref.base,
    conf: conf.key,
    n: conf.n,
    parts,
    notes,
  };
}

module.exports = { price, BUY_LOW, BUY_HIGH, DEDUCT, BASE };
