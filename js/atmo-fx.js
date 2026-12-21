// Blade Runner Noir Atmospheric FX — Shanghai Port Shipyard × Robotics
// Drives the live Shanghai CST clock, precision reticle cursor,
// and full-viewport scroll-coupled atmospheric canvas (sky, searchlights, parallax
// shipyard skyline, ember flares, holographic signs, 2-depth diagonal rain & fog).

const HOLO_SIGNS = ['白龍王', '上海港', 'RK-60', 'VLA', '6998', '復旦'];
const HOVER_SELECTOR = 'a, button, .fs-thumb, .h-card, .hotspot-pin, input[type="range"]';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpRGB(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function suspended() {
  return document.hidden || document.documentElement.classList.contains('reel-capture');
}

function initShanghaiClock() {
  const el = document.getElementById('hudClock');
  if (!el) return;

  let fmt = null;
  try {
    fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Shanghai',
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch (_) {
    fmt = null;
  }

  function updateClock() {
    if (suspended()) return;
    if (fmt) {
      el.textContent = `${fmt.format(new Date())} CST`;
    } else {
      const now = new Date(Date.now() + 8 * 3600 * 1000);
      const hh = String(now.getUTCHours()).padStart(2, '0');
      const mm = String(now.getUTCMinutes()).padStart(2, '0');
      const ss = String(now.getUTCSeconds()).padStart(2, '0');
      el.textContent = `${hh}:${mm}:${ss} CST`;
    }
  }

  updateClock();
  window.setInterval(updateClock, 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateClock();
  });
}

function initReticleCursor(motionQuery) {
  const cur = document.getElementById('cur');
  if (!cur) return;
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    return;
  }

  let mx = -120;
  let my = -120;
  let cx = -120;
  let cy = -120;
  let initialized = false;
  let rafId = 0;

  function applyPos(x, y) {
    cur.style.left = '0px';
    cur.style.top = '0px';
    cur.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
  }

  function stepCursor() {
    rafId = 0;
    if (suspended()) return;
    const dx = mx - cx;
    const dy = my - cy;
    cx += dx * 0.26;
    cy += dy * 0.26;
    applyPos(cx, cy);
    if (Math.hypot(dx, dy) > 0.35) {
      rafId = requestAnimationFrame(stepCursor);
    } else {
      cx = mx;
      cy = my;
      applyPos(cx, cy);
    }
  }

  window.addEventListener(
    'mousemove',
    (e) => {
      if (suspended()) return;
      mx = e.clientX;
      my = e.clientY;
      cur.style.opacity = '1';

      if (!initialized || motionQuery?.matches) {
        initialized = true;
        cx = mx;
        cy = my;
        applyPos(cx, cy);
      } else if (!rafId) {
        rafId = requestAnimationFrame(stepCursor);
      }

      const target = e.target;
      const isHover = Boolean(target && target.closest && target.closest(HOVER_SELECTOR));
      cur.classList.toggle('hov', isHover);
    },
    { passive: true }
  );

  document.addEventListener('mouseleave', () => {
    cur.style.opacity = '0';
    cur.classList.remove('hov');
  });

  document.addEventListener('mouseenter', () => {
    if (initialized) cur.style.opacity = '1';
  });
}

function buildSkylineLayer(width, height, layerIdx) {
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(width));
  off.height = Math.max(1, Math.round(height));
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  const rand = seededRand(104729 + layerIdx * 7919);
  const baseY = height;

  // Palette per depth layer (far -> mid -> near)
  const fills = ['rgba(8, 12, 20, 0.72)', 'rgba(6, 9, 15, 0.86)', 'rgba(4, 6, 10, 0.96)'];
  const edgeColors = [
    'rgba(89, 227, 255, 0.08)',
    'rgba(255, 134, 68, 0.09)',
    'rgba(232, 178, 106, 0.06)',
  ];
  const minH = [0.22, 0.16, 0.10][layerIdx] * height;
  const maxH = [0.46, 0.34, 0.22][layerIdx] * height;
  const stepMin = [54, 66, 84][layerIdx];
  const stepMax = [128, 154, 195][layerIdx];

  ctx.fillStyle = fills[layerIdx];

  // Draw megastructure blocks, port silos, and ship hull drydocks
  let x = -30;
  const craneSpots = [];
  while (x < width + 40) {
    const bw = stepMin + rand() * (stepMax - stepMin);
    const bh = minH + rand() * (maxH - minH);
    const topY = baseY - bh;

    ctx.fillStyle = fills[layerIdx];
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x, topY);
    if (rand() > 0.62) {
      // Slanted industrial superstructure roof
      ctx.lineTo(x + bw * 0.28, topY - bh * 0.12);
      ctx.lineTo(x + bw, topY + bh * 0.04);
    } else if (rand() > 0.45) {
      // Stepped gantry tower
      ctx.lineTo(x + bw * 0.68, topY);
      ctx.lineTo(x + bw * 0.68, topY + bh * 0.14);
      ctx.lineTo(x + bw, topY + bh * 0.14);
    } else {
      ctx.lineTo(x + bw, topY);
    }
    ctx.lineTo(x + bw, baseY);
    ctx.closePath();
    ctx.fill();

    // Subtle rim highlight along top silhouette
    ctx.strokeStyle = edgeColors[layerIdx];
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x + bw, topY);
    ctx.stroke();

    // Sparse industrial window slits on far & mid layers
    if (layerIdx < 2 && bw > 48) {
      const rows = Math.floor(bh / 22);
      for (let r = 1; r < rows; r++) {
        if (rand() > 0.38) continue;
        const wy = topY + r * 20;
        const warm = rand() > 0.45;
        ctx.fillStyle = warm ? 'rgba(255, 146, 76, 0.22)' : 'rgba(89, 227, 255, 0.20)';
        const wx = x + 8 + rand() * Math.max(4, bw - 26);
        const ww = 6 + rand() * Math.min(22, bw * 0.32);
        ctx.fillRect(wx, wy, ww, 1.5);
      }
    }

    // Record candidate spots for Shanghai Port container gantry cranes
    if (rand() > 0.68) {
      craneSpots.push({ x: x + bw * 0.5, topY: topY, scale: 0.75 + rand() * 0.55 });
    }

    x += bw * (0.76 + rand() * 0.38);
  }

  // Overlay Shanghai Port container gantry cranes & booms
  ctx.strokeStyle = fills[layerIdx];
  for (let i = 0; i < craneSpots.length; i++) {
    const c = craneSpots[i];
    const mastH = (58 + 52 * (2 - layerIdx) * 0.45) * c.scale;
    const boomL = (72 + 44 * (2 - layerIdx) * 0.4) * c.scale;
    const dir = i % 2 === 0 ? 1 : -1;
    const baseCraneY = c.topY + 14;
    const apexY = baseCraneY - mastH;

    ctx.lineWidth = layerIdx === 2 ? 3.2 : 2.1;
    ctx.beginPath();
    // A-frame gantry legs
    ctx.moveTo(c.x - 14 * c.scale, baseCraneY + 26);
    ctx.lineTo(c.x - 5 * c.scale, apexY);
    ctx.lineTo(c.x + 5 * c.scale, apexY);
    ctx.lineTo(c.x + 14 * c.scale, baseCraneY + 26);
    // Horizontal crossbeam
    ctx.moveTo(c.x - 16 * c.scale, apexY + mastH * 0.36);
    ctx.lineTo(c.x + dir * boomL, apexY + mastH * 0.22);
    // Counterweight backboom
    ctx.moveTo(c.x, apexY + mastH * 0.34);
    ctx.lineTo(c.x - dir * boomL * 0.42, apexY + mastH * 0.38);
    ctx.stroke();

    // Tension cables
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c.x, apexY);
    ctx.lineTo(c.x + dir * boomL * 0.88, apexY + mastH * 0.24);
    ctx.moveTo(c.x, apexY);
    ctx.lineTo(c.x - dir * boomL * 0.38, apexY + mastH * 0.38);
    ctx.stroke();

    // Aviation beacon on crane apex
    ctx.fillStyle = i % 3 === 0 ? 'rgba(89, 227, 255, 0.55)' : 'rgba(255, 92, 42, 0.65)';
    ctx.beginPath();
    ctx.arc(c.x, apexY - 2, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  return off;
}

export function initBladeRunnerAtmosphere() {
  const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  initShanghaiClock();
  initReticleCursor(motionQuery);

  const canvas = document.getElementById('atmoCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 1;
  let h = 1;
  let dpr = 1;

  let skylineLayers = [];
  let rainDrops = [];
  let holoNodes = [];
  let flares = [];
  let fogBands = [];

  let targetScrollT = 0;
  let curScrollT = 0;
  let mouseNormX = 0;

  let rafId = 0;
  let lastFrame = 0;
  let nextFrame = 0;
  let needsResize = true;
  let elapsed = 0;

  // Sky mood endpoints: Top = Molten Amber/Ember, Lower chapters = Cyber Shipyard Teal
  const TOP_STOPS = [
    [3, 4, 8],
    [26, 13, 8],
    [62, 22, 8],
  ];
  const BOT_STOPS = [
    [3, 5, 10],
    [6, 20, 32],
    [10, 50, 68],
  ];

  function readScrollNorm() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return clamp(window.scrollY / maxScroll, 0, 1);
  }

  function rebuildScene() {
    const isMobile = w < 768;
    const dropCount = isMobile ? 160 : 460;

    // Pre-render 3 parallax industrial skyline/gantry layers
    skylineLayers = [
      buildSkylineLayer(w + 120, h * 0.62, 0),
      buildSkylineLayer(w + 140, h * 0.56, 1),
      buildSkylineLayer(w + 160, h * 0.48, 2),
    ];

    // 2-depth diagonal rain drops
    const rand = seededRand(20496998);
    rainDrops = new Array(dropCount);
    for (let i = 0; i < dropCount; i++) {
      const near = i < dropCount * 0.34;
      rainDrops[i] = {
        x: rand() * (w + 160) - 80,
        y: rand() * h,
        len: near ? 16 + rand() * 20 : 7 + rand() * 11,
        speed: near ? 520 + rand() * 340 : 240 + rand() * 170,
        slant: near ? -0.17 : -0.12,
        alpha: near ? 0.13 + rand() * 0.14 : 0.05 + rand() * 0.08,
        near,
      };
    }

    // Holographic drifting shipyard signs
    holoNodes = HOLO_SIGNS.map((text, idx) => ({
      text,
      x: ((idx + 0.55) / HOLO_SIGNS.length) * w + (rand() - 0.5) * 70,
      y: h * (0.34 + rand() * 0.30),
      vx: (idx % 2 === 0 ? 1 : -1) * (4 + rand() * 6),
      phase: rand() * Math.PI * 2,
      size: (isMobile ? 11 : 14) + Math.round(rand() * 5),
      vertical: idx % 2 === 0 && /[\u4e00-\u9fff]/.test(text),
      cyan: idx % 2 === 1,
    }));

    // Horizon shipyard ember flares
    flares = [0.14, 0.36, 0.62, 0.85].map((fx, i) => ({
      x: fx * w,
      y: h * (0.80 + (i % 2) * 0.04),
      radius: (isMobile ? 75 : 135) + i * 18,
      phase: i * 1.7,
    }));

    // Soft drifting volumetric fog bands
    fogBands = [0, 1, 2].map((i) => ({
      x: rand() * w,
      y: h * (0.64 + i * 0.11),
      bw: w * (0.55 + i * 0.18),
      bh: h * (0.14 + i * 0.04),
      speed: (i % 2 === 0 ? 1 : -1) * (10 + i * 5),
      alpha: 0.065 + i * 0.018,
    }));
  }

  function renderFrame(dt) {
    elapsed += dt;
    const reducedMotion = motionQuery?.matches;
    // Keep the original 60 Hz easing speed even with fewer sky redraws.
    curScrollT += (targetScrollT - curScrollT) * (reducedMotion ? 1 : 1 - Math.pow(0.92, dt * 60));
    const mood = clamp(curScrollT, 0, 1);

    // 1. Scroll-coupled Blade Runner sky gradient
    const s0 = lerpRGB(TOP_STOPS[0], BOT_STOPS[0], mood);
    const s1 = lerpRGB(TOP_STOPS[1], BOT_STOPS[1], mood);
    const s2 = lerpRGB(TOP_STOPS[2], BOT_STOPS[2], mood);

    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, `rgb(${s0[0]}, ${s0[1]}, ${s0[2]})`);
    skyGrad.addColorStop(0.56, `rgb(${s1[0]}, ${s1[1]}, ${s1[2]})`);
    skyGrad.addColorStop(1, `rgb(${s2[0]}, ${s2[1]}, ${s2[2]})`);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. 3 Sweeping Volumetric Searchlights
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lights = [
      { bx: w * 0.18, speed: 0.24, amp: 0.34, base: -0.22, spread: 0.12, cyan: false },
      { bx: w * 0.52, speed: 0.19, amp: 0.42, base: 0.08, spread: 0.14, cyan: true },
      { bx: w * 0.84, speed: 0.27, amp: 0.30, base: 0.24, spread: 0.11, cyan: false },
    ];
    const beamLen = Math.hypot(w, h) * 1.08;

    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      const ang = -Math.PI * 0.5 + l.base + Math.sin(elapsed * l.speed + i * 2.1) * l.amp;
      const by = h * 0.94;
      const x1 = l.bx + Math.cos(ang - l.spread) * beamLen;
      const y1 = by + Math.sin(ang - l.spread) * beamLen;
      const x2 = l.bx + Math.cos(ang + l.spread) * beamLen;
      const y2 = by + Math.sin(ang + l.spread) * beamLen;

      const beamGrad = ctx.createLinearGradient(l.bx, by, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
      const isCyan = l.cyan || mood > 0.62;
      if (isCyan) {
        beamGrad.addColorStop(0, `rgba(89, 227, 255, ${(0.075 + mood * 0.045).toFixed(3)})`);
        beamGrad.addColorStop(0.55, `rgba(52, 185, 224, ${(0.025 + mood * 0.015).toFixed(3)})`);
        beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      } else {
        beamGrad.addColorStop(0, `rgba(255, 134, 62, ${(0.085 - mood * 0.03).toFixed(3)})`);
        beamGrad.addColorStop(0.55, `rgba(232, 178, 106, ${(0.028 - mood * 0.01).toFixed(3)})`);
        beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      }

      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(l.bx, by);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. Far skyline layer (Layer 0)
    const mxOff = mouseNormX * 18;
    if (skylineLayers[0]) {
      const y0 = h - skylineLayers[0].height + mood * 22;
      ctx.drawImage(skylineLayers[0], -60 - mxOff * 0.35, y0);
    }

    // 4. Faint Holographic Drifting Shipyard Signs
    ctx.save();
    for (let i = 0; i < holoNodes.length; i++) {
      const n = holoNodes[i];
      if (!reducedMotion) {
        n.x += n.vx * dt;
        if (n.x < -80) n.x = w + 60;
        if (n.x > w + 80) n.x = -60;
      }

      const flicker = 0.68 + 0.32 * Math.sin(elapsed * 2.4 + n.phase) * Math.sin(elapsed * 7.1 + n.phase);
      const alpha = 0.085 + flicker * 0.065;
      const hx = n.x - mxOff * 0.65;
      const hy = n.y + Math.sin(elapsed * 0.7 + n.phase) * 5 - mood * 28;
      const useCyan = n.cyan || mood > 0.55;

      ctx.font = `600 ${n.size}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillStyle = useCyan
        ? `rgba(89, 227, 255, ${alpha.toFixed(3)})`
        : `rgba(255, 138, 72, ${alpha.toFixed(3)})`;
      ctx.strokeStyle = useCyan
        ? `rgba(89, 227, 255, ${(alpha * 0.45).toFixed(3)})`
        : `rgba(255, 138, 72, ${(alpha * 0.45).toFixed(3)})`;
      ctx.lineWidth = 1;

      if (n.vertical) {
        const chars = Array.from(n.text);
        const boxW = n.size + 10;
        const boxH = chars.length * (n.size + 3) + 10;
        ctx.strokeRect(hx - boxW * 0.5, hy - 4, boxW, boxH);
        ctx.textAlign = 'center';
        for (let c = 0; c < chars.length; c++) {
          ctx.fillText(chars[c], hx, hy + (c + 1) * (n.size + 2));
        }
      } else {
        const tw = ctx.measureText(n.text).width;
        ctx.strokeRect(hx - 6, hy - n.size, tw + 12, n.size + 8);
        ctx.textAlign = 'left';
        ctx.fillText(n.text, hx, hy);
      }
    }
    ctx.restore();

    // 5. Mid skyline layer (Layer 1)
    if (skylineLayers[1]) {
      const y1 = h - skylineLayers[1].height + mood * 36;
      ctx.drawImage(skylineLayers[1], -70 - mxOff * 0.75, y1);
    }

    // 6. Subtle Glowing Ember Shipyard Flares along Horizon
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < flares.length; i++) {
      const f = flares[i];
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 1.45 + f.phase);
      const r = f.radius * (0.92 + 0.14 * pulse);
      const fy = f.y + mood * 18;
      const g = ctx.createRadialGradient(f.x, fy, 0, f.x, fy, r);
      const emberAlpha = (0.14 - mood * 0.05) * pulse;
      const tealAlpha = (0.04 + mood * 0.08) * pulse;

      if (i % 2 === 0) {
        g.addColorStop(0, `rgba(255, 118, 48, ${Math.max(0.02, emberAlpha).toFixed(3)})`);
        g.addColorStop(0.5, `rgba(255, 82, 28, ${(Math.max(0.01, emberAlpha) * 0.35).toFixed(3)})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      } else {
        g.addColorStop(0, `rgba(89, 227, 255, ${tealAlpha.toFixed(3)})`);
        g.addColorStop(0.55, `rgba(42, 160, 200, ${(tealAlpha * 0.35).toFixed(3)})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, fy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 7. Near shipyard silhouette layer (Layer 2)
    if (skylineLayers[2]) {
      const y2 = h - skylineLayers[2].height + mood * 50;
      ctx.drawImage(skylineLayers[2], -80 - mxOff * 1.2, y2);
    }

    // 8. Soft Drifting Volumetric Fog Bands
    for (let i = 0; i < fogBands.length; i++) {
      const b = fogBands[i];
      if (!reducedMotion) {
        b.x += b.speed * dt;
        if (b.x > w + b.bw * 0.6) b.x = -b.bw * 0.6;
        if (b.x < -b.bw * 0.6) b.x = w + b.bw * 0.6;
      }
      const fogColor = lerpRGB([96, 46, 26], [24, 88, 108], mood);
      const fg = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.bw * 0.5);
      fg.addColorStop(0, `rgba(${fogColor[0]}, ${fogColor[1]}, ${fogColor[2]}, ${b.alpha.toFixed(3)})`);
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(b.x - b.bw * 0.5, b.y - b.bh, b.bw, b.bh * 2);
    }

    // 9. 2-Depth Diagonal Rain
    const rainTint = lerpRGB([240, 198, 166], [156, 230, 245], mood);
    ctx.lineCap = 'butt';

    // Pass 0: far mist rain, Pass 1: near crisp rain
    for (let pass = 0; pass < 2; pass++) {
      const wantNear = pass === 1;
      ctx.lineWidth = wantNear ? 1.1 : 0.7;
      ctx.strokeStyle = `rgba(${rainTint[0]}, ${rainTint[1]}, ${rainTint[2]}, ${wantNear ? 0.16 : 0.08})`;
      ctx.beginPath();

      for (let i = 0; i < rainDrops.length; i++) {
        const d = rainDrops[i];
        if (d.near !== wantNear) continue;

        if (!reducedMotion) {
          d.y += d.speed * dt;
          d.x += d.speed * d.slant * dt;
          if (d.y > h + 30) {
            d.y = -20 - (i % 17) * 4;
            d.x = ((d.x + w + 160) % (w + 160)) - 40;
          }
          if (d.x < -90) d.x += w + 160;
        }

        const dx = d.len * d.slant;
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + dx, d.y + d.len);
      }

      ctx.stroke();
    }
  }

  function resize() {
    w = Math.max(1, window.innerWidth);
    h = Math.max(1, window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    rebuildScene();
  }

  function loop(now) {
    rafId = 0;
    if (suspended()) return;
    if (needsResize || motionQuery?.matches || now >= nextFrame - 1) {
      if (needsResize) {
        resize();
        needsResize = false;
        nextFrame = now;
      }
      const dt = motionQuery?.matches ? 0 : clamp((now - lastFrame) / 1000, 0, 0.05);
      renderFrame(dt);
      lastFrame = now;
      // Preserve fractional frame time across different display refresh rates.
      const interval = 1000 / (w < 768 ? 24 : 30);
      nextFrame = (now - nextFrame > interval ? now : nextFrame) + interval;
    }
    if (!motionQuery?.matches) rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (suspended() || rafId) return;
    lastFrame = performance.now();
    nextFrame = 0;
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener('resize', () => {
    needsResize = true;
    startLoop();
  }, { passive: true });
  window.addEventListener(
    'scroll',
    () => {
      targetScrollT = readScrollNorm();
      if (motionQuery?.matches) startLoop();
    },
    { passive: true }
  );

  window.addEventListener(
    'mousemove',
    (e) => {
      mouseNormX = clamp((e.clientX / Math.max(1, w)) * 2 - 1, -1, 1);
    },
    { passive: true }
  );

  function syncLoop() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    targetScrollT = readScrollNorm();
    startLoop();
  }
  document.addEventListener('visibilitychange', syncLoop);
  window.addEventListener('portfolio:capturechange', syncLoop);
  motionQuery?.addEventListener?.('change', syncLoop);

  targetScrollT = readScrollNorm();
  curScrollT = targetScrollT;
  startLoop();
}
