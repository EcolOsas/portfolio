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

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) isVisible = e.isIntersecting;
    },
    { threshold: 0.05 }
  );
  io.observe(canvas.parentElement || canvas);

  function renderFrame(dt) {
    const entry = meshCache[activePartKey];
    if (!entry) return;

    const now = performance.now();
    // Gentle idle turntable rotation; pauses immediately while dragging
    if (!cam.isDragging && now - cam.lastInteractMs > 1800 && isVisible) {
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
    requestAnimationFrame(tick);
  }
  renderFrame(0);
  requestAnimationFrame(tick);

  return {
    wake() {
      const rect = (canvas.parentElement || canvas).getBoundingClientRect();
      isVisible = rect.width > 10 && rect.height > 10;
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
  const pitchSlider = document.getElementById('turretPitch');

  const kpValEl = document.getElementById('pidKpVal');
  const kiValEl = document.getElementById('pidKiVal');
  const kdValEl = document.getElementById('pidKdVal');
  const pitchValEl = document.getElementById('turretPitchVal');

  const presetRealBtn = document.getElementById('pidPresetReal');
  const presetOscBtn = document.getElementById('pidPresetOsc');
  const flywheelBtns = Array.from(document.querySelectorAll('.flywheel-btn[data-preset]'));
  const fireBtn = document.getElementById('fireFrisbeeBtn');
  const autoMoveBtn = document.getElementById('autoMoveTargetBtn');

  const errValEl = document.getElementById('pidErrorVal');
  const yawValEl = document.getElementById('pidYawVal');
  const statusEl = document.getElementById('pidStatus');

  // Simulation state (real tuned NCU capstone defaults)
  const state = {
    kp: kpSlider ? parseFloat(kpSlider.value) || 0.006 : 0.006,
    ki: kiSlider ? parseFloat(kiSlider.value) || 0.0 : 0.0,
    kd: kdSlider ? parseFloat(kdSlider.value) || 0.0 : 0.0,
    pitchDeg: pitchSlider ? parseFloat(pitchSlider.value) || 15 : 15,
    flywheelPct: 80,

    // World angles (degrees): camera is mounted on turret so error_px = (targetDeg - turretYawDeg) * PX_PER_DEG
    targetWorldDeg: 18,
    turretYawDeg: 0,
    turretVelDegS: 0,
    integral: 0,
    prevDelayedErrPx: 0,

    // Realistic 1-frame (~47ms @ 21.4 FPS RPi 5 YOLOv11n) vision latency queue
    latencyQueue: [180, 180],
    yoloTickAccum: 0,

    autoMove: false,
    autoTime: 0,
    draggingTarget: false,

    // Oscilloscope history of target_offset_x (px)
    history: new Array(180).fill(0),
    oscillationSignChanges: 0,

    // Active launched frisbees in ballistic panel
    frisbees: [],
    muzzleFlash: 0,
    lastShotRangeM: 0,
  };

  // Detect active flywheel button if pre-marked
  const initFwBtn = flywheelBtns.find((b) => b.classList.contains('active'));
  if (initFwBtn) {
    const parsed = parseFloat(initFwBtn.dataset.preset);
    if (!Number.isNaN(parsed)) state.flywheelPct = parsed;
  }

  const FOV_DEG = 64;
  const PX_PER_DEG = 640 / FOV_DEG; // 10 px / deg

  const syncControlReadouts = () => {
    if (kpValEl) kpValEl.textContent = state.kp.toFixed(4);
    if (kiValEl) kiValEl.textContent = state.ki.toFixed(4);
    if (kdValEl) kdValEl.textContent = state.kd.toFixed(4);
    if (pitchValEl) pitchValEl.textContent = `${Math.round(state.pitchDeg)}°`;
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
  if (pitchSlider) {
    pitchSlider.addEventListener('input', () => {
      state.pitchDeg = parseFloat(pitchSlider.value) || 0;
      syncControlReadouts();
    });
  }

  if (presetRealBtn) {
    presetRealBtn.addEventListener('click', () => applyPreset(0.006, 0.0, 0.0, true));
  }
  if (presetOscBtn) {
    presetOscBtn.addEventListener('click', () => applyPreset(0.0145, 0.0012, 0.0, false));
  }

  flywheelBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = parseFloat(btn.dataset.preset);
      if (!Number.isNaN(val)) {
        state.flywheelPct = val;
        flywheelBtns.forEach((b) => b.classList.toggle('active', b === btn));
      }
    });
  });

  if (autoMoveBtn) {
    autoMoveBtn.addEventListener('click', () => {
      state.autoMove = !state.autoMove;
      autoMoveBtn.classList.toggle('active', state.autoMove);
      autoMoveBtn.setAttribute('aria-pressed', state.autoMove ? 'true' : 'false');
    });
  }

  // Ballistics helper: curved-track jelly-wheel launcher physics (initial speed + gyroscopic lift)
  function computeBallisticsParams() {
    const fwNorm = clamp(state.flywheelPct / 100, 0.5, 1.0);
    const v0 = 4.2 + fwNorm * 8.4; // ~10.1 / 10.9 / 11.8 m/s at 70 / 80 / 90%
    const spinRpm = Math.round(900 + fwNorm * 1950);
    const pitchRad = (state.pitchDeg * Math.PI) / 180;
    const gEff = 9.81 * (0.72 - 0.14 * fwNorm); // aerodynamic lift from curved-track disc spin
    const drag = 0.085;
    return { v0, spinRpm, pitchRad, gEff, drag };
  }

  function simulateTrajectoryPoints() {
    const { v0, pitchRad, gEff, drag } = computeBallisticsParams();
    let x = 0;
    let y = 0.42; // launcher muzzle height (m)
    let vx = v0 * Math.cos(pitchRad);
    let vy = v0 * Math.sin(pitchRad);
    const pts = [{ x, y, t: 0 }];
    const dt = 0.02;
    for (let step = 0; step < 180; step++) {
      const spd = Math.hypot(vx, vy);
      vx -= drag * spd * vx * dt;
      vy -= (gEff + drag * spd * vy * 0.4) * dt;
      x += vx * dt;
      y += vy * dt;
      pts.push({ x, y: Math.max(0, y), t: (step + 1) * dt });
      if (y <= 0 || x > 14) break;
    }
    return pts;
  }

  function fireFrisbee() {
    const { v0, spinRpm, pitchRad, gEff, drag } = computeBallisticsParams();
    state.frisbees.push({
      x: 0,
      y: 0.42,
      vx: v0 * Math.cos(pitchRad),
      vy: v0 * Math.sin(pitchRad),
      gEff,
      drag,
      spinRpm,
      age: 0,
      trail: [{ x: 0, y: 0.42 }],
      landed: false,
    });
    if (state.frisbees.length > 5) state.frisbees.shift();
    state.muzzleFlash = 1.0;
  }

  if (fireBtn) {
    fireBtn.addEventListener('click', fireFrisbee);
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

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) isVisible = e.isIntersecting;
    },
    { threshold: 0.05 }
  );
  io.observe(canvas.parentElement || canvas);

  // Pointer / touch horizontal drag inside top camera viewport to reposition target smoothly
  canvas.style.cursor = 'crosshair';
  canvas.style.touchAction = 'pan-y';
  let activePointerId = null;

  const setTargetFromPointer = (clientX) => {
    const rect = canvas.getBoundingClientRect();
    const relX = clamp((clientX - rect.left) / Math.max(1, rect.width), 0.06, 0.94);
    // Map normalized x in [0.06..0.94] to world bearing in [-28..+28 deg]
    const bearingDeg = (relX - 0.5) * 60;
    state.targetWorldDeg = clamp(bearingDeg, -29, 29);
  };

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
    if (relY > 0.72) return; // bottom strip is telemetry/ballistics
    activePointerId = e.pointerId;
    state.draggingTarget = true;
    state.autoMove = false;
    if (autoMoveBtn) {
      autoMoveBtn.classList.remove('active');
      autoMoveBtn.setAttribute('aria-pressed', 'false');
    }
    setTargetFromPointer(e.clientX);
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!state.draggingTarget || e.pointerId !== activePointerId) return;
    setTargetFromPointer(e.clientX);
  });

  const endPointer = (e) => {
    if (e.pointerId !== activePointerId) return;
    state.draggingTarget = false;
    activePointerId = null;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch (_) {}
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  // Physics step (fixed 120 Hz sub-stepping for rock-solid PID stability)
  function stepPhysics(dt) {
    if (state.autoMove && !state.draggingTarget) {
      state.autoTime += dt;
      // Smooth athletic lateral runner across FOV
      state.targetWorldDeg =
        Math.sin(state.autoTime * 0.95) * 20 + Math.sin(state.autoTime * 2.1) * 5.5;
    }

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

    // Step launched frisbees
    state.muzzleFlash = Math.max(0, state.muzzleFlash - dt * 4.5);
    for (let i = 0; i < state.frisbees.length; i++) {
      const f = state.frisbees[i];
      f.age += dt;
      if (!f.landed) {
        const spd = Math.hypot(f.vx, f.vy);
        f.vx -= f.drag * spd * f.vx * dt;
        f.vy -= (f.gEff + f.drag * spd * f.vy * 0.4) * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.y <= 0) {
          f.y = 0;
          f.landed = true;
          state.lastShotRangeM = f.x;
        }
        f.trail.push({ x: f.x, y: f.y });
        if (f.trail.length > 90) f.trail.shift();
      }
    }
    state.frisbees = state.frisbees.filter((f) => f.age < 5.5);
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
    if (width >= 460) {
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(215, 176, 122, 0.62)';
      ctx.fillText(t('tel.pidHint', 'Drag target in FOV'), width - 12, hudY);
    }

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

    const splitX = Math.round(width * 0.56);
    ctx.beginPath();
    ctx.moveTo(splitX, botY);
    ctx.lineTo(splitX, height);
    ctx.stroke();

    // --- Left: Live Rolling Oscilloscope (target_offset_x -> 0 px) ---
    const padL = 10;
    const padR = 10;
    const padT = 22;
    const padB = 10;
    const oscX = padL;
    const oscW = Math.max(40, splitX - padL - padR);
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

    // --- Right: Frisbee Launch Arc & Curved-Track Flywheel Visualizer ---
    const bx = splitX + 10;
    const bwPanel = Math.max(40, width - splitX - 20);
    const by = botY + 22;
    const bhPanel = Math.max(30, botH - 32);
    const groundY = by + bhPanel - 4;
    const maxRangeM = 12.5;
    const maxAltM = 4.6;

    const mapX = (xm) => bx + 14 + (xm / maxRangeM) * (bwPanel - 22);
    const mapY = (ym) => groundY - (ym / maxAltM) * (bhPanel - 6);

    // Ground baseline
    ctx.strokeStyle = 'rgba(215, 176, 122, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx, groundY);
    ctx.lineTo(bx + bwPanel, groundY);
    ctx.stroke();

    // Predicted dashed trajectory curve
    const predPts = simulateTrajectoryPoints();
    const predRange = predPts[predPts.length - 1]?.x || 0;
    ctx.beginPath();
    for (let i = 0; i < predPts.length; i++) {
      const px = mapX(predPts[i].x);
      const py = mapY(predPts[i].y);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(226, 169, 91, 0.48)';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Turret pitch launcher icon at origin
    const lx0 = mapX(0);
    const ly0 = mapY(0.42);
    const pitchRad = (state.pitchDeg * Math.PI) / 180;
    ctx.strokeStyle = '#d7b07a';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx0, ly0);
    ctx.lineTo(lx0 + Math.cos(pitchRad) * 18, ly0 - Math.sin(pitchRad) * 18);
    ctx.stroke();
    // Turret pedestal
    ctx.fillStyle = '#5c4e3e';
    ctx.fillRect(lx0 - 5, ly0, 10, groundY - ly0);

    // Muzzle flash when firing
    if (state.muzzleFlash > 0.01) {
      ctx.fillStyle = `rgba(255, 214, 130, ${(state.muzzleFlash * 0.75).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(
        lx0 + Math.cos(pitchRad) * 20,
        ly0 - Math.sin(pitchRad) * 20,
        5 + state.muzzleFlash * 6,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Active launched spinning frisbees
    for (let i = 0; i < state.frisbees.length; i++) {
      const f = state.frisbees[i];
      const fade = clamp(1 - Math.max(0, f.age - 3.6) / 1.9, 0, 1);
      // Glowing trail
      if (f.trail.length > 1) {
        ctx.beginPath();
        for (let k = 0; k < f.trail.length; k++) {
          const tx = mapX(f.trail[k].x);
          const ty = mapY(f.trail[k].y);
          if (k === 0) ctx.moveTo(tx, ty);
          else ctx.lineTo(tx, ty);
        }
        ctx.strokeStyle = `rgba(46, 166, 122, ${(0.85 * fade).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // Spinning disc icon
      const fx = mapX(f.x);
      const fy = mapY(f.y);
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(-Math.atan2(f.vy, Math.max(0.1, f.vx)) * 0.35);
      ctx.fillStyle = `rgba(98, 224, 174, ${fade.toFixed(2)})`;
      ctx.strokeStyle = `rgba(255, 246, 220, ${fade.toFixed(2)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Ballistics panel header
    const bp = computeBallisticsParams();
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(243, 230, 207, 0.78)';
    ctx.textAlign = 'left';
    ctx.fillText(
      `BALLISTICS · ${Math.round(state.flywheelPct)}% (${bp.spinRpm} RPM) · ${predRange.toFixed(1)} m`,
      bx,
      botY + 14
    );

    // ------------------------------------------------------------------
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
    requestAnimationFrame(tick);
  }
  draw();
  requestAnimationFrame(tick);

  return {
    wake() {
      const rect = (canvas.parentElement || canvas).getBoundingClientRect();
      isVisible = rect.width > 10 && rect.height > 10;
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
