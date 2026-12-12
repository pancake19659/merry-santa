// snow.js - gentle pixel snowfall + twinkling stars on one full-screen canvas

export function startSnow(canvas, { reduced = false } = {}) {
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let dpr = 1;
  let flakes = [];
  let stars = [];
  let raf = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    build();
  }

  function build() {
    const count = Math.max(40, Math.min(160, Math.round((w * h) / 9000)));
    flakes = Array.from({ length: count }, () => newFlake(true));
    stars = Array.from({ length: Math.round(count / 4) }, () => ({
      x: Math.random() * w,
      y: Math.random() * h * 0.85,
      phase: Math.random() * Math.PI * 2,
      speed: 0.2 + Math.random() * 0.5,
      size: Math.random() < 0.15 ? 2 : 1,
    }));
  }

  function newFlake(anywhere) {
    const depth = Math.random();
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -4,
      size: depth < 0.3 ? 1 : depth < 0.75 ? 2 : 3,
      speed: 8 + depth * 30,
      drift: (Math.random() - 0.5) * 6,
      swaySpeed: 0.3 + Math.random() * 0.7,
      swayAmp: 4 + Math.random() * 10,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + depth * 0.55,
    };
  }

  let last = performance.now();
  let t = 0;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;

    ctx.clearRect(0, 0, w, h);

    // stars
    for (const s of stars) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.globalAlpha = tw * 0.7;
      ctx.fillStyle = '#ffe9b8';
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
    }

    // snow
    for (const f of flakes) {
      f.y += f.speed * dt;
      f.x += (f.drift + Math.sin(t * f.swaySpeed + f.phase) * f.swayAmp * 0.4) * dt;
      if (f.y > h + 4) Object.assign(f, newFlake(false));
      if (f.x < -6) f.x = w + 6;
      if (f.x > w + 6) f.x = -6;
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
    }

    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }

  function drawStatic() {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
    }
    ctx.globalAlpha = 1;
  }

  window.addEventListener('resize', resize);
  resize();

  if (reduced) {
    drawStatic();
  } else {
    raf = requestAnimationFrame(frame);
  }

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
  };
}
