import React, { useEffect, useState } from 'react';
import { SiteFooter } from './Hero.jsx';
import MODELS_DATA from './valuationModels.json';

const WA = '201111860871';
// القايمة جاية من نفس بيانات التسعير (src/valuationModels.json) — مفيش موديل/سعة من غير سعر.
const MODEL_KEYS = Object.keys(MODELS_DATA.models || {});
const MODELS = MODEL_KEYS.map((k) => 'iPhone ' + k);
const STORAGES_FOR = (label) => {
  const key = String(label || '').replace(/^iPhone\s*/i, '');
  return (MODELS_DATA.models || {})[key] || [];
};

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

function Check({ checked, onChange, children }) {
  return (
    <label className="flex items-center gap-3 my-3 text-sm text-slate-200">
      <input type="checkbox" className="w-5 h-5 accent-cyan-500" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {children}
    </label>
  );
}

function ValuationForm() {
  const [f, setF] = useState({ model: 'iPhone 13', storage: 128, tax: 'exempt', battery: '', back: false, screen: false, noBox: false, defect: false, blocked: false, notes: '' });
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => { setF({ ...f, [k]: v }); setRes(null); };

  const send = async (e) => {
    e.preventDefault();
    const rawBat = String(f.battery || '').trim();
    if (!/^\d{1,3}$/.test(rawBat)) { setRes({ status: 'invalid_battery' }); return; }
    if (Number(rawBat) < 50) { setRes({ status: 'inspection' }); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/valuate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: f.model, storage: f.storage, tax: f.tax, battery: batteryNum, backReplaced: f.back,
          screenReplaced: f.screen, noBox: f.noBox, otherDefect: f.defect, blocked: f.blocked, notes: notesClean, demo: DEMO_UI }),
      });
      setRes(await r.json());
    } catch (err) {
      setRes({ status: 'inspection' });
    }
    setBusy(false);
  };

  const batteryNum = Math.min(100, Math.max(50, Math.round(Number(f.battery) || 0)));
  const spec = f.model + ' ' + f.storage + 'GB، ' + (f.tax === 'exempt' ? 'معفي من الضريبة' : f.tax === 'taxed' ? 'عليه ضريبة' : 'الضريبة مش معروفة') + '، بطارية ' + batteryNum + '%' +
    (f.back ? '، ظهر متغيّر' : '') + (f.screen ? '، شاشة متغيّرة' : '') + (f.noBox ? '، بدون علبة' : '') + (f.defect ? '، فيه عيب' : '');
  const quote = res && res.status === 'ok' ? 'سعر شراء تقريبي من المحل ' + fmt(res.low) + ' إلى ' + fmt(res.high) + ' ج.م (تجربة محدودة، السعر النهائي بعد الفحص)' : 'محتاج فحص للتقييم';
  const notesClean = String(f.notes || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  const msg = 'عايز أبيع أو أبدّل جهازي:\n' + spec + (notesClean ? '\nملاحظات: ' + notesClean : '') + '\n' + quote;

  return (
    <section id="valuation" style={{ scrollMarginTop: 150 }} className={card}>
      <h2 className="text-2xl font-extrabold text-white mb-1">اعرف سعر جهازك قبل ما تيجي</h2>
      <p className="text-sm text-slate-400 mb-1">تقييم مبدئي لموديلات آيفون من 11 لحد 18 وAir، حسب المساحة والضريبة والبطارية والحالة. الرقم ده سعر شراء تقريبي من المحل للجهاز، مش سعر بيعه. الأندرويد وباقي الحالات بتتقيّم على واتساب وبعد الفحص. السعر النهائي بعد الفحص في الفرع.</p>
      {DEMO_UI && <div className={note + ' mb-2 font-bold'}>نسخة تجريبية: أي رقم هنا مش عرض حقيقي ومش معتمد.</div>}
      <form onSubmit={send}>
        <label className={lbl}>الموديل</label>
        <select className={input} value={f.model} onChange={(e) => {
          const next = e.target.value;
          const list = STORAGES_FOR(next);
          setF({ ...f, model: next, storage: list.includes(f.storage) ? f.storage : list[0] });
          setRes(null);
        }}>
          {MODELS.map((m) => <option key={m}>{m}</option>)}
        </select>
        <label className={lbl}>المساحة</label>
        <select className={input} value={f.storage} onChange={(e) => set('storage', Number(e.target.value))}>
          {STORAGES_FOR(f.model).map((s) => <option key={s} value={s}>{s >= 1024 ? '1TB' : s + 'GB'}</option>)}
        </select>
        <label className={lbl}>الضريبة</label>
        <select className={input} value={f.tax} onChange={(e) => set('tax', e.target.value)}>
          <option value="exempt">معفي من الضريبة</option>
          <option value="taxed">عليه ضريبة</option>
          <option value="unknown">مش عارف</option>
        </select>
        <label className={lbl}>نسبة البطارية (٥٠ إلى ١٠٠)</label>
        <input className={input} type="text" inputMode="numeric" pattern="[0-9]*" placeholder="مثال: 85" value={f.battery}
          onChange={(e) => set('battery', e.target.value.replace(/[^\d]/g, '').replace(/^0+(?=\d)/, '').slice(0, 3))} />
        <Check checked={f.back} onChange={(v) => set('back', v)}>الظهر متغيّر</Check>
        <Check checked={f.screen} onChange={(v) => set('screen', v)}>الشاشة متغيّرة</Check>
        <Check checked={f.noBox} onChange={(v) => set('noBox', v)}>من غير علبة</Check>
        <Check checked={f.defect} onChange={(v) => set('defect', v)}>فيه عيب تاني (كاميرا، بصمة الوش، شاحن...)</Check>
        <Check checked={f.blocked} onChange={(v) => set('blocked', v)}>الجهاز مكبوت (مقفول أو محظور)</Check>
        <label className={lbl}>ملاحظات عن الجهاز (اختياري)</label>
        <textarea className={input} rows={3} maxLength={500} value={f.notes} placeholder="مثلاً: حالته، أي عيوب أو إصلاحات، الإكسسوارات، والسعر اللي ناوي عليه" onChange={(e) => set('notes', e.target.value)} />
        <div className="text-xs text-slate-500 mt-1">{String(f.notes || '').length} / 500</div>
        <button className={btn + ' mt-4'} type="submit" disabled={busy}>{busy ? 'جاري حساب التقييم…' : 'احسب التقييم المبدئي'}</button>
      </form>
      <p className="text-xs text-slate-400 mt-3">موديلك مش في القايمة؟ <a className="text-emerald-300 font-bold" href={waAhmed('عايز أبيع أو أبدّل جهازي، وده الموديل والحالة: ')} target="_blank" rel="noreferrer">كلمنا واتساب وهنقيّمه بعد الفحص</a>.</p>

      {res && res.status === 'ok' && (
        <div className="mt-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
          {res.demo && <div className={note + ' mb-3 font-bold'}>
            نسخة تجريبية: الأرقام دي مش عرض حقيقي.</div>}
          <div className="text-xl font-bold text-cyan-400">{fmt(res.low)} إلى {fmt(res.high)} ج.م</div>
          {res.reason && <div className="text-xs text-cyan-200/80 mt-1">إزاي طلع الرقم: {res.reason}</div>}
          {res.basis && <div className="text-xs text-slate-500 mt-1">{res.basis}{res.confidence ? ` · الثقة: ${res.confidence === 'high' ? 'عالية' : res.confidence === 'medium' ? 'متوسطة' : 'مقبولة'}` : ''}</div>}
          <div className="text-sm text-slate-300 mt-2">{spec}{f.noBox ? '' : '، بالعلبة'}{!f.back && !f.screen && !f.defect ? '، من غير تغيير قطع ولا عيوب معلنة' : ''}</div>
          <div className="text-sm text-slate-400 mt-1">ده سعر شراء تقريبي من المحل، مش سعر بيعه. السعر النهائي بعد الفحص في الفرع.</div>
        </div>
      )}
      {res && res.status === 'invalid_battery' && (
        <div className="mt-4 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
          اكتب نسبة البطارية الحقيقية زي ما هي ظاهرة في إعدادات الجهاز (من 50 لـ 100) عشان تقدر تاخد تقييم.
        </div>
      )}
      {res && res.status === 'blocked' && (
        <div className="mt-4 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm font-bold">
          الجهاز المكبوت محتاج فحص قبل ما نحدد سعر — كلمنا واتساب.
        </div>
      )}
      {res && res.status === 'inspection' && (
        <div className="mt-4 p-4 rounded-xl bg-slate-800 text-slate-200 text-sm">
          مش هقدر أحدد سعر دقيق للجهاز ده من هنا. ابعتلنا التفاصيل وهنقيّمه بالفحص.
        </div>
      )}
      {res && res.status === 'demo_off' && (
        <div className="mt-4 p-4 rounded-xl bg-slate-800 text-slate-200 text-sm">
          التسعير التلقائي مش شغّال لسه. ابعتلنا التفاصيل على واتساب وهنقيّم جهازك بعد الفحص.
        </div>
      )}
      {res && res.status === 'disabled' && (
        <div className="mt-4 p-4 rounded-xl bg-slate-800 text-slate-200 text-sm">
          التسعير التلقائي مش شغّال دلوقتي. ابعتلنا تفاصيل الجهاز على واتساب وهنقيّمه بعد الفحص.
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

const isNewIphone = (item) => {
  const name = String(item.deviceName || '');
  if (!/iphone|^\s*ip\s?\d/i.test(name)) return false;
  const text = name + ' ' + String(item.specs || '');
  if (/مستعمل|مستعملة|used/i.test(text)) return false;
  return /جديد|جديدة|new|sealed|متبرشم/i.test(text);
};

function NewCatalog() {
  const [d, setD] = useState(null);
  const [filters, setFilters] = useState({ search: '', condition: 'all', budget: 'all', sort: 'recommended' });
  useEffect(() => {
    // نفس مصدر قائمة الأجهزة الرئيسية: لقطة الكتالوج. مفيش سعر تاني محسوب هنا،
    // عشان الجهاز الواحد ما يظهرش بسعرين على نفس الصفحة.
    fetch('/api/public-catalog')
      .then((r) => r.json())
      .then((doc) => {
        const raw = doc && doc.fields && doc.fields.specs && doc.fields.specs.stringValue;
        const list = raw ? JSON.parse(raw) : [];
        setD({ items: (Array.isArray(list) ? list : []).filter((i) => i && i.status === 'متاح') });
      })
      .catch(() => setD({ items: [] }));
  }, []);
  useEffect(() => {
    const onFilters = (e) => setFilters(e.detail || { search: '', condition: 'all', budget: 'all', sort: 'recommended' });
    window.addEventListener('delta-catalog-filters', onFilters);
    return () => window.removeEventListener('delta-catalog-filters', onFilters);
  }, []);
  if (!d || !d.items.length) return null;
  if (filters.condition === 'used') return null;
  const visible = d.items.filter((i) => {
    if (!isNewIphone(i)) return false;
    const text = [i.deviceName, i.specs].filter(Boolean).join(' ');
    return matchesNewSearch(text, filters.search) && inBudget(i.expectedSellPrice, filters.budget);
  });
  const items = [...visible].sort((a, b) => {
    if (filters.sort === 'price-asc') return (Number(a.expectedSellPrice) || 0) - (Number(b.expectedSellPrice) || 0);
    if (filters.sort === 'price-desc') return (Number(b.expectedSellPrice) || 0) - (Number(a.expectedSellPrice) || 0);
    return (Number(b.expectedSellPrice) || 0) - (Number(a.expectedSellPrice) || 0);
  });
  return (
    <section id="new-iphone" style={{ scrollMarginTop: 150 }} className={card}>
      <h2 className="text-2xl font-extrabold text-white mb-3">آيفون جديد</h2>
      <p className={note + ' mb-2'}>
        أكّد التوفر والسعر على واتساب.
      </p>
      <p className="text-xs text-slate-400 mb-1">{items.length} جهاز آيفون جديد مطابق للبحث والفلاتر الحالية.</p>
      {items.length === 0 && (
        <div className="py-8 text-center text-sm text-slate-400 space-y-3">
          <p>لا توجد أجهزة آيفون جديدة مطابقة للبحث والفلاتر دي حالياً.</p>
          <button type="button" onClick={() => window.dispatchEvent(new Event('delta-clear-filters'))} className="bg-white/10 border border-white/15 text-white font-bold px-5 py-2.5 rounded-xl">امسح البحث والفلاتر</button>
        </div>
      )}
      {items.map((i, k) => {
        const t = `${i.deviceName} ${i.specs || ''}`.trim();
        const specsText = String(i.specs || '').replace(/اللون\s*:\s*[^،,]+/g, '').replace(/[\s،,]+$/, '').trim();
        const priceText = fmt(i.expectedSellPrice);
        return (
          <div key={i.id || k} className={'flex items-center justify-between gap-3 py-3 ' + (k ? 'border-t border-slate-800 ' : '')}>
            <div className="min-w-0">
              <div className="font-bold text-white">{i.deviceName}</div>
              {specsText && <div className="text-xs text-slate-400 mt-0.5">{specsText}</div>}
            </div>
            <div className="text-left shrink-0">
              <div className="font-bold text-white text-lg">{priceText} ج.م</div>
              <a href={wa('عايز أسأل عن ' + t + ' بسعر ' + priceText + ' ج.م، وعايز أتأكد من التوفر')} target="_blank" rel="noreferrer"
                className="text-xs text-emerald-400 font-semibold">اطلب على واتساب</a>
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
