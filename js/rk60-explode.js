// Scroll-driven RK-60 exploded view.
// Built on the existing Canvas 2D engine (no WebGL). Scroll position — not a
// hijacked wheel — eases the same rigid parts apart. The last stretch of the
// section holds the open assembly before the RK-60 lab scrolls in on its own.
// prefers-reduced-motion freezes a fully open, labeled pose in a normal section.

import { OrbitCamera, Scene3D, v3Add, v3Norm, v3Scale } from './engine3d.js';
import { createRenderGate, prefersReducedMotion } from './render-loop.js';
import { t } from './i18n.js';

const LEGS = [
  { id: 'FL', x: -1, y: 1 },
  { id: 'FR', x: 1, y: 1 },
  { id: 'RL', x: -1, y: -1 },
  { id: 'RR', x: 1, y: -1 },
];

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(u) {
  const t = clamp01(u);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function smoothstep(edge0, edge1, x) {
  const u = clamp01((x - edge0) / (edge1 - edge0));
  return u * u * (3 - 2 * u);
}

/** 0 while the pose settles, then a slow separate, then held at 1. */
export function explodeAmount(progress) {
  const start = 0.06;
  const end = 0.62;
  if (progress <= start) return 0;
  if (progress >= end) return 1;
  return easeInOutCubic((progress - start) / (end - start));
}

/** Caption for the open assembly. Arrives after the parts have finished moving. */
export function holdAmount(progress) {
  return smoothstep(0.72, 0.92, progress);
}

function moved(p, dir, amount) {
  return [p[0] + dir[0] * amount, p[1] + dir[1] * amount, p[2] + dir[2] * amount];
}

function outward(p, mag, z) {
  const len = Math.hypot(p[0], p[1]) || 1;
  return [(p[0] / len) * mag, (p[1] / len) * mag, z];
}

function legChain(sx, sy) {
  return {
    hip: [sx * 0.15, sy * 0.19, 0.3],
    shoulder: [sx * 0.158, sy * 0.25, 0.362],
    knee: [sx * 0.166, sy * 0.332, 0.2],
    ankle: [sx * 0.172, sy * 0.396, 0.078],
    foot: [sx * 0.174, sy * 0.408, 0.022],
  };
}

const HUB = {
  rgb: [186, 194, 202],
  stroke: 'rgba(255,255,255,0.28)',
  lineWidth: 0.6,
  specular: 0.55,
  shininess: 42,
  caps: true,
};

const CARBON = '#23272b';
const CARBON_SHEEN = 'rgba(176, 214, 208, 0.32)';

function drawHub(scene, center, axis, radius, halfLen) {
  const a = v3Norm(axis);
  scene.addCylinder(v3Add(center, v3Scale(a, -halfLen)), v3Add(center, v3Scale(a, halfLen)), radius, 12, HUB);
}

function drawLink(scene, a, b) {
  scene.addSeg(a, b, {
    stroke: CARBON,
    worldWidth: 0.028,
    minWidth: 3.2,
    maxWidth: 18,
  });
  scene.addSeg(a, b, {
    stroke: CARBON_SHEEN,
    worldWidth: 0.008,
    minWidth: 1.1,
    maxWidth: 4.5,
    depthBias: -0.004,
  });
}

function drawQuietFloor(scene, cam) {
  const ctx = scene.ctx;
  const { width, height } = scene;
  const extent = 1.25;
  const step = 0.25;
  const count = Math.round(extent / step);
  ctx.save();
  for (let i = -count; i <= count; i++) {
    const v = i * step;
    const major = i === 0;
    ctx.strokeStyle = major ? 'rgba(150, 196, 192, 0.16)' : 'rgba(150, 196, 192, 0.045)';
    ctx.lineWidth = major ? 1.05 : 0.7;
    const a = cam.project([v, -extent, 0], width, height);
    const b = cam.project([v, extent, 0], width, height);
    if (a && b) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    const c = cam.project([-extent, v, 0], width, height);
    const d = cam.project([extent, v, 0], width, height);
    if (c && d) {
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawLabel(scene, world, text, ox, oy, alpha) {
  if (alpha < 0.03 || !text) return;
  const p = scene.project(world);
  if (!p) return;
  const ctx = scene.ctx;
  const x = Math.max(16, Math.min(scene.width - 16, p.x + ox));
  const y = Math.max(20, Math.min(scene.height - 16, p.y + oy));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = 'rgba(150, 206, 200, 0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + (x - p.x) * 0.42, p.y + (y - p.y) * 0.42);
  ctx.lineTo(x + (ox < 0 ? 8 : -8), y);
  ctx.stroke();
  ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillStyle = 'rgba(244, 239, 230, 0.94)';
  ctx.textAlign = ox < 0 ? 'right' : 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawRobot(scene, amount) {
  const chassis = [0, 0, 0.3];
  const deck = [0, 0, 0.334];
  const jetson = [0, 0.02, 0.362];
  const battery = [0, -0.015, 0.266];
  const chassisShift = moved(chassis, [0, 0, 0.02], amount);
  const deckShift = moved(deck, [0, 0, 0.11], amount);
  const jetsonShift = moved(jetson, [0, 0.02, 0.16], amount);
  const batteryShift = moved(battery, [0, -0.015, -0.1], amount);

  scene.addBox(chassisShift, [0.1325, 0.18, 0.018], null, {
    rgb: [42, 46, 48],
    topRgb: [58, 64, 66],
    stroke: 'rgba(180, 210, 206, 0.28)',
    lineWidth: 0.8,
    specular: 0.32,
    shininess: 28,
  });
  scene.addBox(deckShift, [0.09, 0.12, 0.01], null, {
    rgb: [28, 34, 36],
    topRgb: [40, 52, 54],
    stroke: 'rgba(214, 168, 96, 0.4)',
    lineWidth: 0.7,
    specular: 0.36,
  });
  scene.addBox(jetsonShift, [0.05, 0.036, 0.012], null, {
    rgb: [18, 32, 36],
    topRgb: [32, 86, 90],
    stroke: 'rgba(126, 214, 204, 0.45)',
    lineWidth: 0.7,
    specular: 0.4,
  });
  scene.addBox(batteryShift, [0.07, 0.085, 0.014], null, {
    rgb: [36, 32, 28],
    topRgb: [62, 48, 34],
    stroke: 'rgba(214, 168, 96, 0.28)',
    lineWidth: 0.65,
    specular: 0.22,
  });

  // Nose mark stays on the chassis so the front is obvious once the stack opens.
  const noseZ = chassisShift[2] + 0.02;
  const noseY = chassisShift[1];
  const noseX = chassisShift[0];
  scene.addPoly(
    [
      [noseX, noseY + 0.15, noseZ],
      [noseX + 0.042, noseY + 0.07, noseZ],
      [noseX + 0.016, noseY + 0.084, noseZ],
      [noseX + 0.016, noseY + 0.01, noseZ],
      [noseX - 0.016, noseY + 0.01, noseZ],
      [noseX - 0.016, noseY + 0.084, noseZ],
      [noseX - 0.042, noseY + 0.07, noseZ],
    ],
    { fill: '#e2a95b', stroke: 'rgba(255, 236, 206, 0.7)', lineWidth: 0.8, depthBias: -0.02 }
  );

  let labeled = null;

  for (let i = 0; i < LEGS.length; i++) {
    const leg = LEGS[i];
    const chain = legChain(leg.x, leg.y);
    const hip = moved(chain.hip, outward(chain.hip, 0.045, 0.008), amount);
    const shoulder = moved(chain.shoulder, outward(chain.shoulder, 0.1, 0.02), amount);
    const knee = moved(chain.knee, outward(chain.knee, 0.16, 0.008), amount);
    const ankle = moved(chain.ankle, outward(chain.ankle, 0.22, -0.012), amount);
    const foot = moved(chain.foot, outward(chain.foot, 0.28, -0.04), amount);

    const upper = {
      a: moved(chain.hip, outward(chain.hip, 0.072, 0.014), amount),
      b: moved(chain.shoulder, outward(chain.shoulder, 0.072, 0.014), amount),
    };
    const mid = {
      a: moved(chain.shoulder, outward(chain.shoulder, 0.13, 0.014), amount),
      b: moved(chain.knee, outward(chain.knee, 0.13, 0.014), amount),
    };
    const lower = {
      a: moved(chain.knee, outward(chain.knee, 0.19, -0.004), amount),
      b: moved(chain.ankle, outward(chain.ankle, 0.19, -0.004), amount),
    };

    drawLink(scene, upper.a, upper.b);
    drawLink(scene, mid.a, mid.b);
    drawLink(scene, lower.a, lower.b);

    drawHub(scene, hip, [0, 0, 1], 0.03, 0.02);
    drawHub(scene, shoulder, [1, 0, 0], 0.028, 0.022);
    drawHub(scene, knee, [1, 0, 0], 0.025, 0.02);

    scene.addCylinder(foot, v3Add(foot, [0, 0, 0.016]), 0.04, 14, {
      rgb: [36, 150, 118],
      stroke: 'rgba(186, 245, 224, 0.45)',
      lineWidth: 0.65,
      specular: 0.38,
      caps: true,
    });
    scene.addDisc(v3Add(foot, [0, 0, 0.017]), [0, 0, 1], 0.028, {
      fill: 'rgba(170, 235, 214, 0.35)',
      depthBias: -0.01,
    });
    scene.addDisc([foot[0], foot[1], 0.003], [0, 0, 1], 0.055, {
      fill: `rgba(0, 0, 0, ${0.22 + amount * 0.08})`,
      segments: 16,
      depthBias: 0.04,
    });

    if (leg.id === 'FR') {
      labeled = { hip, shoulder, upper, foot, knee };
    }
  }

  return { chassis: chassisShift, jetson: jetsonShift, labeled };
}

export function initRk60Explode() {
  const section = document.getElementById('rk60-assembly');
  const canvas = document.getElementById('explodeCanvas');
  if (!section || !canvas) return;

  let reduced = prefersReducedMotion();
  let progress = reduced ? 1 : 0;
  let needsRender = true;
  let userOwnedCamera = false;

  const cam = new OrbitCamera({
    theta: 0.82,
    phi: 0.4,
    dist: 2.28,
    target: [0.02, 0.04, 0.2],
    fov: 36,
    minDist: 1.15,
    maxDist: 3.6,
    minPhi: 0.12,
    maxPhi: 1.05,
    damping: 6,
  });
  cam.attach(canvas);
  canvas.addEventListener('pointerdown', () => {
    userOwnedCamera = true;
  });

  const scene = new Scene3D(canvas, {
    onResize: () => {
      needsRender = true;
    },
  });

  function syncCopy() {
    const explode = reduced ? 1 : explodeAmount(progress);
    const hold = reduced ? 1 : holdAmount(progress);
    section.style.setProperty('--explode', explode.toFixed(4));
    section.style.setProperty('--hold', hold.toFixed(4));
    section.classList.toggle('is-static', reduced);
    return explode;
  }

  function renderFrame(dt) {
    const explode = syncCopy();
    if (!userOwnedCamera) {
      cam.tTheta = 0.78 + progress * 0.26;
      cam.tPhi = 0.42 - progress * 0.05;
    }
    cam.update(dt || 0.016);

    scene.clear({ bgTop: '#141c20', bgBot: '#07090c' });
    drawQuietFloor(scene, cam);
    scene.begin(cam);
    const marks = drawRobot(scene, explode);
    scene.render('solid');

    const alpha = reduced ? 1 : smoothstep(0.55, 0.86, explode);
    if (marks) {
      drawLabel(scene, marks.chassis, t('explode.lChassis', 'CHASSIS'), 108, -18, alpha);
      drawLabel(scene, marks.jetson, t('explode.lCompute', 'JETSON AGX'), 96, -46, alpha);
      if (marks.labeled) {
        drawLabel(scene, marks.labeled.hip, t('explode.lHub', 'WHJ60'), 118, -6, alpha);
        const linkMid = [
          (marks.labeled.upper.a[0] + marks.labeled.upper.b[0]) * 0.5,
          (marks.labeled.upper.a[1] + marks.labeled.upper.b[1]) * 0.5,
          (marks.labeled.upper.a[2] + marks.labeled.upper.b[2]) * 0.5,
        ];
        drawLabel(scene, linkMid, t('explode.lLink', 'CARBON LINK'), 132, 28, alpha);
        drawLabel(scene, marks.labeled.foot, t('explode.lFoot', 'MAGNET Ø80'), 88, 40, alpha);
      }
    }
  }

  const gate = createRenderGate({
    target: section,
    onVisibility: () => {},
    onWake: () => {
      needsRender = true;
    },
    fpsCap: window.innerWidth < 768 ? 30 : 0,
  });

  let lastMoving = false;
  function tick(ts, elapsed) {
    const dt = Math.min(0.05, Math.max(0.001, (elapsed || 16.7) / 1000));
    const damping = Math.abs(cam.tTheta - cam.theta) > 0.0005 || Math.abs(cam.tPhi - cam.phi) > 0.0005;
    const active = needsRender || cam.isDragging || damping || lastMoving;
    if (active) {
      renderFrame(dt);
      needsRender = false;
      lastMoving = cam.isDragging || damping;
    }
    gate.schedule(tick);
  }

  function readProgress() {
    if (reduced) return 1;
    const travel = section.offsetHeight - window.innerHeight;
    if (travel <= 4) return 1;
    const scrolled = -section.getBoundingClientRect().top;
    return clamp01(scrolled / travel);
  }

  let scrollQueued = false;
  function onScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      const next = readProgress();
      if (Math.abs(next - progress) < 0.0006) return;
      progress = next;
      needsRender = true;
      gate.wake();
    });
  }

  function syncAria() {
    canvas.setAttribute('aria-label', t('explode.aria', 'RK-60 quadruped separating into parts as the page scrolls'));
  }

  progress = readProgress();
  syncCopy();
  syncAria();
  renderFrame(0.016);

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    progress = readProgress();
    needsRender = true;
    scene.resize();
    gate.wake();
  }, { passive: true });

  window.addEventListener('portfolio:langchange', () => {
    syncAria();
    needsRender = true;
    gate.wake();
    renderFrame(0.016);
  });

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMotion = () => {
    reduced = motionQuery.matches;
    progress = readProgress();
    needsRender = true;
    requestAnimationFrame(() => {
      scene.resize();
      renderFrame(0.016);
      gate.wake();
    });
  };
  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', onMotion);
  }

  gate.start(tick);
}
