import React from 'react';

// زينة الكريسماس: قبعة على اللوجو، فرع صنوبر على الهيدر، كرات معلّقة، وكرات على الكروت.
// كل الحركة CSS خفيفة (opacity/transform بس) وبتقف خالص مع prefers-reduced-motion.

export const XMAS = {
  red: '#c62828',
  green: '#1b5e20',
  gold: '#d4af37',
};

// قبعة بابا نويل — SVG صغيرة بتتحط فوق اللوجو وفوق كروت الأجهزة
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

// فرع صنوبر على طول الهيدر + لمبات صفراء دافية + كرات حمراء/دهبي
export function Garland({ bulbs = 18 }) {
  const w = 1200;
  const step = w / (bulbs - 1);
  const balls = [3, 8, 13];
  const needle = (x, y, len, angle, key) => {
    const rad = (angle * Math.PI) / 180;
    return (
      <line
        key={key}
        x1={x}
        y1={y}
        x2={x + Math.cos(rad) * len}
        y2={y + Math.sin(rad) * len}
        stroke="#1b5e20"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity=".95"
      />
    );
  };
  return (
    <div aria-hidden="true" className="dt-garland pointer-events-none fixed inset-x-0 top-0 z-40">
      <svg viewBox={`0 0 ${w} 72`} preserveAspectRatio="none" className="w-full h-14 sm:h-16">
        {/* الفرع نفسه */}
        <path d={`M0 8 Q ${w / 2} 44 ${w} 8`} fill="none" stroke="#14532d" strokeWidth="7" strokeLinecap="round" />
        <path d={`M0 8 Q ${w / 2} 44 ${w} 8`} fill="none" stroke="#166534" strokeWidth="4" strokeLinecap="round" />
        {/* إبر الصنوبر */}
        {Array.from({ length: 90 }).map((_, i) => {
          const t = i / 89;
          const x = t * w;
          const y = 8 + Math.sin(Math.PI * t) * 36;
          const side = i % 2 === 0 ? 1 : -1;
          return needle(x, y, 7 + (i % 3), side > 0 ? 55 + (i % 12) : 125 - (i % 12), `n${i}`);
        })}
        {/* لمبات صفراء صغيرة متدلّية */}
        {Array.from({ length: bulbs }).map((_, i) => {
          const t = i / (bulbs - 1);
          const x = i * step;
          const y = 8 + Math.sin(Math.PI * t) * 36;
          return (
            <g key={`b${i}`} className="dt-bulb" style={{ animationDelay: `${(i % 5) * 1.6}s` }}>
              <line x1={x} y1={y} x2={x} y2={y + 7} stroke="rgba(148,163,184,.45)" strokeWidth="1.2" />
              <circle cx={x} cy={y + 11} r="3.4" fill="#fde68a" />
              <circle cx={x} cy={y + 11} r="7.5" fill="#fbbf24" opacity=".28" />
            </g>
          );
        })}
        {/* كرات حمراء ودهبي */}
        {balls.map((idx, k) => {
          const t = idx / (bulbs - 1);
          const x = idx * step;
          const y = 8 + Math.sin(Math.PI * t) * 36;
          const c = k % 2 === 0 ? XMAS.red : XMAS.gold;
          return (
            <g key={`o${k}`}>
              <line x1={x} y1={y} x2={x} y2={y + 9} stroke="rgba(148,163,184,.45)" strokeWidth="1.2" />
              <circle cx={x} cy={y + 17} r="6.5" fill={c} />
              <circle cx={x - 2} cy={y + 15} r="2" fill="#ffffff" opacity=".45" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// كرات معلّقة من أعلى الشاشة — مخفية على الموبايل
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
