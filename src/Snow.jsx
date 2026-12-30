import React, { useEffect, useRef } from 'react';

// تلج فوق الصفحة كلها: canvas واحد، ندف على شكل نجمة تلج ❄، ٣٠ إطار/ثانية كحد أقصى،
// بيبدأ من أول لحظة، وبيتوقف بس لو المستخدم طلب تقليل الحركة. مفيش أي تفاعل (pointer-events: none).
export default function Snow({ flakes = 40 }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce && reduce.matches) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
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
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const k of Object.keys(sprites)) delete sprites[k];
    };

    const seed = () => {
      dots.length = 0;
      const count = w < 640 ? Math.min(20, Math.round(flakes * 0.5)) : flakes;
      for (let i = 0; i < count; i += 1) {
        const r = 2.2 + Math.random() * 2.4;
        const key = r < 3 ? 's' : r < 4 ? 'm' : 'l';
        if (!sprites[key]) sprites[key] = makeSprite(key === 's' ? 2.6 : key === 'm' ? 3.4 : 4.2, dpr);
        dots.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r,
          sprite: sprites[key],
          vy: 18 + Math.random() * 34, // بكسل/ثانية — نزول واضح
          vx: -8 + Math.random() * 16,
          drift: Math.random() * Math.PI * 2,
          alpha: 0.4 + Math.random() * 0.55,
          spin: -0.6 + Math.random() * 1.2,
          rot: Math.random() * Math.PI,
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
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.drift += dt * 0.9;
        d.x += d.vx * dt + Math.sin(d.drift) * 10 * dt;
        d.y += d.vy * dt;
        d.rot += d.spin * dt;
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

    const onResize = () => { resize(); seed(); };
    window.addEventListener('resize', onResize);
    raf = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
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
