import React from 'react';
import { WarmBokeh, GiftIcon } from './Christmas.jsx';

const WA = '201111860871';
const wa = (t) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;

const SERVICES = [
  { i: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>', t: 'بيع وشراء موبايلات', d: 'جديد ومستعمل، وبنشتري جهازك بعد الفحص.', q: 'عايز أستفسر عن موبايل' },
  { i: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>', t: 'سكرينات وسكنز بالليزر', d: 'قص مخصوص على مقاس جهازك.', q: 'عايز سكرينة ليزر لجهازي' },
  { i: '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="2" y="14" width="5" height="7" rx="2"/><rect x="17" y="14" width="5" height="7" rx="2"/>', t: 'إكسسوارات', d: 'جرابات وشواحن وسماعات.', q: 'عايز أسأل عن إكسسوارات' },
  { i: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.6-.6-.6-2.6z"/>', t: 'صيانة موبايلات', d: 'فحص وإصلاح الأعطال.', q: 'عايز أسأل عن صيانة' },
];

const CHIPS = ['سعر واضح', 'فحص قدامك', 'تقييم مبدئي أونلاين'];
const HOURS = 'يوميًا 12 ظهرًا – 12 منتصف الليل · الجمعة 2 ظهرًا – 12 منتصف الليل';
function shopOpenNow() {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const weekday = parts.find((x) => x.type === 'weekday')?.value;
    const hour = Number(parts.find((x) => x.type === 'hour')?.value);
    return hour >= (weekday === 'Fri' ? 14 : 12) && hour < 24;
  } catch { return null; }
}

const STEPS = [
  { n: '1', t: 'اختار أو قيّم', d: 'شوف الأجهزة المتاحة، أو اعرف سعر جهازك مبدئياً.' },
  { n: '2', t: 'اتأكد على واتساب', d: 'نأكدلك التوفر والسعر قبل ما تيجي.' },
  { n: '3', t: 'افحص في الفرع', d: 'تفحص الجهاز قدامك، والسعر النهائي بعد الفحص.' },
];

// كارت «لقطة الأسبوع» بياخد بياناته من الكتالوج نفسه — مفيش سعر مكتوب في الكود.
// لو الجهاز اتباع أو مش موجود في القائمة، الكارت بيختفي بدل ما يعرض رقم مش في القائمة.
const FEATURED = { model: /^iphone\s*17\s*$/i, storage: 256, colour: /white|أبيض|ابيض/i, battery: 92, exempt: true };
const pickFeatured = (devices) =>
  (devices || []).find((d) => {
    if (!d || d.status !== 'متاح') return false;
    if (!FEATURED.model.test(String(d.deviceName || '').trim())) return false;
    if (!Number(d.expectedSellPrice)) return false;
    const specs = String(d.specs || '');
    if (!new RegExp(`(^|[^0-9])${FEATURED.storage}\\s*(gb|g|جيجا)`, 'i').test(specs)) return false;
    if (!FEATURED.colour.test(specs)) return false;
    if (!new RegExp(`بطارية\\s*${FEATURED.battery}\\s*%`).test(specs)) return false;
    if (FEATURED.exempt && !/معفي|معفى/.test(specs)) return false;
    return true;
  }) || null;

const cleanSpecs = (s) =>
  String(s || '')
    .replace(/اللون\s*:\s*[^،,]+/g, '')
    .replace(/[\s،,]+$/, '')
    .trim();

export function Hero({ devices = [] }) {
  const featured = pickFeatured(devices);
  const featuredPrice = featured ? Number(featured.expectedSellPrice) : 0;
  const go = (id) => () => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };
  return (
    <section dir="rtl" className="relative">
      <WarmBokeh />
      <style>{`
        @keyframes dtUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
        .dt-up{animation:dtUp .7s ease both}
        .dt-up2{animation:dtUp .7s .12s ease both}
        .dt-up3{animation:dtUp .7s .24s ease both}
        .dt-grad{background:linear-gradient(90deg,#67e8f9,#6ee7b7);-webkit-background-clip:text;background-clip:text;color:transparent}
        @media (prefers-reduced-motion:reduce){.dt-up,.dt-up2,.dt-up3{animation:none}}
      `}</style>
      <div className="relative max-w-6xl mx-auto px-4 pt-10 pb-6 md:pt-16 space-y-12">
        <div className="grid md:grid-cols-[1.1fr_0.9fr] gap-10 items-center">
          <div className="space-y-6">
            <div className="dt-up dt-xmas-badge inline-flex items-center gap-2 text-xs font-bold rounded-full px-3.5 py-1.5">
              <span aria-hidden="true">❄</span> عيد ميلاد مجيد · كل سنة وأنتم طيبين
            </div>
            <div className="dt-up inline-flex items-center gap-2 text-xs font-semibold text-emerald-200 bg-emerald-400/10 border border-emerald-300/20 rounded-full px-3.5 py-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> الحصري، 6 أكتوبر · {shopOpenNow() ? 'مفتوح دلوقتي' : 'مواعيدنا من 12 ظهرًا'}
            </div>
            <h1 className="dt-up text-4xl md:text-5xl font-extrabold text-white leading-[1.25]">
              موبايلات جديدة ومستعملة <span className="dt-grad">بسعر واضح</span> وفحص قدامك
            </h1>
            <p className="dt-up2 text-slate-300 text-base md:text-lg leading-relaxed max-w-xl">
              شوف الأجهزة المتاحة، أو قيّم جهازك مبدئياً، والسعر النهائي بعد الفحص في الفرع.
            </p>
            <div className="dt-up3 flex flex-wrap gap-3">
              <button type="button" onClick={go('devices')} className="dt-xmas-btn inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl hover:brightness-110 font-extrabold shadow-lg shadow-red-900/30 transition">
                <GiftIcon className="w-4 h-4" /> اشتري جهاز
              </button>
              <button type="button" onClick={go('valuation')} className="dt-xmas-btn-alt inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl border font-bold transition">
                <GiftIcon className="w-4 h-4" /> بيع أو بدّل جهازك
              </button>
            </div>
            <div className="dt-up3 flex flex-wrap gap-2 pt-1">
              {CHIPS.map((c) => (
                <span key={c} className="text-xs text-slate-300 bg-white/[0.04] border border-white/10 rounded-full px-3.5 py-1.5">✓ {c}</span>
              ))}
            </div>
          </div>

          {featured && (
          <div className="dt-up2 relative">
            <div aria-hidden="true" className="absolute -inset-6 bg-[radial-gradient(circle,rgba(52,211,153,0.18),transparent_65%)] blur-2xl" />
            <div className="relative rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-5 backdrop-blur dt-xmas-card">
              <img src="/iphone17-hero.jpg" alt={`${featured.deviceName} ${cleanSpecs(featured.specs)}`} className="w-full h-64 sm:h-72 rounded-2xl object-cover ring-1 ring-white/10" />
              <div className="pt-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-200 bg-amber-300/10 border border-amber-300/30 rounded-full px-3 py-1">لقطة الأسبوع</span>
                  <span className="text-3xl font-extrabold text-white">{featuredPrice.toLocaleString('en-US')} <span className="text-sm font-bold text-slate-400">جنيه</span></span>
                </div>
                <div className="text-xl font-extrabold text-white">{featured.deviceName}</div>
                <div className="text-xs text-slate-400 leading-relaxed">{cleanSpecs(featured.specs)}</div>
                <a href={wa(`عايز أحجز ${featured.deviceName} بسعر ${featuredPrice.toLocaleString('en-US')}`)} target="_blank" rel="noreferrer" className="dt-xmas-cta block text-center mt-3 px-5 py-3 rounded-2xl bg-gradient-to-l from-emerald-400 to-emerald-500 hover:brightness-110 text-slate-950 font-extrabold transition">
                  احجزه على واتساب
                </a>
              </div>
            </div>
          </div>
          )}
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          {STEPS.map((s) => (
            <div key={s.n} className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-300/20 to-emerald-300/20 border border-cyan-300/20 text-cyan-200 font-extrabold flex items-center justify-center">{s.n}</div>
              <div>
                <div className="font-bold text-white">{s.t}</div>
                <div className="text-xs text-slate-400 mt-1 leading-relaxed">{s.d}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Hero;

export function Services() {
  return (
    <section dir="rtl" id="services" className="pt-6" style={{ scrollMarginTop: 120 }}>
      <div>
        <h2 id="services-h" className="text-2xl font-extrabold text-white mb-1">خدماتنا</h2>
        <p className="text-sm text-slate-400 mb-4">اضغط على أي خدمة واسأل مباشرة على واتساب.</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {SERVICES.map((s) => (
            <a key={s.t} href={wa(s.q)} target="_blank" rel="noreferrer" className="group block bg-white/[0.03] border border-white/10 hover:border-cyan-300/40 hover:bg-white/[0.06] rounded-2xl p-5 transition">
              <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-xl mb-3" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#67e8f9" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: s.i }} /></div>
              <div className="font-bold text-white text-sm">{s.t}</div>
              <div className="text-xs text-slate-400 mt-1 leading-relaxed">{s.d}</div>
              <div className="text-xs text-emerald-400 mt-3 font-semibold group-hover:translate-x-[-2px] transition">اسأل على واتساب ←</div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  const addr = 'مول دايموند، الدور الأول علوي، الحصري، 6 أكتوبر';
  const map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Diamond Mall Hosary 6th of October');
  return (
    <footer dir="rtl" className="border-t border-white/10 bg-[#04070d]">
      <div className="max-w-7xl mx-auto px-4 py-8 grid gap-6 md:grid-cols-2 items-center">
        <div>
          <div className="text-lg font-extrabold text-white">DELTA TECHNOLOGY</div>
          <div className="text-sm text-slate-400 mt-1">{addr}</div>
          <div className="text-sm text-emerald-300/90 mt-1 font-semibold">{shopOpenNow() ? 'مفتوح دلوقتي · ' : ''}{HOURS}</div>
          <a href={map} target="_blank" rel="noreferrer" className="inline-block mt-2 text-sm text-cyan-300 hover:text-cyan-200 font-semibold">افتح الموقع على الخريطة ←</a>
        </div>
        <div className="flex flex-wrap gap-2 md:justify-end">
          <a href="tel:01111860871" className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white px-4 py-2.5 rounded-xl text-sm" dir="ltr">01111860871</a>
          <a href="tel:01121410749" className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white px-4 py-2.5 rounded-xl text-sm" dir="ltr">01121410749</a>
          <a href={wa('مرحباً، عايز أستفسر')} target="_blank" rel="noreferrer" className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2.5 rounded-xl text-sm font-bold">كلمنا على واتساب</a>
        </div>
      </div>
    </footer>
  );
}
