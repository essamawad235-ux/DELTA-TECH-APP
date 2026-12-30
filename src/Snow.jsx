import React, { useEffect, useRef } from 'react';

// تلج خفيف فوق الصفحة كلها. canvas واحد، ~٤٠ ندفة، ٣٠ إطار/ثانية كحد أقصى،
// بيتوقف لو المستخدم طلب تقليل الحركة أو التاب مش ظاهر. مفيش أي تفاعل (pointer-events: none).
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

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const seed = () => {
      dots.length = 0;
      const count = w < 640 ? Math.min(20, Math.round(flakes * 0.5)) : flakes;
      for (let i = 0; i < count; i += 1) {
        dots.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1 + Math.random() * 2.2,
          vy: 12 + Math.random() * 26, // بكسل/ثانية
          vx: -6 + Math.random() * 12,
          drift: Math.random() * Math.PI * 2,
          alpha: 0.25 + Math.random() * 0.5,
        });
      }
    };

    resize();
    seed();

    let raf = 0;
    let last = 0;
    const STEP = 1000 / 24; // سقف ٢٤ إطار/ثانية — التلج مش محتاج أكتر، وبيوفر على الموبايل

    const draw = (t) => {
      raf = window.requestAnimationFrame(draw);
      if (document.hidden) return;
      if (t - last < STEP) return;
      const dt = Math.min(64, t - last) / 1000;
      last = t;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#e8f6ff';
      for (const d of dots) {
        d.drift += dt * 0.8;
        d.x += d.vx * dt + Math.sin(d.drift) * 8 * dt;
        d.y += d.vy * dt;
        if (d.y > h + 4) { d.y = -4; d.x = Math.random() * w; }
        if (d.x < -4) d.x = w + 4;
        if (d.x > w + 4) d.x = -4;
        ctx.globalAlpha = d.alpha;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const onResize = () => { resize(); seed(); };
    window.addEventListener('resize', onResize);

    // التلج بيبدأ بعد ما الصفحة تخلص تحميل + ثانيتين، عشان مايزاحمش أول رسم ولا يزوّد
    // وقت الحجب على الموبايل. الأولوية دايمًا للي العميل جاي يشوفه.
    let started = false;
    let timer = 0;
    const start = () => {
      if (started) return;
      started = true;
      raf = window.requestAnimationFrame(draw);
    };
    const schedule = () => { timer = window.setTimeout(start, 2000); };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });

    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', schedule);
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
