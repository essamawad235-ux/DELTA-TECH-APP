import React, { useEffect, useState } from 'react';
import { SiteFooter } from './Hero.jsx';
import SHOP_INFO from './shopInfo.mjs';

const WA = SHOP_INFO.whatsapp;
const MODELS = ['iPhone 11', 'iPhone 11 Pro', 'iPhone 11 Pro Max', 'iPhone 12', 'iPhone 12 Pro', 'iPhone 12 Pro Max',
  'iPhone 13', 'iPhone 13 Pro', 'iPhone 13 Pro Max', 'iPhone 14', 'iPhone 14 Plus', 'iPhone 14 Pro', 'iPhone 14 Pro Max',
  'iPhone 15', 'iPhone 15 Plus', 'iPhone 15 Pro', 'iPhone 15 Pro Max', 'iPhone 16', 'iPhone 16 Plus', 'iPhone 16 Pro',
  'iPhone 16 Pro Max', 'iPhone 17', 'iPhone 17 Pro', 'iPhone 17 Pro Max', 'iPhone 18 Pro', 'iPhone 18 Pro Max', 'iPhone Air'];
const STORAGES = [64, 128, 256, 512, 1024];

const DEMO_UI = typeof window !== 'undefined' && /[?&]demo=1/.test(window.location.search);
const card = 'bg-gradient-to-b from-white/[0.05] to-white/[0.02] border border-white/10 rounded-3xl p-5 sm:p-8 scroll-mt-28';
const input = 'w-full bg-[#060a12] border border-white/10 rounded-2xl px-4 py-3 text-base text-white focus:outline-none focus:border-cyan-400/70';
const lbl = 'block text-xs text-slate-400 mt-4 mb-1.5';
const btn = 'inline-block bg-gradient-to-l from-emerald-400 to-emerald-500 hover:brightness-110 text-slate-950 px-6 py-3 rounded-2xl text-sm font-extrabold transition';
const fmt = (n) => Number(n).toLocaleString('en-US');
const wa = (text) => 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
const WA_AHMED = SHOP_INFO.phones[1].replace(/^0/, '20');
const waAhmed = (text) => 'https://wa.me/' + WA_AHMED + '?text=' + encodeURIComponent(text);
const note = 'bg-amber-500/10 border border-amber-500/30 text-amber-200 px-4 py-3 rounded-xl text-sm';

// أرقام الموبايل المصري: 010 / 011 / 012 / 015
const normalizePhone = (v) => String(v || '').replace(/[^\d]/g, '').replace(/^0020/, '').replace(/^20/, '0');
const isValidEgyptPhone = (v) => /^01[0125]\d{8}$/.test(normalizePhone(v));

function Check({ checked, onChange, children }) {
  return (
    <label className="flex items-center gap-3 my-3 text-sm text-slate-200">
      <input type="checkbox" className="w-5 h-5 accent-cyan-500" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {children}
    </label>
  );
}

function ValuationForm() {
  const [f, setF] = useState({ model: 'iPhone 13', storage: 128, tax: 'exempt', battery: '85', back: false, screen: false, noBox: false, defect: false, notes: '' });
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [hp, setHp] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [leadSent, setLeadSent] = useState(false);
  const [leadAccepted, setLeadAccepted] = useState(false);
  const set = (k, v) => { setF({ ...f, [k]: v }); setRes(null); setLeadSent(false); };

  const send = async (e) => {
    e.preventDefault();
    setPhoneError('');
    const rawBat = String(f.battery || '').trim();
    if (!/^\d{1,3}$/.test(rawBat)) { setRes({ status: 'invalid_battery' }); return; }
    if (Number(rawBat) < 50) { setRes({ status: 'inspection' }); return; }
    if (!isValidEgyptPhone(phone)) {
      setPhoneError('اكتب رقم موبايل مصري صحيح (11 رقم يبدأ بـ 010 أو 011 أو 012 أو 015) عشان نقدر نكلمك.');
      return;
    }
    setBusy(true);
    let data = null;
    try {
      const r = await fetch('/api/valuate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: f.model, storage: f.storage, tax: f.tax, battery: batteryNum, backReplaced: f.back,
          screenReplaced: f.screen, noBox: f.noBox, otherDefect: f.defect, demo: DEMO_UI }),
      });
      data = await r.json();
    } catch (err) {
      data = { status: 'inspection' };
    }
    setRes(data);
    {
      // بنسجّل الطلب حتى لو مفيش تقييم رقمي — رقم العميل هو اللي بيهم الفريق
      const ok = data && data.status === 'ok';
      try {
        const lr = await fetch('/api/lead', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            name, phone: normalizePhone(phone), model: f.model, storage: f.storage,
            condition: spec, estimateLow: ok ? data.low : 0, estimateHigh: ok ? data.high : 0,
            notes: f.notes, hp, page: window.location.pathname,
          }),
        });
        const lj = await lr.json().catch(() => ({}));
        setLeadAccepted(Boolean(lr.ok));
        setLeadSent(Boolean(lr.ok && lj.stored));
      } catch (err) {
        setLeadAccepted(false);
        setLeadSent(false);
      }
    }
    setBusy(false);
  };

  const batteryNum = Math.min(100, Math.max(50, Math.round(Number(f.battery) || 0)));
  const spec = f.model + ' ' + f.storage + 'GB، ' + (f.tax === 'exempt' ? 'معفي من الضريبة' : f.tax === 'taxed' ? 'عليه ضريبة' : 'الضريبة مش معروفة') + '، بطارية ' + batteryNum + '%' +
    (f.back ? '، ظهر متغيّر' : '') + (f.screen ? '، شاشة متغيّرة' : '') + (f.noBox ? '، بدون علبة' : '') + (f.defect ? '، فيه عيب' : '');
  const quote = res && res.status === 'ok' ? 'سعر شراء تقريبي من المحل ' + fmt(res.low) + ' إلى ' + fmt(res.high) + ' ج.م (تجربة محدودة، السعر النهائي بعد الفحص)' : 'محتاج فحص للتقييم';
  const notesClean = String(f.notes || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  const msg = 'عايز أبيع أو أبدّل جهازي:\n' + spec + (notesClean ? '\nملاحظات: ' + notesClean : '') + '\n' + quote +
    (normalizePhone(phone) ? '\nرقمي: ' + normalizePhone(phone) : '') + (name.trim() ? '\nالاسم: ' + name.trim() : '');

  return (
    <section id="valuation" style={{ scrollMarginTop: 150 }} className={card}>
      <h2 className="text-2xl font-extrabold text-white mb-1">اعرف سعر جهازك قبل ما تيجي</h2>
      <p className="text-sm text-slate-400 mb-1">تقييم مبدئي لآيفون 13 و15 (128 جيجا) بحالة سليمة وبالعلبة. الرقم ده سعر شراء تقريبي من المحل للجهاز، مش سعر بيعه. باقي الأجهزة والحالات بتتقيّم بعد الفحص. السعر النهائي بعد الفحص في الفرع.</p>
      {DEMO_UI && <div className={note + ' mb-2 font-bold'}>نسخة تجريبية: أي رقم هنا مش عرض حقيقي ومش معتمد.</div>}
      <form onSubmit={send} noValidate>
        <label className={lbl} htmlFor="val-model">الموديل</label>
        <select id="val-model" className={input} value={f.model} onChange={(e) => set('model', e.target.value)}>
          {MODELS.map((m) => <option key={m}>{m}</option>)}
        </select>
        <label className={lbl} htmlFor="val-storage">المساحة</label>
        <select id="val-storage" className={input} value={f.storage} onChange={(e) => set('storage', Number(e.target.value))}>
          {STORAGES.map((s) => <option key={s} value={s}>{s >= 1024 ? '1TB' : s + 'GB'}</option>)}
        </select>
        <label className={lbl} htmlFor="val-tax">الضريبة</label>
        <select id="val-tax" className={input} value={f.tax} onChange={(e) => set('tax', e.target.value)}>
          <option value="exempt">معفي من الضريبة</option>
          <option value="taxed">عليه ضريبة</option>
          <option value="unknown">مش عارف</option>
        </select>
        <label className={lbl} htmlFor="val-battery">نسبة البطارية (٥٠ إلى ١٠٠)</label>
        <input id="val-battery" className={input} type="text" inputMode="numeric" pattern="[0-9]*" placeholder="85" value={f.battery}
          onChange={(e) => set('battery', e.target.value.replace(/[^\d]/g, '').replace(/^0+(?=\d)/, '').slice(0, 3))} />
        <Check checked={f.back} onChange={(v) => set('back', v)}>الظهر متغيّر</Check>
        <Check checked={f.screen} onChange={(v) => set('screen', v)}>الشاشة متغيّرة</Check>
        <Check checked={f.noBox} onChange={(v) => set('noBox', v)}>من غير علبة</Check>
        <Check checked={f.defect} onChange={(v) => set('defect', v)}>فيه عيب تاني (كاميرا، بصمة الوش، شاحن...)</Check>

        <label className={lbl} htmlFor="val-phone">رقم الموبايل (عشان نكلمك)</label>
        <input id="val-phone" className={input} type="tel" dir="ltr" inputMode="tel" autoComplete="tel"
          placeholder="01xxxxxxxxx" value={phone}
          aria-invalid={phoneError ? 'true' : 'false'}
          aria-describedby={phoneError ? 'val-phone-error' : undefined}
          onChange={(e) => { setPhone(e.target.value.replace(/[^\d+\s-]/g, '').slice(0, 16)); setPhoneError(''); }} />
        {phoneError && <p id="val-phone-error" className="text-xs text-red-300 mt-1.5">{phoneError}</p>}

        <label className={lbl} htmlFor="val-name">الاسم (اختياري)</label>
        <input id="val-name" className={input} type="text" autoComplete="name" maxLength={60} value={name}
          placeholder="اسمك" onChange={(e) => setName(e.target.value)} />

        <label className={lbl} htmlFor="val-notes">ملاحظات عن الجهاز (اختياري)</label>
        <textarea id="val-notes" className={input} rows={3} maxLength={500} value={f.notes} placeholder="مثلاً: حالته، أي عيوب أو إصلاحات، الإكسسوارات، والسعر اللي ناوي عليه" onChange={(e) => set('notes', e.target.value)} />
        <div className="text-xs text-slate-400 mt-1">{String(f.notes || '').length} / 500</div>

        {/* فخ السبام: مخفي عن الناس، لازم يفضل فاضي */}
        <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
          <label htmlFor="val-company">Company</label>
          <input id="val-company" type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
        </div>

        <button className={btn + ' mt-4'} type="submit" disabled={busy}>{busy ? 'بنحسب...' : 'احسب التقييم المبدئي'}</button>
        <p className="text-xs text-slate-400 mt-2">بالضغط على الزرار بتوافق إننا نكلمك على الرقم ده بخصوص جهازك. الرقم مش بيظهر لأي حد تاني.</p>
      </form>

      {res && res.status === 'ok' && (
        <div className="mt-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
          {res.demo && <div className={note + ' mb-3 font-bold'}>
            نسخة تجريبية: الأرقام دي مش عرض حقيقي.</div>}
          <div className="text-xl font-bold text-cyan-400">{fmt(res.low)} إلى {fmt(res.high)} ج.م</div>
          <div className="text-sm text-slate-300 mt-2">{spec}، بالعلبة، من غير تغيير قطع ولا عيوب</div>
          <div className="text-sm text-slate-400 mt-1">ده سعر شراء تقريبي من المحل، مش سعر بيعه. السعر النهائي بعد الفحص في الفرع.</div>
          {leadSent && (
            <div className="mt-3 text-sm text-emerald-200 bg-emerald-500/10 border border-emerald-400/30 rounded-xl p-3">
              وصلنا طلبك باسم {name.trim() ? name.trim() + ' و' : ''}رقم <span dir="ltr">{normalizePhone(phone)}</span>. التقييم ده <b>مبدئي</b> والسعر النهائي بعد فحص الجهاز في الفرع، وهنكلمك على نفس الرقم.
            </div>
          )}
          {!leadSent && leadAccepted && (
            <div className="mt-3 text-sm text-amber-200 bg-amber-500/10 border border-amber-400/30 rounded-xl p-3">
              التقييم ده <b>مبدئي</b> والسعر النهائي بعد الفحص. عشان نستلم طلبك رسمياً ونكلمك، ابعتلنا التفاصيل على واتساب من الزرار اللي تحت.
            </div>
          )}
        </div>
      )}
      {res && res.status === 'invalid_battery' && (
        <div className="mt-4 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
          اكتب نسبة البطارية الحقيقية زي ما هي ظاهرة في إعدادات الجهاز (من 50 لـ 100) عشان تقدر تاخد تقييم.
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
          <a className={btn} href={waAhmed(msg)} target="_blank" rel="noreferrer">كمّل على واتساب</a>
        </p>
      )}
    </section>
  );
}

function NewCatalog() {
  const [d, setD] = useState(null);
  useEffect(() => {
    fetch('/api/catalog').then((r) => r.json()).then(setD).catch(() => setD({ status: 'unavailable', items: [] }));
  }, []);
  if (!d || d.status !== 'ok' || !d.items.length) return null;
  const items = [...d.items].sort((a, b) => Number(b.available) - Number(a.available));
  return (
    <section id="new-iphone" style={{ scrollMarginTop: 150 }} className={card}>
      <h2 className="text-2xl font-extrabold text-white mb-3">آيفون جديد</h2>
      <p className={note + ' mb-2'}>
        أكّد التوفر والسعر على واتساب.
        {d.updated ? <>{' آخر تحديث للقائمة: '}<span dir="ltr" style={{ whiteSpace: 'nowrap' }}>{d.updated}</span></> : null}
      </p>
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
              ) : <span className="text-xs text-slate-400">غير متاح حاليا</span>}
            </div>
          </div>
        );
      })}
    </section>
  );
}

export default function Valuation() {
  return (
    <div dir="rtl" className="bg-[#060a12] text-slate-100 font-sans pb-24 sm:pb-12">
      <div className="max-w-6xl mx-auto px-4 pt-2 grid gap-4 lg:grid-cols-2 items-start">
        <ValuationForm />
        <NewCatalog />
      </div>
      <div className="mt-12"><SiteFooter /></div>
    </div>
  );
}
