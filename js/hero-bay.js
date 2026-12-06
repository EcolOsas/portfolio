// Room behind the opening billboard.
// A slow Canvas 2D wash — horizon glow, a few out-of-focus lights, static grain —
// so the HTML screens read as displays standing in a space, not cards on a page.
// The loop stops when the hero is offscreen. Reduced motion draws a single frame.

import { createRenderGate, prefersReducedMotion } from './render-loop.js';

function makeNoiseTile() {
  const tile = document.createElement('canvas');
  tile.width = 140;
  tile.height = 140;
  const ctx = tile.getContext('2d');
  const img = ctx.createImageData(140, 140);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const v = 90 + Math.random() * 150;
    data[i] = data[i + 1] = data[i + 2] = v;
    data[i + 3] = Math.random() < 0.55 ? 0 : 28 + Math.random() * 40;
  }
  ctx.putImageData(img, 0, 0);
  return tile;
}

export function initHeroBay() {
  const canvas = document.getElementById('heroBay');
  const hero = document.getElementById('top');
  if (!canvas || !hero) return;

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const noise = makeNoiseTile();
  let pattern = null;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let reduced = prefersReducedMotion();

  const lights = [
    { x: 0.08, y: 0.62, r: 90, teal: true, a: 0.16 },
    { x: 0.18, y: 0.38, r: 26, teal: true, a: 0.07 },
    { x: 0.9, y: 0.46, r: 110, teal: false, a: 0.12 },
    { x: 0.78, y: 0.28, r: 18, teal: false, a: 0.08 },
    { x: 0.5, y: 0.92, r: 160, teal: true, a: 0.06 },
    { x: 0.62, y: 0.18, r: 14, teal: true, a: 0.05 },
  ];

  function resize() {
    const rect = hero.getBoundingClientRect();
    const nw = Math.max(1, Math.round(rect.width));
    const nh = Math.max(1, Math.round(rect.height));
    const nd = Math.min(window.devicePixelRatio || 1, 1.5);
    if (nw === w && nh === h && nd === dpr) return;
    w = nw;
    h = nh;
    dpr = nd;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    pattern = ctx.createPattern(noise, 'repeat');
  }

  function draw(timeMs) {
    resize();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#080b10');
    sky.addColorStop(0.48, '#0b1216');
    sky.addColorStop(1, '#050607');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const pulse = reduced ? 1 : 0.92 + Math.sin(timeMs * 0.00035) * 0.08;
    for (let i = 0; i < lights.length; i++) {
      const L = lights[i];
      const cx = L.x * w;
      const cy = L.y * h;
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, L.r * (w / 1280 + 0.65));
      const alpha = L.a * pulse;
      const color = L.teal
        ? `rgba(90, 180, 176, ${alpha.toFixed(3)})`
        : `rgba(214, 150, 78, ${alpha.toFixed(3)})`;
      glow.addColorStop(0, color);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }

    // Dark floor so the title reflection has something to sit on.
    const floor = ctx.createLinearGradient(0, h * 0.72, 0, h);
    floor.addColorStop(0, 'rgba(5, 8, 10, 0)');
    floor.addColorStop(0.45, 'rgba(6, 12, 14, 0.45)');
    floor.addColorStop(1, 'rgba(3, 4, 5, 0.82)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);

    if (pattern) {
      ctx.save();
      ctx.globalAlpha = 0.045;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  const gate = createRenderGate({
    target: hero,
    onVisibility: () => {},
    onWake: () => {},
    fpsCap: 20,
  });

  function tick(ts) {
    draw(ts);
    if (!reduced) gate.schedule(tick);
  }

  draw(0);
  window.addEventListener('resize', () => draw(reduced ? 0 : performance.now()), { passive: true });
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => draw(reduced ? 0 : performance.now()));
    ro.observe(hero);
  }

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMotion = () => {
    reduced = motionQuery.matches;
    draw(0);
    if (!reduced) gate.wake();
  };
  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', onMotion);
  }

  if (!reduced) gate.start(tick);
}
