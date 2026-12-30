import React, { useEffect, useRef } from 'react';

// تلج فوق الصفحة كلها: canvas واحد، ندف على شكل نجمة تلج ❄، ٣٠ إطار/ثانية كحد أقصى،
// بيبدأ من أول لحظة، وبيتوقف بس لو المستخدم طلب تقليل الحركة. مفيش أي تفاعل (pointer-events: none).
export default function Snow({ flakes = 40 }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    // التلج مايتقفلش أبدًا: تقليل الحركة أو جهاز ضعيف = ندف أقل وأبطأ، مش إيقاف
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    const calm = !!(reduce && reduce.matches);

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let floor = 0; // أعلى الشريط السفلي الثابت — الندف بتقف عليه وتتكوّم
    // رياح من حركة المستخدم: سويب أفقي أو سكرول سريع بيدفع الندف ويهدى بعدها
    const wind = { x: 0, y: 0 };
    // مرجع صغير للاختبار: بيتقرأ منه اتجاه الرياح الحالي (مش بيأثر على أي حاجة)
    window.__dtSnowWind = wind;
    const dots = [];
    const sprites = {};

    // ندفة واحدة مرسومة مرة واحدة لكل مقاس، وبعدها بنرسمها كصورة — أرخص بكتير من رسم ٦ خطوط × ٤٠ ندفة كل إطار
    const makeSprite = (r, px) => {
      const size = Math.ceil(r * 2 * px) + 2;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const cx = size / 2;
      const cy = size / 2;
      g.strokeStyle = '#eaf6ff';
      g.lineWidth = Math.max(1, px * 0.9);
      g.lineCap = 'round';
      for (let i = 0; i < 3; i += 1) {
        const a = (Math.PI / 3) * i;
        const dx = Math.cos(a) * r * px;
        const dy = Math.sin(a) * r * px;
        g.beginPath();
        g.moveTo(cx - dx, cy - dy);
        g.lineTo(cx + dx, cy + dy);
        g.stroke();
      }
      return c;
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const bar = document.querySelector('[data-snow-floor]');
      const barTop = bar ? bar.getBoundingClientRect().top : h;
      floor = Math.min(h, Math.max(0, barTop));
      for (const k of Object.keys(sprites)) delete sprites[k];
    };

    const seed = () => {
      dots.length = 0;
      const base = w < 640 ? Math.min(12, Math.round(flakes * 0.3)) : flakes;
      // أقل حاجة ٨ ندف على أي جهاز، ومع تقليل الحركة ٨ ندف بطيئة
      const count = Math.max(8, calm ? 8 : base);
      for (let i = 0; i < count; i += 1) {
        const r = 2.2 + Math.random() * 2.4;
        const key = r < 3 ? 's' : r < 4 ? 'm' : 'l';
        if (!sprites[key]) sprites[key] = makeSprite(key === 's' ? 2.6 : key === 'm' ? 3.4 : 4.2, dpr);
        dots.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r,
          sprite: sprites[key],
          vy: (26 + Math.random() * 40) * (calm ? 0.35 : 1), // بكسل/ثانية — نزول واضح
          vx: -8 + Math.random() * 16,
          drift: Math.random() * Math.PI * 2,
          alpha: 0.4 + Math.random() * 0.55,
          spin: -0.6 + Math.random() * 1.2,
          rot: Math.random() * Math.PI,
          settled: false,
        });
      }
    };

    resize();
    seed();

    let raf = 0;
    let last = 0;
    const STEP = 1000 / 30;

    const draw = (t) => {
      raf = window.requestAnimationFrame(draw);
      if (document.hidden) return;
      if (t - last < STEP) return;
      const dt = Math.min(64, t - last) / 1000;
      last = t;
      // الرياح بتهدى بسرعة (ease) وترجع للصفر
      const damp = Math.pow(0.06, dt);
      wind.x *= damp;
      wind.y *= damp;
      if (Math.abs(wind.x) < 1) wind.x = 0;
      if (Math.abs(wind.y) < 1) wind.y = 0;
      ctx.clearRect(0, 0, w, h);
      let settledCount = 0;
      for (const d of dots) {
        if (d.settled) {
          settledCount += 1;
          // الندف المتكوّمة بتلمع خفيف وبتقف مكانها
          ctx.globalAlpha = d.alpha * 0.85;
          const s2 = d.r * 2;
          ctx.drawImage(d.sprite, d.x - s2 / 2, d.y - s2 / 2, s2, s2);
          continue;
        }
        d.drift += dt * 0.9;
        d.x += (d.vx + wind.x) * dt + Math.sin(d.drift) * 10 * dt;
        d.y += (d.vy + wind.y) * dt;
        d.rot += d.spin * dt;
        // التكوّم على حافة الشريط السفلي — بحد أقصى ١٢ ندفة عشان مايبقاش زحمة
        if (d.y >= floor - d.r && floor < h && settledCount < 16) {
          d.y = floor - d.r * 0.6;
          d.settled = true;
          settledCount += 1;
          ctx.globalAlpha = d.alpha * 0.85;
          const s2 = d.r * 2;
          ctx.drawImage(d.sprite, d.x - s2 / 2, d.y - s2 / 2, s2, s2);
          continue;
        }
        if (d.y > h + 8) { d.y = -8; d.x = Math.random() * w; }
        if (d.x < -8) d.x = w + 8;
        if (d.x > w + 8) d.x = -8;
        ctx.globalAlpha = d.alpha;
        const s = d.r * 2;
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.drawImage(d.sprite, -s / 2, -s / 2, s, s);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    };

    // ---- رياح من السويب والسكرول ----
    let lastX = null;
    let lastT = 0;
    let lastScrollY = window.scrollY || 0;
    let lastScrollT = 0;
    const pushWind = (vx, vy) => {
      wind.x = Math.max(-1200, Math.min(1200, wind.x + vx * 0.55));
      wind.y = Math.max(-800, Math.min(800, wind.y + vy * 0.35));
    };
    const onTouchStart = (e) => {
      const t = e.touches && e.touches[0];
      if (!t) return;
      lastX = t.clientX;
      lastT = performance.now();
    };
    const onTouchMove = (e) => {
      const t = e.touches && e.touches[0];
      if (!t || lastX === null) return;
      const now = performance.now();
      const dt = Math.max(16, now - lastT) / 1000;
      const vx = (t.clientX - lastX) / dt;
      pushWind(vx, -Math.abs(vx) * 0.08);
      lastX = t.clientX;
      lastT = now;
    };
    const onTouchEnd = () => { lastX = null; };
    const onScroll = () => {
      const now = performance.now();
      const y = window.scrollY || 0;
      const dt = Math.max(16, now - lastScrollT) / 1000;
      const vy = (y - lastScrollY) / dt;
      if (Math.abs(vy) > 400) pushWind(0, -vy * 0.12);
      lastScrollY = y;
      lastScrollT = now;
    };
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    const onResize = () => { resize(); seed(); };
    window.addEventListener('resize', onResize);
    raf = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('scroll', onScroll);
    };
  }, [flakes]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="dt-snow pointer-events-none fixed inset-0 w-full h-full"
    />
  );
}
