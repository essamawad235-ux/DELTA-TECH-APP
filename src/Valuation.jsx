import React, { useEffect, useState } from 'react';
import { SiteFooter } from './Hero.jsx';

const WA = '201111860871';
const FALLBACK = [
  { model: 'iPhone 11', storages: [64, 128, 256] },
  { model: 'iPhone 12', storages: [64, 128, 256] },
  { model: 'iPhone 13', storages: [128, 256, 512] },
  { model: 'iPhone 14', storages: [128, 256] },
  { model: 'iPhone 15', storages: [128, 256, 512] },
  { model: 'iPhone 16', storages: [128, 256, 512] },
  { model: 'iPhone 17', storages: [256, 512] },
];
const DEMO_UI = typeof window !== 'undefined' && /[?&]demo=1/.test(window.location.search);
const card = 'bg-gradient-to-b from-white/[0.05] to-white/[0.02] border border-white/10 rounded-3xl p-5 sm:p-8 scroll-mt-28';
const input = 'w-full bg-[#060a12] border border-white/10 rounded-2xl px-4 py-3 text-base text-white focus:outline-none focus:border-cyan-400/70';
const lbl = 'block text-xs text-slate-400 mt-4 mb-1.5';
const btn = 'inline-block bg-gradient-to-l from-emerald-400 to-emerald-500 hover:brightness-110 text-slate-950 px-6 py-3 rounded-2xl text-sm font-extrabold transition';
const fmt = (n) => Number(n).toLocaleString('en-US');
const wa = (text) => 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
const WA_AHMED = '201121410749';
const waAhmed = (text) => 'https://wa.me/' + WA_AHMED + '?text=' + encodeURIComponent(text);
const note = 'bg-amber-500/10 border border-amber-500/30 text-amber-200 px-4 py-3 rounded-xl text-sm';

const PART_LABEL = {
  battery: (p) => 'البطارية ' + p.battery + '%',
  screen: () => 'الشاشة متغيّرة',
  back: () => 'الظهر متغيّر',
  faceId: () => 'Face ID مش شغّال',
  noBox: () => 'من غير علبة',
  defect: () => 'عيب تاني معلن',
};
const CONF_TEXT = {
  sample: (n) => 'مبني على ' + n + ' جهاز مرجعي من نفس الموديل والمساحة.',
  few: (n) => 'مبني على ' + n + ' أجهزة مرجعية بس، فالمدى أوسع.',
  single: () => 'بيانات قليلة على الموديل ده، فالمدى أوسع والسعر النهائي بعد الفحص.',
  ladder: () => 'مفيش أجهزة مرجعية مباشرة للموديل ده، فالتقدير مبني على موديلات قريبة منه.',
};
const NOTE_TEXT = {
  tax_unknown: 'الضريبة مش معروفة: حسبناها على أساس معفي مع خصم للاحتياط. لو عليه ضريبة السعر يقل.',
  low_battery: 'البطارية أقل من 70%، وده محسوب في السعر.',
  inspect: 'أي عيب معلن بيتراجع في الفحص، والسعر النهائي بعده.',
};

function Check({ checked, onChange, children }) {
  return (
    <label className="flex items-center gap-3 my-3 text-sm text-slate-200">
      <input type="checkbox" className="w-5 h-5 accent-cyan-500" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {children}
    </label>
  );
}

function ValuationForm() {
  const [models, setModels] = useState(FALLBACK);
  const [f, setF] = useState({ model: 'iPhone 13', storage: 128, tax: 'exempt', battery: '', back: false, screen: false, faceId: false, noBox: false, defect: false, notes: '' });
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/valuate').then((r) => r.json()).then((d) => {
      if (d && d.status === 'ok' && Array.isArray(d.models) && d.models.length) {
        setModels(d.models);
        const first = d.models.find((m) => m.model === 'iPhone 13') || d.models[0];
        setF((cur) => (d.models.some((m) => m.model === cur.model) ? cur : { ...cur, model: first.model, storage: first.storages[0] }));
      }
    }).catch(() => {});
  }, []);

  const current = models.find((m) => m.model === f.model) || models[0];
  const storages = current ? current.storages : [128];
  const set = (k, v) => { setF((cur) => ({ ...cur, [k]: v })); setRes(null); };
  const setModel = (model) => {
    const m = models.find((x) => x.model === model);
    setF((cur) => ({ ...cur, model, storage: m && m.storages.includes(cur.storage) ? cur.storage : (m ? m.storages[0] : 128) }));
    setRes(null);
  };

  const send = async (e) => {
    e.preventDefault();
    const rawBat = String(f.battery || '').trim();
    if (!/^\d{1,3}$/.test(rawBat)) { setRes({ status: 'invalid_battery' }); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/valuate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: f.model, storage: f.storage, tax: f.tax, battery: Number(rawBat),
          backReplaced: f.back, screenReplaced: f.screen, faceIdBroken: f.faceId, noBox: f.noBox, otherDefect: f.defect, demo: DEMO_UI }),
      });
      setRes(await r.json());
    } catch (err) {
      setRes({ status: 'inspection' });
    }
    setBusy(false);
  };

  const batteryNum = Math.round(Number(f.battery) || 0);
  const storageText = (s) => (s >= 1024 ? '1TB' : s + 'GB');
  const spec = f.model + ' ' + storageText(f.storage) + '، ' + (f.tax === 'exempt' ? 'معفي من الضريبة' : f.tax === 'taxed' ? 'عليه ضريبة' : 'الضريبة مش معروفة') + '، بطارية ' + batteryNum + '%' +
    (f.screen ? '، شاشة متغيّرة' : '') + (f.back ? '، ظهر متغيّر' : '') + (f.faceId ? '، Face ID مش شغّال' : '') + (f.noBox ? '، بدون علبة' : '') + (f.defect ? '، فيه عيب تاني' : '');
  const quote = res && res.status === 'ok' ? 'سعر شراء تقريبي من المحل ' + fmt(res.low) + ' إلى ' + fmt(res.high) + ' ج.م (السعر النهائي بعد الفحص)' : 'محتاج فحص للتقييم';
  const notesClean = String(f.notes || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  const msg = 'عايز أبيع أو أبدّل جهازي:\n' + spec + (notesClean ? '\nملاحظات: ' + notesClean : '') + '\n' + quote;

  return (
    <section id="valuation" style={{ scrollMarginTop: 150 }} className={card}>
      <h2 className="text-2xl font-extrabold text-white mb-1">اعرف سعر جهازك قبل ما تيجي</h2>
      <p className="text-sm text-slate-400 mb-1">تقييم مبدئي لأي آيفون من 11 لحد 18، حسب المساحة والضريبة والبطارية والحالة. الرقم ده سعر شراء تقريبي من المحل للجهاز، مش سعر بيعه. السعر النهائي بعد الفحص في الفرع.</p>
      {DEMO_UI && <div className={note + ' mb-2 font-bold'}>نسخة تجريبية: أي رقم هنا مش عرض حقيقي ومش معتمد.</div>}
      <form onSubmit={send}>
        <label className={lbl}>الموديل</label>
        <select className={input} value={f.model} onChange={(e) => setModel(e.target.value)}>
          {models.map((m) => <option key={m.model}>{m.model}</option>)}
        </select>
        <label className={lbl}>المساحة</label>
        <select className={input} value={f.storage} onChange={(e) => set('storage', Number(e.target.value))}>
          {storages.map((s) => <option key={s} value={s}>{storageText(s)}</option>)}
        </select>
        <label className={lbl}>الضريبة</label>
        <select className={input} value={f.tax} onChange={(e) => set('tax', e.target.value)}>
          <option value="exempt">معفي من الضريبة</option>
          <option value="taxed">عليه ضريبة</option>
          <option value="unknown">مش عارف</option>
        </select>
        <label className={lbl}>نسبة البطارية (٢٠ إلى ١٠٠)</label>
        <input className={input} type="text" inputMode="numeric" pattern="[0-9]*" placeholder="مثال: 85" value={f.battery}
          onChange={(e) => set('battery', e.target.value.replace(/[^\d]/g, '').replace(/^0+(?=\d)/, '').slice(0, 3))} />
        <Check checked={f.screen} onChange={(v) => set('screen', v)}>الشاشة متغيّرة</Check>
        <Check checked={f.back} onChange={(v) => set('back', v)}>الظهر متغيّر</Check>
        <Check checked={f.faceId} onChange={(v) => set('faceId', v)}>Face ID مش شغّال</Check>
        <Check checked={f.noBox} onChange={(v) => set('noBox', v)}>من غير علبة</Check>
        <Check checked={f.defect} onChange={(v) => set('defect', v)}>فيه عيب تاني (كاميرا، سماعة، شاحن...)</Check>
        <label className={lbl}>ملاحظات عن الجهاز (اختياري)</label>
        <textarea className={input} rows={3} maxLength={500} value={f.notes} placeholder="مثلاً: حالته، أي عيوب أو إصلاحات، الإكسسوارات، والسعر اللي ناوي عليه" onChange={(e) => set('notes', e.target.value)} />
        <div className="text-xs text-slate-500 mt-1">{String(f.notes || '').length} / 500</div>
        <button className={btn + ' mt-4'} type="submit" disabled={busy}>{busy ? 'جاري حساب التقييم…' : 'احسب التقييم المبدئي'}</button>
      </form>

      {res && res.status === 'ok' && (
        <div className="mt-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
          {res.demo && <div className={note + ' mb-3 font-bold'}>نسخة تجريبية: الأرقام دي مش عرض حقيقي.</div>}
          <div className="text-xs text-emerald-300 font-bold mb-1">سعر الشراء التقريبي من المحل</div>
          <div className="text-2xl font-extrabold text-cyan-400">{fmt(res.low)} إلى {fmt(res.high)} ج.م</div>
          <div className="text-xs text-slate-400 mt-1">أعلى رقم في المدى هو أقصى سعر بندفعه للجهاز بحالته دي. السعر النهائي بعد الفحص في الفرع.</div>
          <div className="mt-3 pt-3 border-t border-emerald-500/20 text-sm text-slate-300">
            <div className="text-xs text-slate-400 mb-1">إزاي طلع الرقم:</div>
            <ul className="space-y-1">
              <li className="flex items-center justify-between gap-3">
                <span>سعر الموديل ده بحالته الأساسية</span>
                <span dir="ltr" className="text-slate-200">{fmt(res.baseLow)} / {fmt(res.baseHigh)}</span>
              </li>
              {res.parts.length === 0 && <li className="text-slate-400">مفيش خصومات: البطارية حوالي ٩٠٪ ومن غير عيوب معلنة.</li>}
              {res.parts.length > 0 && <li className="text-[11px] text-slate-500">الخصم على الحد الأدنى / أعلى المدى</li>}
              {res.parts.map((p, i) => (
                <li key={i} className="flex items-center justify-between gap-3">
                  <span>{PART_LABEL[p.k] ? PART_LABEL[p.k](p) : p.k}</span>
                  <span dir="ltr" className={p.egp < 0 ? 'text-red-300' : 'text-emerald-300'}>{(p.egpLow > 0 ? '+' : '') + fmt(p.egpLow)} / {(p.egp > 0 ? '+' : '') + fmt(p.egp)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="text-xs text-slate-400 mt-2">{CONF_TEXT[res.conf] ? CONF_TEXT[res.conf](res.n) : ''}</div>
          {(res.notes || []).map((n, i) => <div key={i} className="text-xs text-amber-200 mt-1">{NOTE_TEXT[n] || ''}</div>)}
        </div>
      )}
      {res && res.status === 'invalid_battery' && (
        <div className="mt-4 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
          اكتب نسبة البطارية الحقيقية زي ما هي ظاهرة في إعدادات الجهاز (من 20 لـ 100) عشان تقدر تاخد تقييم.
        </div>
      )}
      {res && res.status === 'inspection' && (
        <div className="mt-4 p-4 rounded-xl bg-slate-800 text-slate-200 text-sm">
          مش هقدر أحدد سعر للجهاز ده من هنا. ابعتلنا التفاصيل وهنقيّمه بالفحص.
        </div>
      )}
      {res && res.status === 'error' && (
        <div className="mt-4 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">راجع البيانات وجرّب تاني.</div>
      )}
      {res && res.status !== 'error' && res.status !== 'invalid_battery' && (
        <p className="mt-4">
          <a className={btn} href={waAhmed(msg)} target="_blank" rel="noreferrer">بيع أو بدّل على واتساب</a>
        </p>
      )}
      <p className="text-xs text-slate-400 mt-3">جهازك أندرويد أو موديل أقدم من 11؟ <a className="text-emerald-300 font-bold" href={waAhmed('عايز أبيع أو أبدّل جهازي، وده الموديل والحالة: ')} target="_blank" rel="noreferrer">ابعته على واتساب وهنقيّمه بعد الفحص</a>.</p>
    </section>
  );
}


const normalizeSearchText = (value) => String(value || '').toLowerCase()
  .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/[،؛؟]/g, ' ').replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ').replace(/\s+/g, ' ').trim();
const NEW_SYNONYMS = { 'ايفون': ['iphone'], 'ابل': ['apple', 'iphone'], 'برو': ['pro'], 'ماكس': ['max'], 'بلس': ['plus'], 'اير': ['air'], 'معفي': ['معفي', 'exempt'], 'ضريبه': ['ضريبه', 'tax'] };
const matchesNewSearch = (text, query) => {
  const q = normalizeSearchText(query).replace(/(^| )اي فون(?= |$)/g, '$1ايفون');
  if (!q) return true;
  const hay = ' ' + normalizeSearchText(text) + ' ';
  const words = hay.trim().split(' ').filter(Boolean); return q.split(' ').filter(Boolean).every((token) => /^\d+$/.test(token) ? words.some((w) => w === token || w === token + 'gb' || w === token + 'g' || w === 'ip' + token || w === 'iphone' + token) : [token, ...(NEW_SYNONYMS[token] || [])].some((alt) => hay.includes(normalizeSearchText(alt))));
};
const inBudget = (price, budget) => {
  const v = Number(price) || 0;
  if (!budget || budget === 'all') return true;
  if (!v) return false;
  if (budget === 'u10') return v <= 10000;
  if (budget === '10-20') return v >= 10000 && v <= 20000;
  if (budget === '20-40') return v >= 20000 && v <= 40000;
  if (budget === '40+') return v >= 40000;
  return true;
};

function NewCatalog() {
  const [d, setD] = useState(null);
  const [filters, setFilters] = useState({ search: '', condition: 'all', budget: 'all', sort: 'recommended' });
  useEffect(() => {
    fetch('/api/catalog').then((r) => r.json()).then(setD).catch(() => setD({ status: 'unavailable', items: [] }));
  }, []);
  useEffect(() => {
    const onFilters = (e) => setFilters(e.detail || { search: '', condition: 'all', budget: 'all', sort: 'recommended' });
    window.addEventListener('delta-catalog-filters', onFilters);
    return () => window.removeEventListener('delta-catalog-filters', onFilters);
  }, []);
  if (!d || d.status !== 'ok' || !d.items.length) return null;
  if (filters.condition === 'used') return null;
  const visible = d.items.filter((i) => {
    const taxText = i.tax === 'exempt' ? 'معفي exempt' : i.tax === 'taxed' ? 'عليه ضريبة tax' : '';
    const text = [i.name, i.storage, i.color, taxText, i.esim ? 'esim e-sim' : '', ...(i.tags || [])].filter(Boolean).join(' ');
    return matchesNewSearch(text, filters.search) && inBudget(i.price, filters.budget);
  });
  const items = [...visible].sort((a, b) => {
    if (filters.sort === 'price-asc') return (Number(a.price) || 0) - (Number(b.price) || 0);
    if (filters.sort === 'price-desc') return (Number(b.price) || 0) - (Number(a.price) || 0);
    return Number(b.available) - Number(a.available);
  });
  return (
    <section id="new-iphone" style={{ scrollMarginTop: 150 }} className={card}>
      <h2 className="text-2xl font-extrabold text-white mb-3">آيفون جديد</h2>
      <p className={note + ' mb-2'}>
        أكّد التوفر والسعر على واتساب.
        {d.updated ? <>{' آخر تحديث للقائمة: '}<span dir="ltr" style={{ whiteSpace: 'nowrap' }}>{d.updated}</span></> : null}
      </p>
      <p className="text-xs text-slate-400 mb-1">{items.length} جهاز آيفون جديد مطابق للبحث والفلاتر الحالية.</p>
      {items.length === 0 && (
        <div className="py-8 text-center text-sm text-slate-400 space-y-3">
          <p>لا توجد أجهزة آيفون جديدة مطابقة للبحث والفلاتر دي حالياً.</p>
          <button type="button" onClick={() => window.dispatchEvent(new Event('delta-clear-filters'))} className="bg-white/10 border border-white/15 text-white font-bold px-5 py-2.5 rounded-xl">امسح البحث والفلاتر</button>
        </div>
      )}
      {items.map((i, k) => {
        const taxT = i.tax === 'exempt' ? 'معفي' : i.tax === 'taxed' ? 'عليه ضريبة' : null;
        const t = i.name + ' ' + i.storage + (taxT ? ' ' + taxT : '') + (i.esim ? ' e-SIM' : '') + (i.color ? ' ' + i.color : '');
        return (
          <div key={k} className={'flex items-center justify-between gap-3 py-3 ' + (k ? 'border-t border-slate-800 ' : '') + (i.available ? '' : 'opacity-50')}>
            <div className="min-w-0">
              <div className="font-bold text-white">{i.name} <span dir="ltr">{i.storage}</span></div>
              <div className="text-xs text-slate-400 mt-0.5">{[taxT, i.esim ? 'e-SIM' : null, i.color].concat(i.tags).filter(Boolean).filter((x, j, a) => a.indexOf(x) === j).join(' · ')}</div>
            </div>
            <div className="text-left shrink-0">
              <div className="font-bold text-white text-lg">{fmt(i.price)} ج.م</div>
              {i.available ? (
                <a href={wa('عايز أسأل عن ' + t + ' بسعر ' + fmt(i.price) + ' ج.م، وعايز أتأكد من التوفر')} target="_blank" rel="noreferrer"
                  className="text-xs text-emerald-400 font-semibold">اطلب على واتساب</a>
              ) : <span className="text-xs text-slate-500">غير متاح حاليا</span>}
            </div>
          </div>
        );
      })}
    </section>
  );
}

export default function Valuation() {
  return (
    <div dir="rtl" className="bg-[#060a12] text-slate-100 font-sans pb-12">
      <div className="max-w-6xl mx-auto px-4 pt-2 grid gap-4 lg:grid-cols-2 items-start">
        <ValuationForm />
        <NewCatalog />
      </div>
      <div className="mt-12"><SiteFooter /></div>
    </div>
  );
}
