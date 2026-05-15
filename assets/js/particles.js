(function () {
  const canvas = document.getElementById('particles-bg');
  if (!canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Pull theme color from the inline CSS variable so the particles match the palette.
  function hexToRgb(hex) {
    const c = (hex || '').replace('#', '').trim();
    if (c.length === 3) return [parseInt(c[0] + c[0], 16), parseInt(c[1] + c[1], 16), parseInt(c[2] + c[2], 16)];
    if (c.length === 6) return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
    return [43, 33, 27];
  }
  const inkHex = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();
  const [R, G, B] = hexToRgb(inkHex);

  const SPEED = 0.22;
  const CONNECT_DIST = 135;
  const PARTICLE_ALPHA = 0.42;
  const LINE_ALPHA_MAX = 0.22;

  let w = 0, h = 0, particles = [], rafId = 0, running = false;

  function targetCount() {
    const area = window.innerWidth * window.innerHeight;
    return Math.min(80, Math.max(25, Math.floor(area / 14000)));
  }

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function init() {
    const n = targetCount();
    particles = new Array(n);
    for (let i = 0; i < n; i++) {
      particles[i] = {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * SPEED,
        vy: (Math.random() - 0.5) * SPEED,
      };
    }
  }

  function tick() {
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -5) p.x = w + 5;
      else if (p.x > w + 5) p.x = -5;
      if (p.y < -5) p.y = h + 5;
      else if (p.y > h + 5) p.y = -5;
    }

    const cd2 = CONNECT_DIST * CONNECT_DIST;
    ctx.lineWidth = 1;
    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < cd2) {
          const alpha = (1 - Math.sqrt(d2) / CONNECT_DIST) * LINE_ALPHA_MAX;
          ctx.strokeStyle = 'rgba(' + R + ',' + G + ',' + B + ',' + alpha + ')';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    ctx.fillStyle = 'rgba(' + R + ',' + G + ',' + B + ',' + PARTICLE_ALPHA + ')';
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = requestAnimationFrame(tick);
  }

  function start() { if (!running) { running = true; tick(); } }
  function stop()  { if (running)  { running = false; cancelAnimationFrame(rafId); } }

  resize();
  init();
  start();

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { resize(); init(); }, 200);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(); else start();
  });
})();
