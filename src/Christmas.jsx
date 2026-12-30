import React from 'react';

// زينة الكريسماس: قبعة على اللوجو، سلسلة لمبات أعلى الصفحة، وكرات معلّقة.
// كل الحركة CSS خفيفة (opacity/transform بس) وبتقف خالص مع prefers-reduced-motion.

export const XMAS = {
  red: '#c62828',
  green: '#1b5e20',
  gold: '#d4af37',
};

// قبعة بابا نويل — SVG صغيرة بتتحط فوق اللوجو
export function SantaHat({ className = '' }) {
  return (
    <svg viewBox="0 0 64 48" aria-hidden="true" className={className}>
      <path d="M10 34c2-13 12-24 26-24 7 0 12 3 15 8 2 4 1 8-2 11-3 3-7 4-12 4H14l-4 1Z" fill={XMAS.red} />
      <path d="M10 34c9-3 25-3 39-1 3 .3 4 2 3 5-1 3-4 4-8 3-11-3-22-3-32 1-3 1-4-1-2-8Z" fill="#f8fafc" opacity=".95" />
      <circle cx="52" cy="10" r="6" fill="#f8fafc" />
      <path d="M36 12c-4 2-7 6-8 11" stroke="#8e1f1f" strokeWidth="2" fill="none" opacity=".6" />
    </svg>
  );
}

// سلسلة لمبات: SVG على عرض الصفحة، كل لمبة بتنوّر بالتناوب
export function Garland({ bulbs = 16 }) {
  const w = 1200;
  const step = w / (bulbs - 1);
  const colors = [XMAS.red, XMAS.green, XMAS.gold];
  return (
    <div aria-hidden="true" className="dt-garland pointer-events-none fixed inset-x-0 top-0 z-40">
      <svg viewBox={`0 0 ${w} 64`} preserveAspectRatio="none" className="w-full h-12 sm:h-14">
        <path
          d={`M0 6 Q ${w / 2} 34 ${w} 6`}
          fill="none"
          stroke="rgba(148,163,184,.45)"
          strokeWidth="2"
        />
        {Array.from({ length: bulbs }).map((_, i) => {
          const t = i / (bulbs - 1);
          const x = i * step;
          const y = 6 + Math.sin(Math.PI * t) * 28;
          const c = colors[i % colors.length];
          return (
            <g key={i} className="dt-bulb" style={{ animationDelay: `${(i % 6) * 1.4}s` }}>
              <line x1={x} y1={y - 2} x2={x} y2={y + 4} stroke="rgba(148,163,184,.5)" strokeWidth="1.5" />
              <circle cx={x} cy={y + 8} r="4.5" fill={c} />
              <circle cx={x} cy={y + 8} r="9" fill={c} opacity=".22" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// كرات/أجراس معلّقة من أعلى الشاشة — مخفية على الموبايل
export function Ornaments() {
  const items = [
    { left: '8%', color: XMAS.red, size: 26, delay: '0s' },
    { left: '22%', color: XMAS.gold, size: 20, delay: '-1.2s' },
    { left: '78%', color: XMAS.green, size: 24, delay: '-2.1s' },
    { left: '92%', color: XMAS.red, size: 18, delay: '-3s' },
  ];
  return (
    <div aria-hidden="true" className="dt-ornaments pointer-events-none fixed inset-x-0 top-0 z-30 hidden md:block">
      {items.map((o, i) => (
        <div key={i} className="dt-ornament" style={{ left: o.left, animationDelay: o.delay }}>
          <span className="dt-ornament-wire" />
          <span
            className="dt-ornament-ball"
            style={{ width: o.size, height: o.size, background: `radial-gradient(circle at 35% 30%, #ffffff66, ${o.color} 60%)` }}
          />
        </div>
      ))}
    </div>
  );
}

// أيقونة هدية للزرار
export function GiftIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="8" width="18" height="13" rx="2" />
      <path d="M3 12h18M12 8v13" />
      <path d="M12 8S9.5 3 7 4.5C5 5.7 6.5 8 9 8h3Zm0 0s2.5-5 5-3.5C19 5.7 17.5 8 15 8h-3Z" />
    </svg>
  );
}

// بوكيه إضاءة دافي خلف الهيرو — ستاتيك، من غير أي أنيميشن
export function WarmBokeh() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-24 right-[-10%] h-72 w-72 rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(212,175,55,.20), transparent 65%)' }} />
      <div className="absolute top-10 left-[-8%] h-80 w-80 rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(198,40,40,.16), transparent 65%)' }} />
      <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(27,94,32,.18), transparent 70%)' }} />
    </div>
  );
}
