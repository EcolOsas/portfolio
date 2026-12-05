// Zero-dependency high-DPI HTML5 Canvas 2D 3D rendering engine
// Right-handed Z-up robotics coordinate frame with Phong-inspired flat lighting,
// painter's-algorithm depth sorting, damped orbit controls, and ResizeObserver.

export function v3Add(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function v3Sub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function v3Scale(a, s) {
  return [a[0] * s, a[1] * s, a[2] * s];
}

export function v3Dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function v3Cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function v3Len(a) {
  return Math.hypot(a[0], a[1], a[2]);
}

export function v3Norm(a) {
  const len = Math.hypot(a[0], a[1], a[2]);
  if (len < 1e-12) return [0, 0, 0];
  return [a[0] / len, a[1] / len, a[2] / len];
}

export function v3Lerp(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

// 3x3 row-major rotation matrices
export function rx(rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [
    1, 0, 0,
    0, c, -s,
    0, s, c,
  ];
}

export function ry(rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [
    c, 0, s,
    0, 1, 0,
    -s, 0, c,
  ];
}

export function rz(rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [
    c, -s, 0,
    s, c, 0,
    0, 0, 1,
  ];
}

export function mulMat3Vec3(m, v) {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

export function mulMat3(a, b) {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

// 4x4 row-major affine matrix utilities
export const mat4 = {
  identity() {
    return [
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ];
  },
  fromRotTrans(R, t) {
    return [
      R[0], R[1], R[2], t[0],
      R[3], R[4], R[5], t[1],
      R[6], R[7], R[8], t[2],
      0, 0, 0, 1,
    ];
  },
  mul(a, b) {
    const out = new Array(16);
    for (let r = 0; r < 4; r++) {
      const r4 = r * 4;
      for (let c = 0; c < 4; c++) {
        out[r4 + c] =
          a[r4] * b[c] +
          a[r4 + 1] * b[4 + c] +
          a[r4 + 2] * b[8 + c] +
          a[r4 + 3] * b[12 + c];
      }
    }
    return out;
  },
  transformPoint(m, p) {
    return [
      m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3],
      m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7],
      m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11],
    ];
  },
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function rgbStr(r, g, b, a = 1) {
  const cr = clamp(Math.round(r), 0, 255);
  const cg = clamp(Math.round(g), 0, 255);
  const cb = clamp(Math.round(b), 0, 255);
  if (a >= 0.999) return `rgb(${cr},${cg},${cb})`;
  return `rgba(${cr},${cg},${cb},${a.toFixed(3)})`;
}

// Smooth damped spherical orbit camera (Z-up)
export class OrbitCamera {
  constructor(opts = {}) {
    this.theta = opts.theta ?? -0.78;
    this.phi = opts.phi ?? 0.5;
    this.dist = opts.dist ?? 1.8;
    this.target = opts.target ? [...opts.target] : [0, 0, 0];
    this.fov = opts.fov ?? 42;

    this.minDist = opts.minDist ?? 0.45;
    this.maxDist = opts.maxDist ?? 8.0;
    this.minPhi = opts.minPhi ?? -1.38;
    this.maxPhi = opts.maxPhi ?? 1.48;
    this.damping = opts.damping ?? 10.0;

    this.tTheta = this.theta;
    this.tPhi = this.phi;
    this.tDist = this.dist;
    this.tTarget = [...this.target];

    this.defaultPreset = {
      theta: this.theta,
      phi: this.phi,
      dist: this.dist,
      target: [...this.target],
    };

    this.isDragging = false;
    this.lastInteractMs = 0;
    this._eye = [0, 0, 0];
    this._right = [1, 0, 0];
    this._up = [0, 0, 1];
    this._forward = [0, 1, 0];
    this._cleanup = null;
    this._updateBasis();
  }

  _updateBasis() {
    const cosP = Math.cos(this.phi);
    const sinP = Math.sin(this.phi);
    const cosT = Math.cos(this.theta);
    const sinT = Math.sin(this.theta);

    this._eye = [
      this.target[0] + this.dist * cosP * cosT,
      this.target[1] + this.dist * cosP * sinT,
      this.target[2] + this.dist * sinP,
    ];
    this._forward = v3Norm(v3Sub(this.target, this._eye));
    let right = v3Cross(this._forward, [0, 0, 1]);
    if (v3Len(right) < 1e-6) {
      right = [-sinT, cosT, 0];
    }
    this._right = v3Norm(right);
    this._up = v3Norm(v3Cross(this._right, this._forward));
  }

  get eye() {
    return this._eye;
  }

  get forward() {
    return this._forward;
  }

  setPreset(preset, immediate = false) {
    if (preset.theta !== undefined) this.tTheta = preset.theta;
    if (preset.phi !== undefined) this.tPhi = clamp(preset.phi, this.minPhi, this.maxPhi);
    if (preset.dist !== undefined) this.tDist = clamp(preset.dist, this.minDist, this.maxDist);
    if (preset.target !== undefined) this.tTarget = [...preset.target];
    if (immediate) {
      this.theta = this.tTheta;
      this.phi = this.tPhi;
      this.dist = this.tDist;
      this.target = [...this.tTarget];
      this._updateBasis();
    }
  }

  reset() {
    this.setPreset(this.defaultPreset, false);
  }

  zoomBy(factor) {
    this.tDist = clamp(this.tDist * factor, this.minDist, this.maxDist);
    this.lastInteractMs = performance.now();
  }

  update(dt = 0.016) {
    const k = 1 - Math.exp(-this.damping * Math.min(dt, 0.1));
    // Shortest angular interpolation for theta when snapping presets
    let dTheta = this.tTheta - this.theta;
    if (!this.isDragging) {
      while (dTheta > Math.PI) dTheta -= Math.PI * 2;
      while (dTheta < -Math.PI) dTheta += Math.PI * 2;
    }
    this.theta += dTheta * k;
    this.phi += (this.tPhi - this.phi) * k;
    this.dist += (this.tDist - this.dist) * k;
    this.target[0] += (this.tTarget[0] - this.target[0]) * k;
    this.target[1] += (this.tTarget[1] - this.target[1]) * k;
    this.target[2] += (this.tTarget[2] - this.target[2]) * k;
    this._updateBasis();
  }

  project(p, width, height) {
    const rx0 = p[0] - this._eye[0];
    const ry0 = p[1] - this._eye[1];
    const rz0 = p[2] - this._eye[2];

    const cz = rx0 * this._forward[0] + ry0 * this._forward[1] + rz0 * this._forward[2];
    if (cz <= 0.03) return null;

    const cx = rx0 * this._right[0] + ry0 * this._right[1] + rz0 * this._right[2];
    const cy = rx0 * this._up[0] + ry0 * this._up[1] + rz0 * this._up[2];

    const focal = (height * 0.5) / Math.tan((this.fov * Math.PI) / 360);
    const scale = focal / cz;
    return {
      x: width * 0.5 + cx * scale,
      y: height * 0.5 - cy * scale,
      z: cz,
      scale,
    };
  }

  attach(canvas) {
    if (this._cleanup) this._cleanup();
    canvas.style.cursor = 'grab';
    canvas.style.touchAction = 'pan-y';

    let activeId = null;
    let lastX = 0;
    let lastY = 0;
    let dragDist = 0;

    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      activeId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      dragDist = 0;
      this.isDragging = true;
      this.lastInteractMs = performance.now();
      canvas.style.cursor = 'grabbing';
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
    };

    const onPointerMove = (e) => {
      if (!this.isDragging || e.pointerId !== activeId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      dragDist += Math.hypot(dx, dy);
      this.tTheta -= dx * 0.0085;
      this.tPhi = clamp(this.tPhi + dy * 0.0075, this.minPhi, this.maxPhi);
      this.lastInteractMs = performance.now();
    };

    const endDrag = (e) => {
      if (e.pointerId !== activeId) return;
      this.isDragging = false;
      activeId = null;
      canvas.style.cursor = 'grab';
      this.lastInteractMs = performance.now();
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch (_) {}
    };

    // Never hijack normal vertical page wheel scrolling; only zoom with Ctrl/Shift
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.shiftKey) return;
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.09 : 0.92;
      this.zoomBy(factor);
    };

    const onDblClick = () => {
      this.reset();
      this.lastInteractMs = performance.now();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('dblclick', onDblClick);

    this._cleanup = () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', endDrag);
      canvas.removeEventListener('pointercancel', endDrag);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('dblclick', onDblClick);
    };
    return this._cleanup;
  }

  detach() {
    if (this._cleanup) {
      this._cleanup();
      this._cleanup = null;
    }
  }
}

// Default warm-studio lighting directions (Z-up)
const LIGHT_KEY = v3Norm([0.52, -0.46, 0.72]);
const LIGHT_FILL = v3Norm([-0.68, 0.35, 0.42]);
const LIGHT_RIM = v3Norm([-0.24, 0.86, 0.35]);

function shadeColor(baseRgb, normal, viewDir, opts = {}) {
  let n = normal;
  // Two-sided lighting so open shells / thin plates never go pitch black
  const ndv = v3Dot(n, viewDir);
  if (ndv < 0) n = [-n[0], -n[1], -n[2]];

  const ambient = opts.ambient ?? 0.28;
  const key = Math.max(0, v3Dot(n, LIGHT_KEY));
  const fill = Math.max(0, v3Dot(n, LIGHT_FILL));
  const rimDot = Math.max(0, v3Dot(n, LIGHT_RIM));
  const fresnel = Math.pow(1 - Math.abs(v3Dot(n, viewDir)), 2.2);

  // Blinn-Phong specular highlight
  const halfVec = v3Norm(v3Add(LIGHT_KEY, viewDir));
  const specPow = opts.shininess ?? 26;
  const specStrength = opts.specular ?? 0.24;
  const spec = Math.pow(Math.max(0, v3Dot(n, halfVec)), specPow) * specStrength;

  const diff = ambient + key * 0.72 + fill * 0.22;
  const warmRim = (rimDot * 0.16 + fresnel * 0.14) * (opts.rimStrength ?? 1.0);

  const r = baseRgb[0] * diff + warmRim * 226 + spec * 255;
  const g = baseRgb[1] * diff + warmRim * 169 + spec * 240;
  const b = baseRgb[2] * diff + warmRim * 91 + spec * 210;
  return rgbStr(r, g, b, opts.alpha ?? 1);
}

export class Scene3D {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 600;
    this.height = 400;
    this.dpr = 1;
    this.primitives = [];
    this.cam = null;
    this._onResize = opts.onResize || null;

    this.resize();
    this._roRaf = 0;
    this._ro = new ResizeObserver(() => {
      if (this._roRaf) cancelAnimationFrame(this._roRaf);
      this._roRaf = requestAnimationFrame(() => {
        this._roRaf = 0;
        if (this.resize() && this._onResize) this._onResize();
      });
    });
    this._ro.observe(canvas.parentElement || canvas);
  }

  resize() {
    const host = this.canvas.parentElement || this.canvas;
    const rect = host.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return false;
    const w = Math.min(2000, Math.max(1, Math.round(rect.width)));
    const h = Math.min(1400, Math.max(1, Math.round(rect.height)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    let changed = false;
    if (this.width !== w || this.height !== h || this.dpr !== dpr) {
      this.width = w;
      this.height = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      changed = true;
    }
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    return changed;
  }

  destroy() {
    if (this._roRaf) cancelAnimationFrame(this._roRaf);
    if (this._ro) this._ro.disconnect();
  }

  clear(opts = {}) {
    const { ctx, width, height } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const bgTop = opts.bgTop || '#1a140e';
    const bgBot = opts.bgBot || '#110d09';
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      Math.min(width, height) * 0.05,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78
    );
    grad.addColorStop(0, bgTop);
    grad.addColorStop(1, bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  begin(cam) {
    this.cam = cam;
    this.primitives.length = 0;
  }

  project(p) {
    return this.cam.project(p, this.width, this.height);
  }

  addTri(a, b, c, style = {}) {
    const pa = this.project(a);
    const pb = this.project(b);
    const pc = this.project(c);
    if (!pa || !pb || !pc) return;

    const e1 = v3Sub(b, a);
    const e2 = v3Sub(c, a);
    const normal = v3Norm(v3Cross(e1, e2));
    const center = [
      (a[0] + b[0] + c[0]) / 3,
      (a[1] + b[1] + c[1]) / 3,
      (a[2] + b[2] + c[2]) / 3,
    ];
    const viewDir = v3Norm(v3Sub(this.cam.eye, center));

    // Backface culling optional (off by default for safety with varied winding)
    if (style.cullBackface && v3Dot(normal, viewDir) < 0) return;

    const depth = (pa.z + pb.z + pc.z) / 3 + (style.depthBias || 0);
    this.primitives.push({
      kind: 'tri',
      depth,
      pts: [pa, pb, pc],
      normal,
      viewDir,
      style,
    });
  }

  addQuad(a, b, c, d, style = {}) {
    const pa = this.project(a);
    const pb = this.project(b);
    const pc = this.project(c);
    const pd = this.project(d);
    if (!pa || !pb || !pc || !pd) return;

    const e1 = v3Sub(b, a);
    const e2 = v3Sub(c, a);
    const normal = v3Norm(v3Cross(e1, e2));
    const center = [
      (a[0] + b[0] + c[0] + d[0]) * 0.25,
      (a[1] + b[1] + c[1] + d[1]) * 0.25,
      (a[2] + b[2] + c[2] + d[2]) * 0.25,
    ];
    const viewDir = v3Norm(v3Sub(this.cam.eye, center));
    const depth = (pa.z + pb.z + pc.z + pd.z) * 0.25 + (style.depthBias || 0);
    this.primitives.push({
      kind: 'quad',
      depth,
      pts: [pa, pb, pc, pd],
      normal,
      viewDir,
      style,
    });
  }

  addPoly(worldPts, style = {}) {
    if (!worldPts || worldPts.length < 3) return;
    const pts = [];
    let zSum = 0;
    for (let i = 0; i < worldPts.length; i++) {
      const p = this.project(worldPts[i]);
      if (!p) return;
      pts.push(p);
      zSum += p.z;
    }
    let normal = style.normal;
    if (!normal) {
      normal = v3Norm(v3Cross(v3Sub(worldPts[1], worldPts[0]), v3Sub(worldPts[2], worldPts[0])));
    }
    const center = worldPts[0];
    const viewDir = v3Norm(v3Sub(this.cam.eye, center));
    this.primitives.push({
      kind: 'poly',
      depth: zSum / pts.length + (style.depthBias || 0),
      pts,
      normal,
      viewDir,
      style,
    });
  }

  addSeg(a, b, style = {}) {
    const pa = this.project(a);
    const pb = this.project(b);
    if (!pa || !pb) return;
    const depth = (pa.z + pb.z) * 0.5 + (style.depthBias || 0);
    const scale = (pa.scale + pb.scale) * 0.5;
    this.primitives.push({
      kind: 'seg',
      depth,
      pa,
      pb,
      scale,
      style,
    });
  }

  addDot(pos, radiusPx = 4, style = {}) {
    const p = this.project(pos);
    if (!p) return;
    this.primitives.push({
      kind: 'dot',
      depth: p.z + (style.depthBias || 0),
      p,
      radiusPx: style.worldRadius ? Math.max(1.5, style.worldRadius * p.scale) : radiusPx,
      style,
    });
  }

  addDisc(center, normal, radius, style = {}) {
    const segs = style.segments || 20;
    const n = v3Norm(normal);
    const ref = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const u = v3Norm(v3Cross(ref, n));
    const v = v3Cross(n, u);

    const worldPts = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a) * radius;
      const sa = Math.sin(a) * radius;
      worldPts.push([
        center[0] + u[0] * ca + v[0] * sa,
        center[1] + u[1] * ca + v[1] * sa,
        center[2] + u[2] * ca + v[2] * sa,
      ]);
    }
    this.addPoly(worldPts, { ...style, normal: n });
  }

  addBox(center, halfSize, rotMat, style = {}) {
    const [hx, hy, hz] = halfSize;
    const corners = [
      [-hx, -hy, -hz],
      [hx, -hy, -hz],
      [hx, hy, -hz],
      [-hx, hy, -hz],
      [-hx, -hy, hz],
      [hx, -hy, hz],
      [hx, hy, hz],
      [-hx, hy, hz],
    ].map((c) => v3Add(center, rotMat ? mulMat3Vec3(rotMat, c) : c));

    const faces = [
      [0, 3, 2, 1], // bottom
      [4, 5, 6, 7], // top
      [0, 1, 5, 4], // -y
      [2, 3, 7, 6], // +y
      [0, 4, 7, 3], // -x
      [1, 2, 6, 5], // +x
    ];
    for (let i = 0; i < faces.length; i++) {
      const [i0, i1, i2, i3] = faces[i];
      const faceStyle =
        i === 1 && style.topRgb ? { ...style, rgb: style.topRgb } : style;
      this.addQuad(corners[i0], corners[i1], corners[i2], corners[i3], faceStyle);
    }
  }

  addCylinder(p0, p1, radius, segments = 10, style = {}) {
    const axis = v3Sub(p1, p0);
    const len = v3Len(axis);
    if (len < 1e-6) return;
    const n = v3Scale(axis, 1 / len);
    const ref = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const u = v3Norm(v3Cross(ref, n));
    const v = v3Cross(n, u);

    const ring0 = [];
    const ring1 = [];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const ca = Math.cos(a) * radius;
      const sa = Math.sin(a) * radius;
      const off = [u[0] * ca + v[0] * sa, u[1] * ca + v[1] * sa, u[2] * ca + v[2] * sa];
      ring0.push(v3Add(p0, off));
      ring1.push(v3Add(p1, off));
    }
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments;
      this.addQuad(ring0[i], ring0[j], ring1[j], ring1[i], style);
    }
    if (style.caps) {
      this.addPoly(ring1, { ...style, normal: n });
      this.addPoly([...ring0].reverse(), { ...style, normal: [-n[0], -n[1], -n[2]] });
    }
  }

  render(mode = 'solid') {
    const { ctx, primitives } = this;
    primitives.sort((a, b) => b.depth - a.depth);

    for (let i = 0; i < primitives.length; i++) {
      const pr = primitives[i];
      const st = pr.style || {};

      if (pr.kind === 'tri' || pr.kind === 'quad' || pr.kind === 'poly') {
        const pts = pr.pts;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) {
          ctx.lineTo(pts[k].x, pts[k].y);
        }
        ctx.closePath();

        const effectiveMode = st.forceMode || mode;
        if (effectiveMode === 'wire') {
          ctx.strokeStyle = st.wireStroke || 'rgba(226, 169, 91, 0.78)';
          ctx.lineWidth = st.lineWidth ?? 0.9;
          ctx.stroke();
        } else if (effectiveMode === 'xray') {
          const base = st.rgb || [215, 162, 86];
          ctx.fillStyle = shadeColor(base, pr.normal, pr.viewDir, {
            alpha: st.xrayAlpha ?? 0.16,
            specular: 0.3,
            ambient: 0.35,
          });
          ctx.fill();
          ctx.strokeStyle = st.xrayStroke || 'rgba(232, 182, 108, 0.52)';
          ctx.lineWidth = st.lineWidth ?? 0.8;
          ctx.stroke();
        } else {
          // solid or unlit fill
          if (st.fill) {
            ctx.fillStyle = st.fill;
            ctx.fill();
          } else if (st.rgb) {
            ctx.fillStyle = shadeColor(st.rgb, pr.normal, pr.viewDir, st);
            ctx.fill();
          }
          if (st.stroke) {
            ctx.strokeStyle = st.stroke;
            ctx.lineWidth = st.lineWidth ?? 0.75;
            if (st.dash) ctx.setLineDash(st.dash);
            ctx.stroke();
            if (st.dash) ctx.setLineDash([]);
          }
        }
      } else if (pr.kind === 'seg') {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pr.pa.x, pr.pa.y);
        ctx.lineTo(pr.pb.x, pr.pb.y);
        ctx.strokeStyle = st.stroke || '#d7b07a';
        const lw = st.worldWidth
          ? clamp(st.worldWidth * pr.scale, st.minWidth ?? 1.2, st.maxWidth ?? 18)
          : (st.lineWidth ?? 1.5);
        ctx.lineWidth = lw;
        ctx.lineCap = st.lineCap || 'round';
        if (st.dash) ctx.setLineDash(st.dash);
        if (st.glow) {
          ctx.shadowColor = st.glow;
          ctx.shadowBlur = st.glowBlur ?? 10;
        }
        ctx.stroke();
        ctx.restore();
      } else if (pr.kind === 'dot') {
        ctx.save();
        if (st.glow) {
          ctx.shadowColor = st.glow;
          ctx.shadowBlur = st.glowBlur ?? 12;
        }
        ctx.beginPath();
        ctx.arc(pr.p.x, pr.p.y, pr.radiusPx, 0, Math.PI * 2);
        if (st.fill) {
          ctx.fillStyle = st.fill;
          ctx.fill();
        }
        if (st.stroke) {
          ctx.strokeStyle = st.stroke;
          ctx.lineWidth = st.lineWidth ?? 1.2;
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }
}

// Draw crisp floor or tilted steel-wall grid + subtle XYZ axis triad
export function drawGrid(ctx, cam, opts = {}) {
  const width = opts.width || 600;
  const height = opts.height || 400;
  const extent = opts.extent ?? 0.9;
  const step = opts.step ?? 0.15;
  const transform = opts.transform || ((p) => p);
  const wallFactor = opts.wallFactor ?? 0; // 0 = flat floor, 1 = vertical 90 deg steel hull plate

  const proj = (p) => cam.project(transform(p), width, height);

  ctx.save();

  // Subtle steel hull plate backdrop when wallFactor > 0.02
  if (wallFactor > 0.02) {
    const corners = [
      [-extent, -extent, -0.002],
      [extent, -extent, -0.002],
      [extent, extent, -0.002],
      [-extent, extent, -0.002],
    ].map(proj);

    if (corners.every(Boolean)) {
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
      ctx.closePath();
      ctx.fillStyle = `rgba(38, 45, 52, ${(0.34 * wallFactor).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(180, 198, 214, ${(0.28 * wallFactor).toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
  }

  // Grid lines
  const count = Math.round(extent / step);
  for (let i = -count; i <= count; i++) {
    const v = i * step;
    const isMajor = i === 0 || Math.abs(i) % 3 === 0;

    // Parallel to Y
    const a1 = proj([v, -extent, 0]);
    const b1 = proj([v, extent, 0]);
    if (a1 && b1) {
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(b1.x, b1.y);
      if (wallFactor > 0.35 && isMajor) {
        ctx.strokeStyle = `rgba(165, 186, 204, ${(0.22 + 0.12 * wallFactor).toFixed(3)})`;
        ctx.lineWidth = i === 0 ? 1.25 : 0.95;
      } else {
        ctx.strokeStyle = isMajor ? 'rgba(215, 176, 122, 0.22)' : 'rgba(215, 176, 122, 0.08)';
        ctx.lineWidth = i === 0 ? 1.15 : 0.75;
      }
      ctx.stroke();
    }

    // Parallel to X
    const a2 = proj([-extent, v, 0]);
    const b2 = proj([extent, v, 0]);
    if (a2 && b2) {
      ctx.beginPath();
      ctx.moveTo(a2.x, a2.y);
      ctx.lineTo(b2.x, b2.y);
      if (wallFactor > 0.35 && isMajor) {
        ctx.strokeStyle = `rgba(165, 186, 204, ${(0.22 + 0.12 * wallFactor).toFixed(3)})`;
        ctx.lineWidth = i === 0 ? 1.25 : 0.95;
      } else {
        ctx.strokeStyle = isMajor ? 'rgba(215, 176, 122, 0.22)' : 'rgba(215, 176, 122, 0.08)';
        ctx.lineWidth = i === 0 ? 1.15 : 0.75;
      }
      ctx.stroke();
    }
  }

  // Steel plate rivets at major seam intersections in 90 deg steel wall mode
  if (wallFactor > 0.15) {
    const rivetStep = step * 3;
    const rCount = Math.floor(extent / rivetStep);
    ctx.fillStyle = `rgba(210, 224, 236, ${(0.34 * wallFactor).toFixed(3)})`;
    const offset = 0.028;
    for (let ix = -rCount; ix <= rCount; ix++) {
      for (let iy = -rCount; iy <= rCount; iy++) {
        const bx = ix * rivetStep;
        const by = iy * rivetStep;
        const offsets = [
          [bx + offset, by + offset],
          [bx - offset, by + offset],
          [bx + offset, by - offset],
          [bx - offset, by - offset],
        ];
        for (let k = 0; k < offsets.length; k++) {
          const [rxp, ryp] = offsets[k];
          if (Math.abs(rxp) > extent - 0.01 || Math.abs(ryp) > extent - 0.01) continue;
          const pr = proj([rxp, ryp, 0.001]);
          if (pr) {
            ctx.beginPath();
            ctx.arc(pr.x, pr.y, Math.max(1.0, 0.0055 * pr.scale), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }

  // Subtle XYZ axis triad
  if (opts.showTriad !== false) {
    const triadOrigin = opts.triadOrigin || [-extent + 0.08, -extent + 0.08, 0.004];
    const triadLen = opts.triadLen ?? 0.18;
    const o = proj(triadOrigin);
    if (o) {
      const axes = [
        { dir: [triadLen, 0, 0], color: '#e07a5f', label: 'X' },
        { dir: [0, triadLen, 0], color: '#2ea67a', label: 'Y' },
        { dir: [0, 0, triadLen], color: '#e2a95b', label: 'Z' },
      ];
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < axes.length; i++) {
        const ax = axes[i];
        const end = proj(v3Add(triadOrigin, ax.dir));
        if (!end) continue;
        ctx.beginPath();
        ctx.moveTo(o.x, o.y);
        ctx.lineTo(end.x, end.y);
        ctx.strokeStyle = ax.color;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = ax.color;
        ctx.fillText(ax.label, end.x + (end.x - o.x) * 0.18, end.y + (end.y - o.y) * 0.18);
      }
    }
  }

  ctx.restore();
}
