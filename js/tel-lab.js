// TEL Robotics Lab:
// Part A — Interactive 3D CAD Mesh Inspector (#cadCanvas)
// Part B — Interactive Raspberry Pi 5 YOLOv11n + PID Turret & Frisbee Ballistics Sandbox (#pidCanvas)

import {
  OrbitCamera,
  Scene3D,
  drawGrid,
  rz,
  mulMat3Vec3,
} from './engine3d.js';
import { t, getLang } from './i18n.js';
import { createRenderGate } from './render-loop.js';

const PART_I18N = {
  frisbee_feeder: { title: 'tel.pFeeder', role: 'tel.pFeederRole' },
  cannon_aim_hold: { title: 'tel.pAim', role: 'tel.pAimRole' },
  elevation_servo: { title: 'tel.pPitch', role: 'tel.pPitchRole' },
  servo_holder: { title: 'tel.pHolder', role: 'tel.pHolderRole' },
  rk60_foot: { title: 'tel.pFoot', role: 'tel.pFootRole' },
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// ============================================================================
// PART A — INTERACTIVE 3D CAD MESH INSPECTOR
// ============================================================================
async function initCadInspector() {
  const canvas = document.getElementById('cadCanvas');
  if (!canvas) return null;

  let cadData = null;
  try {
    const res = await fetch('./data/cad-meshes.json');
    if (res.ok) cadData = await res.json();
  } catch (err) {
    console.warn('[tel-lab] Failed to fetch cad-meshes.json:', err);
  }
  if (!cadData || !cadData.parts) return null;

  const partBtns = Array.from(document.querySelectorAll('.cad-part-btn[data-part]'));
  const modeBtns = Array.from(document.querySelectorAll('.cad-mode-btn[data-mode]'));
  const resetBtn = document.getElementById('cadResetBtn');

  const titleEl = document.getElementById('cadPartTitle');
  const metaEl = document.getElementById('cadPartMeta');
  const dimsEl = document.getElementById('cadDims');
  const trisEl = document.getElementById('cadTris');

  // Pre-parse vertices & center each part vertically above turntable z=0
  const meshCache = {};
  for (const [key, part] of Object.entries(cadData.parts)) {
    const v = part.v || [];
    const f = part.f || [];
    const verts = [];
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < v.length; i += 3) {
      const x = v[i], y = v[i + 1], z = v[i + 2];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      verts.push([x, y, z]);
    }
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1e-4);
    const scale = 1.15 / span;

    const centered = verts.map(([x, y, z]) => [
      (x - cx) * scale,
      (y - cy) * scale,
      (z - cz) * scale,
    ]);
    const halfH = (maxZ - minZ) * 0.5 * scale;
    const tris = [];
    for (let i = 0; i < f.length; i += 3) {
      tris.push([f[i], f[i + 1], f[i + 2]]);
    }
    meshCache[key] = {
      part,
      verts: centered,
      tris,
      floorZ: -halfH - 0.08,
    };
  }

  const cam = new OrbitCamera({
    theta: -0.76,
    phi: 0.44,
    dist: 2.35,
    target: [0, 0, 0],
    fov: 38,
    minDist: 1.0,
    maxDist: 4.8,
  });
  cam.attach(canvas);

  let needsRender = true;
  const scene = new Scene3D(canvas, {
    onResize: () => {
      needsRender = true;
    },
  });

  // Determine initial part & render mode
  const activePartBtn = partBtns.find((b) => b.classList.contains('active'));
  let activePartKey =
    (activePartBtn && meshCache[activePartBtn.dataset.part] && activePartBtn.dataset.part) ||
    (meshCache.frisbee_feeder ? 'frisbee_feeder' : Object.keys(meshCache)[0]);

  const activeModeBtn = modeBtns.find((b) => b.classList.contains('active'));
  let renderMode = (activeModeBtn && activeModeBtn.dataset.mode) || 'solid';
  let spinAngle = 0;
  let isVisible = true;

  const updateMetaUI = () => {
    const entry = meshCache[activePartKey];
    if (!entry) return;
    const p = entry.part;
    const i18nKeys = PART_I18N[activePartKey];
    if (titleEl) {
      titleEl.textContent = i18nKeys
        ? t(i18nKeys.title, p.name || activePartKey)
        : p.name || activePartKey;
    }
    if (metaEl) {
      const roleText = i18nKeys ? t(i18nKeys.role, p.role || '') : p.role;
      const parts = getLang() === 'zh'
        ? [roleText].filter(Boolean)
        : [p.project, p.material, roleText].filter(Boolean);
      metaEl.textContent = parts.join(' · ');
    }
    if (dimsEl && Array.isArray(p.dims_mm)) {
      const [dx, dy, dz] = p.dims_mm;
      dimsEl.textContent = `${dx.toFixed(1)} × ${dy.toFixed(1)} × ${dz.toFixed(1)} mm`;
    }
    if (trisEl) {
      const nTris = p.triangles ?? entry.tris.length;
      trisEl.textContent = `${nTris.toLocaleString()} ${t('tel.trisUnit', 'triangles')}`;
    }
  };

  const selectPart = (key) => {
    if (!meshCache[key]) return;
    activePartKey = key;
    spinAngle = 0;
    partBtns.forEach((b) => b.classList.toggle('active', b.dataset.part === key));
    updateMetaUI();
    needsRender = true;
  };

  const selectMode = (mode) => {
    if (!['solid', 'wire', 'xray'].includes(mode)) return;
    renderMode = mode;
    modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    needsRender = true;
  };

  partBtns.forEach((btn) => {
    btn.addEventListener('click', () => selectPart(btn.dataset.part));
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => selectMode(btn.dataset.mode));
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      spinAngle = 0;
      cam.reset();
      needsRender = true;
    });
  }

  updateMetaUI();

  const renderGate = createRenderGate({
    target: canvas.parentElement || canvas,
    onVisibility: (visible) => {
      isVisible = visible;
    },
    onWake: () => {
      needsRender = true;
    },
    fpsCap: window.innerWidth < 768 ? 30 : 0,
  });

  function renderFrame(dt) {
    const entry = meshCache[activePartKey];
    if (!entry) return;

    const now = performance.now();
    // Gentle idle turntable rotation; pauses immediately while dragging
    if (!renderGate.isStatic() && !cam.isDragging && now - cam.lastInteractMs > 1800 && isVisible) {
      spinAngle += dt * 0.34;
    }

    cam.update(dt || 0.016);

    scene.clear({ bgTop: '#1d1711', bgBot: '#100c08' });

    // Turntable floor grid sitting cleanly below the part
    const floorZ = entry.floorZ;
    drawGrid(scene.ctx, cam, {
      width: scene.width,
      height: scene.height,
      extent: 0.9,
      step: 0.18,
      transform: (p) => [p[0], p[1], p[2] + floorZ],
      showTriad: true,
      triadOrigin: [-0.82, -0.82, 0.003],
      triadLen: 0.18,
    });

    scene.begin(cam);

    // Subtle circular turntable ring
    scene.addDisc([0, 0, floorZ + 0.002], [0, 0, 1], 0.68, {
      fill: 'rgba(215, 176, 122, 0.05)',
      stroke: 'rgba(215, 176, 122, 0.24)',
      lineWidth: 1.1,
      segments: 32,
      forceMode: 'solid',
      depthBias: 0.05,
    });

    // Rotate mesh vertices by turntable spinAngle
    const Rspin = rz(spinAngle);
    const rotVerts = entry.verts.map((v) => mulMat3Vec3(Rspin, v));

    // Per-part metallic material tint (warm champagne-gold / machined alloy / brushed titanium for RK60)
    const isRk60Part = activePartKey === 'rk60_foot';
    const triStyle =
      renderMode === 'wire'
        ? {
            wireStroke: isRk60Part ? 'rgba(90, 210, 165, 0.82)' : 'rgba(232, 182, 108, 0.82)',
            lineWidth: 0.85,
          }
        : renderMode === 'xray'
          ? {
              rgb: isRk60Part ? [64, 188, 142] : [224, 168, 88],
              xrayAlpha: 0.15,
              xrayStroke: isRk60Part ? 'rgba(84, 218, 168, 0.48)' : 'rgba(236, 186, 112, 0.48)',
              lineWidth: 0.72,
            }
          : {
              rgb: isRk60Part ? [168, 178, 186] : [198, 154, 102],
              stroke: isRk60Part ? 'rgba(220, 240, 232, 0.14)' : 'rgba(255, 230, 188, 0.15)',
              lineWidth: 0.5,
              specular: 0.42,
              shininess: 34,
              ambient: 0.26,
            };

    const tris = entry.tris;
    for (let i = 0; i < tris.length; i++) {
      const [i0, i1, i2] = tris[i];
      scene.addTri(rotVerts[i0], rotVerts[i1], rotVerts[i2], triStyle);
    }

    scene.render(renderMode);
  }

  let lastTs = performance.now();
  function tick(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    if (isVisible || needsRender) {
      renderFrame(dt);
      needsRender = false;
    }
    renderGate.schedule(tick);
  }
  renderFrame(0);
  renderGate.start(tick);

  return {
    wake() {
      renderGate.wake();
      scene.resize();
      needsRender = true;
      renderFrame(0);
    },
    refreshLang() {
      updateMetaUI();
      needsRender = true;
      renderFrame(0);
    },
  };
}

// ============================================================================
// PART B — INTERACTIVE YOLO + PID TURRET & FRISBEE BALLISTICS SANDBOX
// ============================================================================
function initPidTurretSandbox() {
  const canvas = document.getElementById('pidCanvas');
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  // DOM controls
  const kpSlider = document.getElementById('pidKp');
  const kiSlider = document.getElementById('pidKi');
  const kdSlider = document.getElementById('pidKd');

  const kpValEl = document.getElementById('pidKpVal');
  const kiValEl = document.getElementById('pidKiVal');
  const kdValEl = document.getElementById('pidKdVal');

  const presetRealBtn = document.getElementById('pidPresetReal');
  const presetOscBtn = document.getElementById('pidPresetOsc');

  const errValEl = document.getElementById('pidErrorVal');
  const yawValEl = document.getElementById('pidYawVal');
  const statusEl = document.getElementById('pidStatus');

  // Simulation state (real tuned NCU capstone defaults)
  const state = {
    kp: kpSlider ? parseFloat(kpSlider.value) || 0.006 : 0.006,
    ki: kiSlider ? parseFloat(kiSlider.value) || 0.0 : 0.0,
    kd: kdSlider ? parseFloat(kdSlider.value) || 0.0 : 0.0,

    // World angles (degrees): camera is mounted on turret so error_px = (targetDeg - turretYawDeg) * PX_PER_DEG
    targetWorldDeg: 18,
    turretYawDeg: 0,
    turretVelDegS: 0,
    integral: 0,
    prevDelayedErrPx: 0,

    // Realistic 1-frame (~47ms @ 21.4 FPS RPi 5 YOLOv11n) vision latency queue
    latencyQueue: [180, 180],
    yoloTickAccum: 0,

    autoTime: 0,

    // Oscilloscope history of target_offset_x (px)
    history: new Array(180).fill(0),
    oscillationSignChanges: 0,

  };

  const FOV_DEG = 64;
  const PX_PER_DEG = 640 / FOV_DEG; // 10 px / deg

  const syncControlReadouts = () => {
    if (kpValEl) kpValEl.textContent = state.kp.toFixed(4);
    if (kiValEl) kiValEl.textContent = state.ki.toFixed(4);
    if (kdValEl) kdValEl.textContent = state.kd.toFixed(4);
  };
  syncControlReadouts();

  const applyPreset = (kp, ki, kd, isReal) => {
    state.kp = kp;
    state.ki = ki;
    state.kd = kd;
    if (kpSlider) kpSlider.value = String(kp);
    if (kiSlider) kiSlider.value = String(ki);
    if (kdSlider) kdSlider.value = String(kd);
    if (presetRealBtn) presetRealBtn.classList.toggle('active', isReal);
    if (presetOscBtn) presetOscBtn.classList.toggle('active', !isReal);
    syncControlReadouts();

    // Inject a clean step displacement so user immediately observes settling vs oscillation
    state.integral = 0;
    state.turretVelDegS = 0;
    const stepDir = state.targetWorldDeg >= 0 ? -1 : 1;
    state.targetWorldDeg = clamp(state.turretYawDeg + stepDir * 21, -28, 28);
    const stepErr = (state.targetWorldDeg - state.turretYawDeg) * PX_PER_DEG;
    state.latencyQueue = [stepErr, stepErr];
    state.prevDelayedErrPx = stepErr;
  };

  if (kpSlider) {
    kpSlider.addEventListener('input', () => {
      state.kp = parseFloat(kpSlider.value) || 0;
      if (presetRealBtn) presetRealBtn.classList.remove('active');
      if (presetOscBtn) presetOscBtn.classList.remove('active');
      syncControlReadouts();
    });
  }
  if (kiSlider) {
    kiSlider.addEventListener('input', () => {
      state.ki = parseFloat(kiSlider.value) || 0;
      if (presetRealBtn) presetRealBtn.classList.remove('active');
      if (presetOscBtn) presetOscBtn.classList.remove('active');
      syncControlReadouts();
    });
  }
  if (kdSlider) {
    kdSlider.addEventListener('input', () => {
      state.kd = parseFloat(kdSlider.value) || 0;
      if (presetRealBtn) presetRealBtn.classList.remove('active');
      if (presetOscBtn) presetOscBtn.classList.remove('active');
      syncControlReadouts();
    });
  }
  if (presetRealBtn) {
    presetRealBtn.addEventListener('click', () => applyPreset(0.006, 0.0, 0.0, true));
  }
  if (presetOscBtn) {
    presetOscBtn.addEventListener('click', () => applyPreset(0.0145, 0.0012, 0.0, false));
  }

  // Canvas high-DPI sizing
  let width = 640;
  let height = 420;
  let dpr = 1;
  let isVisible = true;

  function resize() {
    const host = canvas.parentElement || canvas;
    const rect = host.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return false;
    const w = Math.min(2000, Math.max(1, Math.round(rect.width)));
    const h = Math.min(1400, Math.max(1, Math.round(rect.height)));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2.5);
    let changed = false;
    if (width !== w || height !== h || dpr !== nextDpr) {
      width = w;
      height = h;
      dpr = nextDpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      changed = true;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return changed;
  }
  resize();
  let roRaf = 0;
  const ro = new ResizeObserver(() => {
    if (roRaf) cancelAnimationFrame(roRaf);
    roRaf = requestAnimationFrame(() => {
      roRaf = 0;
      if (resize()) draw();
    });
  });
  ro.observe(canvas.parentElement || canvas);

  const renderGate = createRenderGate({
    target: canvas.parentElement || canvas,
    onVisibility: (visible) => {
      isVisible = visible;
    },
    fpsCap: window.innerWidth < 768 ? 30 : 0,
  });

  // Physics step (fixed 120 Hz sub-stepping for rock-solid PID stability)
  function stepPhysics(dt) {
    state.autoTime += dt;
    // Smooth athletic lateral runner across FOV
    state.targetWorldDeg =
      Math.sin(state.autoTime * 0.95) * 20 + Math.sin(state.autoTime * 2.1) * 5.5;

    // Update YOLOv11n 21.4 FPS vision pipeline latency buffer (~46.7 ms/frame)
    state.yoloTickAccum += dt;
    const yoloPeriod = 1 / 21.4;
    if (state.yoloTickAccum >= yoloPeriod) {
      state.yoloTickAccum -= yoloPeriod;
      const measuredErrPx = clamp(
        (state.targetWorldDeg - state.turretYawDeg) * PX_PER_DEG,
        -320,
        320
      );
      state.latencyQueue.push(measuredErrPx);
      if (state.latencyQueue.length > 2) state.latencyQueue.shift();
    }

    // Delayed error perceived by the RPi 5 PID loop
    const delayedErrPx = state.latencyQueue[0];
    const derivPx = (delayedErrPx - state.prevDelayedErrPx) / Math.max(dt, 1e-4);
    state.prevDelayedErrPx = delayedErrPx;

    // Anti-windup bounded integral
    state.integral = clamp(state.integral + delayedErrPx * dt, -2600, 2600);

    // PID control command u = Kp*e + Ki*int(e) + Kd*de/dt
    const u =
      state.kp * delayedErrPx +
      state.ki * state.integral * 12.0 +
      state.kd * derivPx * 0.65;

    // Turret rotational dynamics: inertia + viscous damping + realistic gearbox stiction
    const MOTOR_TORQUE_SCALE = 260;
    const VISCOUS_DAMPING = 6.0;
    const STICTION = 2.6;

    let torque = clamp(u, -3.0, 3.0) * MOTOR_TORQUE_SCALE;
    if (Math.abs(state.turretVelDegS) < 0.35 && Math.abs(torque) < STICTION) {
      torque = 0;
      state.turretVelDegS *= 0.65;
    } else {
      torque -= Math.sign(state.turretVelDegS) * (STICTION * 0.45);
    }

    const accel = torque - VISCOUS_DAMPING * state.turretVelDegS;
    state.turretVelDegS += accel * dt;
    state.turretYawDeg = clamp(state.turretYawDeg + state.turretVelDegS * dt, -42, 42);

    // Record live error trace for oscilloscope
    const trueErrPx = clamp((state.targetWorldDeg - state.turretYawDeg) * PX_PER_DEG, -310, 310);
    state.history.push(trueErrPx);
    if (state.history.length > 180) state.history.shift();

  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const topH = Math.round(height * 0.67);
    const botY = topH;
    const botH = height - topH;

    // ------------------------------------------------------------------
    // TOP PANEL (~67%): Simulated RPi 5 YOLOv11n Camera FOV (640x480)
    // ------------------------------------------------------------------
    const bgGrad = ctx.createLinearGradient(0, 0, 0, topH);
    bgGrad.addColorStop(0, '#121614');
    bgGrad.addColorStop(1, '#19140f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, topH);

    // Subtle sensor perspective horizon & yaw-scrolling vertical range ticks
    const horizonY = topH * 0.64;
    ctx.strokeStyle = 'rgba(215, 176, 122, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(width, horizonY);
    ctx.stroke();

    // Background angle ticks moving opposite to turretYawDeg so camera pan is visibly felt!
    const pxPerDegView = width / FOV_DEG;
    ctx.font = '9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    for (let deg = -60; deg <= 60; deg += 5) {
      const sx = width * 0.5 + (deg - state.turretYawDeg) * pxPerDegView;
      if (sx < 14 || sx > width - 14) continue;
      const isMajor = deg % 15 === 0;
      ctx.strokeStyle = isMajor ? 'rgba(215,176,122,0.28)' : 'rgba(215,176,122,0.12)';
      ctx.beginPath();
      ctx.moveTo(sx, horizonY - (isMajor ? 9 : 4));
      ctx.lineTo(sx, horizonY + (isMajor ? 9 : 4));
      ctx.stroke();
      if (isMajor) {
        ctx.fillStyle = 'rgba(215, 176, 122, 0.45)';
        ctx.fillText(`${deg > 0 ? '+' : ''}${deg}°`, sx, horizonY + 21);
      }
    }

    // Center optical crosshair (x = 320 in 640x480 space)
    const cx = width * 0.5;
    const cy = topH * 0.52;
    ctx.strokeStyle = 'rgba(226, 169, 91, 0.55)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, 32);
    ctx.lineTo(cx, topH - 14);
    ctx.stroke();
    ctx.setLineDash([]);

    // Reticle center ring
    ctx.strokeStyle = 'rgba(226, 169, 91, 0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 21, cy); ctx.lineTo(cx - 8, cy);
    ctx.moveTo(cx + 8, cy); ctx.lineTo(cx + 21, cy);
    ctx.moveTo(cx, cy - 21); ctx.lineTo(cx, cy - 8);
    ctx.moveTo(cx, cy + 8); ctx.lineTo(cx, cy + 21);
    ctx.stroke();

    // Target position in 640x480 camera space
    const trueErrPx = clamp((state.targetWorldDeg - state.turretYawDeg) * PX_PER_DEG, -310, 310);
    const camX640 = 320 + trueErrPx;
    const targetScreenX = (camX640 / 640) * width;
    const isLocked = Math.abs(trueErrPx) <= 16;

    // Stylized human/target silhouette centered at targetScreenX
    const figH = Math.min(118, topH * 0.44);
    const figW = figH * 0.46;
    const figTop = horizonY - figH * 0.78;
    const figCenterY = figTop + figH * 0.48;

    ctx.save();
    // Subtle ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(targetScreenX, figTop + figH + 3, figW * 0.55, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Silhouette head + torso + legs
    ctx.fillStyle = isLocked ? 'rgba(46, 166, 122, 0.28)' : 'rgba(226, 169, 91, 0.25)';
    ctx.strokeStyle = isLocked ? 'rgba(98, 224, 174, 0.8)' : 'rgba(240, 190, 114, 0.8)';
    ctx.lineWidth = 1.4;
    // Head
    ctx.beginPath();
    ctx.arc(targetScreenX, figTop + figH * 0.14, figH * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Torso
    ctx.beginPath();
    ctx.roundRect(
      targetScreenX - figW * 0.34,
      figTop + figH * 0.26,
      figW * 0.68,
      figH * 0.4,
      7
    );
    ctx.fill();
    ctx.stroke();
    // Legs
    ctx.beginPath();
    ctx.moveTo(targetScreenX - figW * 0.16, figTop + figH * 0.66);
    ctx.lineTo(targetScreenX - figW * 0.22, figTop + figH);
    ctx.moveTo(targetScreenX + figW * 0.16, figTop + figH * 0.66);
    ctx.lineTo(targetScreenX + figW * 0.22, figTop + figH);
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.stroke();

    // YOLOv11n green bounding box around target
    const boxPadX = figW * 0.62;
    const boxPadY = 10;
    const bx0 = targetScreenX - boxPadX;
    const by0 = figTop - boxPadY;
    const bw = boxPadX * 2;
    const bh = figH + boxPadY * 2;
    const boxColor = isLocked ? '#2ea67a' : '#e2a95b';

    ctx.strokeStyle = boxColor;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(bx0, by0, bw, bh);

    // Corner viewfinder brackets on bbox
    const br = 9;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx0, by0 + br); ctx.lineTo(bx0, by0); ctx.lineTo(bx0 + br, by0);
    ctx.moveTo(bx0 + bw - br, by0); ctx.lineTo(bx0 + bw, by0); ctx.lineTo(bx0 + bw, by0 + br);
    ctx.moveTo(bx0, by0 + bh - br); ctx.lineTo(bx0, by0 + bh); ctx.lineTo(bx0 + br, by0 + bh);
    ctx.moveTo(bx0 + bw - br, by0 + bh); ctx.lineTo(bx0 + bw, by0 + bh); ctx.lineTo(bx0 + bw, by0 + bh - br);
    ctx.stroke();

    // Bounding box label tag
    const tagText = isLocked ? 'person 0.91 · LOCKED' : 'person 0.89 · TRACK';
    ctx.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    const tagW = ctx.measureText(tagText).width + 12;
    ctx.fillStyle = boxColor;
    ctx.fillRect(bx0, by0 - 19, tagW, 18);
    ctx.fillStyle = '#0f1310';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagText, bx0 + 6, by0 - 10);

    // Target centroid dot
    ctx.fillStyle = boxColor;
    ctx.beginPath();
    ctx.arc(targetScreenX, figCenterY, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Error vector arrow: target_offset_x from crosshair center (x=320) to target
    if (Math.abs(targetScreenX - cx) > 6) {
      const arrowY = cy;
      ctx.strokeStyle = isLocked ? '#5ee0ad' : '#f2b866';
      ctx.fillStyle = isLocked ? '#5ee0ad' : '#f2b866';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(cx, arrowY);
      ctx.lineTo(targetScreenX, arrowY);
      ctx.stroke();

      const dir = Math.sign(targetScreenX - cx);
      ctx.beginPath();
      ctx.moveTo(targetScreenX, arrowY);
      ctx.lineTo(targetScreenX - dir * 8, arrowY - 4.5);
      ctx.lineTo(targetScreenX - dir * 8, arrowY + 4.5);
      ctx.closePath();
      ctx.fill();

      ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `offset_x: ${trueErrPx >= 0 ? '+' : ''}${trueErrPx.toFixed(1)} px`,
        (cx + targetScreenX) * 0.5,
        arrowY - 12
      );
    }
    ctx.restore();

    // Camera sensor readout positioned cleanly below DOM top HUD badges
    ctx.save();
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(243, 230, 207, 0.68)';
    ctx.textAlign = 'left';
    const hudY = width < 460 ? 64 : 46;
    ctx.fillText('RPi 5 · YOLOv11n · 640×480 · 21.4 FPS', 12, hudY);
    // Center coordinate tag x=320
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(226, 169, 91, 0.72)';
    ctx.fillText('x = 320', cx, topH - 8);
    ctx.restore();

    // ------------------------------------------------------------------
    // BOTTOM STRIP (~33%): Left Oscilloscope | Right Frisbee Ballistics
    // ------------------------------------------------------------------
    ctx.fillStyle = '#120e0a';
    ctx.fillRect(0, botY, width, botH);
    ctx.strokeStyle = 'rgba(215, 176, 122, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, botY);
    ctx.lineTo(width, botY);
    ctx.stroke();

    const padL = 10;
    const padR = 10;
    const padT = 22;
    const padB = 10;
    const oscX = padL;
    const oscW = Math.max(40, width - padL - padR);
    const oscY = botY + padT;
    const oscH = Math.max(30, botH - padT - padB);
    const midY = oscY + oscH * 0.5;

    // Lock band (±16 px)
    const bandHalf = (16 / 260) * (oscH * 0.48);
    ctx.fillStyle = 'rgba(46, 166, 122, 0.12)';
    ctx.fillRect(oscX, midY - bandHalf, oscW, bandHalf * 2);

    // Zero reference line
    ctx.strokeStyle = 'rgba(46, 166, 122, 0.48)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(oscX, midY);
    ctx.lineTo(oscX + oscW, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Waveform trace
    const hist = state.history;
    ctx.beginPath();
    for (let i = 0; i < hist.length; i++) {
      const x = oscX + (i / (hist.length - 1)) * oscW;
      const y = midY - clamp(hist[i] / 260, -1, 1) * (oscH * 0.46);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = isLocked ? '#2ea67a' : '#e2a95b';
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // Oscilloscope title
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(243, 230, 207, 0.78)';
    ctx.textAlign = 'left';
    ctx.fillText('PID SCOPE · target_offset_x (0 px ref)', oscX, botY + 14);

    // Update Live DOM Readouts
    // ------------------------------------------------------------------
    if (errValEl) {
      errValEl.textContent = `${trueErrPx >= 0 ? '+' : ''}${trueErrPx.toFixed(1)} px`;
    }
    if (yawValEl) {
      yawValEl.textContent = `${state.turretYawDeg >= 0 ? '+' : ''}${state.turretYawDeg.toFixed(1)}°`;
    }
    if (statusEl) {
      // Detect sustained oscillation in recent 90 samples
      let crossings = 0;
      let peakAbs = 0;
      const start = Math.max(0, hist.length - 90);
      for (let i = start + 1; i < hist.length; i++) {
        if ((hist[i - 1] < -4 && hist[i] > 4) || (hist[i - 1] > 4 && hist[i] < -4)) {
          crossings++;
        }
        const a = Math.abs(hist[i]);
        if (a > peakAbs) peakAbs = a;
      }
      if (crossings >= 2 && peakAbs > 18) {
        statusEl.textContent = t('tel.pidOscState', 'OSCILLATING');
        statusEl.dataset.state = 'warn';
      } else if (isLocked && Math.abs(state.turretVelDegS) < 4) {
        statusEl.textContent = t('tel.pidLocked', 'LOCKED · ON TARGET');
        statusEl.dataset.state = 'locked';
      } else {
        statusEl.textContent = t('tel.pidTracking', 'SLEWING · TRACKING');
        statusEl.dataset.state = 'tracking';
      }
    }
  }

  let lastTs = performance.now();
  function tick(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    if (isVisible) {
      const subSteps = 2;
      const subDt = dt / subSteps;
      for (let s = 0; s < subSteps; s++) stepPhysics(subDt);
      draw();
    }
    renderGate.schedule(tick);
  }
  draw();
  renderGate.start(tick);

  return {
    wake() {
      renderGate.wake();
      resize();
      draw();
    },
    refreshLang() {
      draw();
    },
  };
}

export async function initTelLab() {
  const [cadCtrl, pidCtrl] = await Promise.all([
    initCadInspector(),
    Promise.resolve(initPidTurretSandbox()),
  ]);

  window.addEventListener('workbench:tabchange', () => {
    requestAnimationFrame(() => {
      if (cadCtrl) cadCtrl.wake();
      if (pidCtrl) pidCtrl.wake();
    });
  });

  window.addEventListener('portfolio:langchange', () => {
    if (cadCtrl) cadCtrl.refreshLang();
    if (pidCtrl) pidCtrl.refreshLang();
  });
}
