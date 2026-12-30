import React, { useEffect, useRef, useState } from 'react';

// ثيم كريسماس خفيف: تلج على canvas + سلسلة أنوار فوق + زرار إيقاف/تشغيل.
// بيظهر في موسم الكريسماس بس (1 ديسمبر – 8 يناير) وبيحترم تقليل الحركة.
const inSeason = () => {
  const now = new Date();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  return m === 12 || (m === 1 && d <= 8);
};

const LIGHT_COLORS = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#fde68a'];

export default function ChristmasTheme() {
  const canvasRef = useRef(null);
  const [on, setOn] = useState(true);
  const [season] = useState(inSeason);

  useEffect(() => {
    if (!season || !on) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let flakes = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = window.innerWidth < 640 ? 70 : 130;
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 1 + Math.random() * 2.6,
        speed: 0.4 + Math.random() * 1.1,
        drift: Math.random() * Math.PI * 2,
        driftSpeed: 0.004 + Math.random() * 0.012,
        opacity: 0.35 + Math.random() * 0.6,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      flakes.forEach((f) => {
        f.y += f.speed;
        f.drift += f.driftSpeed;
        f.x += Math.sin(f.drift) * 0.6;
        if (f.y > window.innerHeight + 6) {
          f.y = -6;
          f.x = Math.random() * window.innerWidth;
        }
        if (f.x > window.innerWidth + 6) f.x = -6;
        if (f.x < -6) f.x = window.innerWidth + 6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.opacity})`;
        ctx.fill();
      });
      raf = window.requestAnimationFrame(draw);
    };

    resize();
    if (reduced) {
      // لقطة تلج ثابتة من غير حركة
      flakes.forEach((f) => {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.opacity})`;
        ctx.fill();
      });
    } else {
      raf = window.requestAnimationFrame(draw);
    }
    window.addEventListener('resize', resize);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [season, on]);

  if (!season) return null;

  const bulbs = Array.from({ length: 48 }, (_, i) => i);

  return (
    <>
      <style>{`
        @keyframes delta-twinkle { 0%,100% { opacity: 1; filter: brightness(1.25); } 50% { opacity: .45; filter: brightness(.8); } }
        @keyframes delta-sway { 0%,100% { transform: rotate(-2.5deg); } 50% { transform: rotate(2.5deg); } }
        .delta-bulb { animation: delta-twinkle 1.6s ease-in-out infinite; transform-origin: top center; }
        @media (prefers-reduced-motion: reduce) { .delta-bulb { animation: none; } }
      `}</style>

      {on && (
        <>
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            style={{
              position: 'fixed', inset: 0, width: '100%', height: '100%',
              pointerEvents: 'none', zIndex: 60,
            }}
          />
          {/* سلسلة أنوار الكريسماس فوق الصفحة */}
          <div
            aria-hidden="true"
            style={{
              position: 'fixed', top: 0, left: 0, right: 0, height: 34,
              pointerEvents: 'none', zIndex: 61, overflow: 'hidden',
            }}
          >
            <svg width="100%" height="34" preserveAspectRatio="none" viewBox="0 0 1200 34" style={{ display: 'block' }}>
              <path d="M0,2 Q150,30 300,6 T600,6 T900,6 T1200,2" fill="none" stroke="rgba(52,211,153,.55)" strokeWidth="2" />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', justifyContent: 'space-between', padding: '0 6px' }}>
              {bulbs.map((i) => (
                <span
                  key={i}
                  className="delta-bulb"
                  style={{
                    width: 8, height: 12, borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                    background: LIGHT_COLORS[i % LIGHT_COLORS.length],
                    boxShadow: `0 0 10px 2px ${LIGHT_COLORS[i % LIGHT_COLORS.length]}`,
                    marginTop: 6 + Math.abs(Math.sin(i * 0.9)) * 12,
                    animationDelay: `${(i % 8) * 0.2}s`,
                    flexShrink: 0,
                  }}
                />
              ))}
            </div>
          </div>
          {/* شريط تهنئة صغير */}
          <div
            aria-hidden="true"
            style={{
              position: 'fixed', top: 40, insetInlineStart: '50%', transform: 'translateX(50%)',
              zIndex: 61, pointerEvents: 'none',
              background: 'linear-gradient(135deg, rgba(127,29,29,.92), rgba(20,83,45,.92))',
              border: '1px solid rgba(251,191,36,.65)', color: '#fef3c7',
              borderRadius: 999, padding: '3px 16px', fontSize: 13, fontWeight: 700,
              boxShadow: '0 6px 20px rgba(0,0,0,.45)', whiteSpace: 'nowrap',
            }}
          >
            🎄 أجواء الكريسماس في دلتا 🎅
          </div>
        </>
      )}

      <button
        type="button"
        onClick={() => setOn((v) => !v)}
        aria-label={on ? 'إيقاف ثيم الكريسماس' : 'تشغيل ثيم الكريسماس'}
        title={on ? 'إيقاف التلج' : 'تشغيل التلج'}
        style={{
          position: 'fixed', bottom: 92, insetInlineStart: 14, zIndex: 62,
          width: 44, height: 44, borderRadius: '50%', cursor: 'pointer',
          border: '1px solid rgba(251,191,36,.7)',
          background: on ? 'linear-gradient(135deg,#14532d,#7f1d1d)' : 'rgba(2,6,23,.9)',
          fontSize: 20, lineHeight: 1, boxShadow: '0 8px 22px rgba(0,0,0,.5)',
          opacity: on ? 1 : 0.75,
        }}
      >
        🎄
      </button>
    </>
  );
}
