// Scroll-coupled WebGL 2 Instanced RK-60 Exploded CAD + Bomb Detonation Module
// Renders 69 CAD part types × 588 mounted instances from SolidWorks STEP geometry
// with sequential CAD route decoupling, shockwave detonation, and 2D shrapnel trails.

import { t } from './i18n.js';

const VERT_SRC = `#version 300 es
precision highp float;

layout(location=0) in vec3 pos;
layout(location=1) in mat4 transform;
layout(location=5) in vec3 shift;
layout(location=6) in vec4 pivotSeed;

uniform float spin;
uniform vec3 low;
uniform vec3 dim;
uniform vec3 mid;
uniform vec3 right;
uniform vec3 up;
uniform vec3 eye;
uniform float extent;
uniform float aspect;

out vec3 world;

vec3 hashAxis(float s) {
  vec3 a = vec3(
    fract(sin(s * 12.9898) * 43758.5453) * 2.0 - 1.0,
    fract(sin(s * 78.233 + 1.7) * 24634.6345) * 2.0 - 1.0,
    fract(sin(s * 39.425 + 3.1) * 19283.4719) * 2.0 - 1.0
  );
  float len = length(a);
  return len > 1e-4 ? a / len : vec3(0.0, 0.0, 1.0);
}

void main() {
  vec3 local = low + pos * dim;
  vec3 w = (transform * vec4(local, 1.0)).xyz;

  if (spin > 1e-5) {
    vec3 pivot = pivotSeed.xyz;
    float seed = pivotSeed.w;
    vec3 axis = hashAxis(seed);
    float rate = 0.72 + 1.18 * fract(sin(seed * 91.73) * 15731.743);
    float ang = spin * rate * 6.28318530718;
    vec3 r = w - pivot;
    float c = cos(ang);
    float s = sin(ang);
    w = pivot + r * c + cross(axis, r) * s + axis * dot(axis, r) * (1.0 - c);
  }

  w += shift;
  world = w;

  vec3 rel = w - mid;
  float x = dot(rel, right) / (extent * aspect);
  float y = dot(rel, up) / extent;
  float z = -dot(rel, eye) / (extent * 8.0);
  gl_Position = vec4(x, y, z, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec3 world;

uniform vec3 mid;
uniform vec3 eye;
uniform vec3 right;
uniform vec3 up;
uniform vec3 uColor;
uniform float uBurst;

out vec4 fragColor;

// Map the six CAD color groups to illustrative studio finishes.
// Work in linear light. The fourth channel controls highlight spread.
vec4 finishForSwatch(vec3 swatch) {
  if (swatch.g > 0.80) return vec4(0.56, 0.60, 0.64, 0.16); // polished silver
  if (swatch.r > 0.90) return vec4(0.65, 0.205, 0.036, 0.34); // amber
  if (swatch.r > 0.72) return vec4(0.35, 0.15, 0.07, 0.30); // copper
  if (swatch.r > 0.50) return vec4(0.052, 0.054, 0.058, 0.82); // matte graphite
  if (swatch.g > 0.60) return vec4(0.024, 0.072, 0.090, 0.18); // dark teal
  return vec4(0.11, 0.135, 0.155, 0.23); // satin steel
}

float panel(float distanceToCenter, float spread) {
  return 1.0 - smoothstep(0.015, 0.015 + spread * 0.85, abs(distanceToCenter));
}

void main() {
  vec3 normal = normalize(cross(dFdx(world), dFdy(world)));
  // Orthographic view space keeps the lighting rig aligned with the camera.
  vec3 n = vec3(dot(normal, right), dot(normal, up), dot(normal, eye));
  if (n.z < 0.0) n = -n;
  vec3 offset = world - mid;
  vec2 p = vec2(dot(offset, right), dot(offset, up)) * 0.001;
  vec4 finish = finishForSwatch(uColor);
  float spread = finish.a;
  float gloss = 1.0 - spread;
  float grazing = 1.0 - clamp(n.z, 0.0, 1.0);
  float fresnel = grazing * grazing * grazing;

  float key = max(dot(n, vec3(0.55, 0.74, 0.39)), 0.0);
  float fill = max(dot(n, vec3(-0.88, 0.20, 0.43)), 0.0);
  vec3 studio = vec3(0.082, 0.095, 0.11) + 0.07 * n.y;
  studio += vec3(1.62, 1.30, 0.95) * key;
  studio += vec3(0.26, 0.402, 0.48) * fill;

  // Finite studio panels reflected by the machined surfaces. A small position
  // term makes highlights travel across planes as the assembly opens.
  vec2 reflected = 2.0 * n.z * n.xy + p * 0.72;
  float softbox = panel(reflected.y + 0.34 * reflected.x - 0.61, spread);
  float strip = panel(reflected.x + 0.40 * reflected.y + 0.76, spread);
  float edge = panel(reflected.x + 0.30 * reflected.y - 1.04, spread + 0.08);
  vec3 spec = vec3(1.40, 1.26, 1.12) * softbox;
  spec += vec3(0.16, 0.46, 0.67) * strip;
  spec += vec3(1.56, 0.62, 0.19) * edge;

  // Wide falloff under the assembly, lifting the silhouette of the upper links.
  float exposure = 0.63 + 0.54 * smoothstep(-0.17, 0.35, p.y);
  vec3 rim = mix(vec3(0.08, 0.54, 0.69), vec3(1.0, 0.32, 0.08),
                 smoothstep(-0.4, 0.4, n.x + n.y * 0.32));
  vec3 lit = (finish.rgb * studio + spec * gloss * gloss) * exposure;
  lit += rim * fresnel * (0.53 + uBurst * 1.4);
  // ACES fitted curve followed by a square-root display approximation.
  vec3 film = lit * (2.51 * lit + 0.03) / (lit * (2.43 * lit + 0.59) + 0.14);
  fragColor = vec4(sqrt(clamp(film, 0.0, 1.0)), 1.0);
}
`;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function hash1(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

async function loadExplodedAssets() {
  const [metaRes, binRes] = await Promise.all([
    fetch('./data/rk60-exploded-meta.json'),
    fetch('./data/rk60-exploded.gzbin'),
  ]);
  if (!metaRes.ok || !binRes.ok) {
    throw new Error('Failed to fetch RK-60 exploded CAD assets');
  }

  const [meta, rawBuf] = await Promise.all([metaRes.json(), binRes.arrayBuffer()]);
  const bytes = new Uint8Array(rawBuf);

  let geomBuf;
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    if (typeof DecompressionStream !== 'function') throw new Error('Missing gzip decoder');
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    geomBuf = await new Response(stream).arrayBuffer();
  } else {
    geomBuf = bytes.buffer;
  }

  // The binary contains tightly packed, non-indexed uint16 XYZ triangles.
  // A host can also return a browser-decoded buffer with no gzip header.
  let vertices = 0;
  for (const def of meta.defs) {
    if (def.start !== vertices || !Number.isInteger(def.count) || def.count <= 0 || def.count % 3) {
      throw new Error('Invalid triangle range');
    }
    vertices += def.count;
  }
  if (!vertices || vertices * 6 !== geomBuf.byteLength || meta.partTypes !== meta.defs.length ||
      meta.instances !== 588 || meta.items.length !== meta.instances || meta.motions.length !== meta.instances ||
      !meta.items.every(([id, matrix]) => meta.defs[id] && matrix.length === 16 && matrix.every(Number.isFinite))) {
    throw new Error('CAD data and manifest do not match');
  }
  return { meta, geomBuf };
}

function computeCameraBasis(az, el) {
  const ca = Math.cos(az);
  const sa = Math.sin(az);
  const ce = Math.cos(el);
  const se = Math.sin(el);

  // Z-up spherical orbit camera basis
  const eye = [ce * ca, ce * sa, se];
  const right = [-sa, ca, 0];
  const up = [-se * ca, -se * sa, ce];
  return { eye, right, up };
}

function buildMotionCache(meta, mid) {
  const motions = meta.motions || [];
  const items = meta.items || [];
  const defs = meta.defs || [];
  const totalInst = items.length;

  // Group instance indices by part definition so we issue 69 instanced draw calls
  const buckets = defs.map(() => []);
  for (let i = 0; i < totalInst; i++) {
    const defIdx = items[i][0];
    if (buckets[defIdx]) buckets[defIdx].push(i);
  }

  const transforms = new Float32Array(totalInst * 16);
  const pivotSeeds = new Float32Array(totalInst * 4);
  const shifts = new Float32Array(totalInst * 3);
  const worldCenters = new Float32Array(totalInst * 3);

  const orderedMotions = new Array(totalInst);
  const groups = [];
  let cursor = 0;

  for (let d = 0; d < defs.length; d++) {
    const indices = buckets[d];
    if (!indices || indices.length === 0) continue;

    const baseOffset = cursor;
    for (let k = 0; k < indices.length; k++) {
      const origIdx = indices[k];
      const mat = items[origIdx][1];
      const mo = motions[origIdx];

      transforms.set(mat, cursor * 16);

      const pivot = mo ? mo[3] : [mat[12], mat[13], mat[14]];
      pivotSeeds[cursor * 4 + 0] = pivot[0];
      pivotSeeds[cursor * 4 + 1] = pivot[1];
      pivotSeeds[cursor * 4 + 2] = pivot[2];
      pivotSeeds[cursor * 4 + 3] = origIdx + 0.5;

      // Precompute polyline lengths & radial bomb detonation vector
      const t0 = mo ? mo[0] : 0;
      const t1 = mo ? mo[1] : 0.8;
      const route = mo && Array.isArray(mo[2]) && mo[2].length ? mo[2] : [[0, 0, 0]];
      const pts = [[0, 0, 0]];
      const cumLens = [0];
      let totalLen = 0;

      for (let r = 0; r < route.length; r++) {
        const prev = pts[pts.length - 1];
        const next = route[r];
        const segLen = Math.hypot(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]);
        totalLen += segLen;
        pts.push(next);
        cumLens.push(totalLen);
      }

      const endPos = pts[pts.length - 1];
      // Radial vector pointing away from assembly core at decoupled position + subtle deterministic spread
      let bx = pivot[0] + endPos[0] - mid[0] + (hash1(origIdx * 3.1 + 1) - 0.5) * 160;
      let by = pivot[1] + endPos[1] - mid[1] + (hash1(origIdx * 5.7 + 2) - 0.5) * 160;
      let bz = pivot[2] + endPos[2] - mid[2] + (hash1(origIdx * 8.3 + 3) - 0.5) * 160;
      const blen = Math.hypot(bx, by, bz) || 1;
      bx /= blen;
      by /= blen;
      bz /= blen;

      const blastMag = 2350 + 1850 * hash1(origIdx * 11.17 + 7);
      const isEmber = hash1(origIdx * 17.3 + 4) > 0.46;

      orderedMotions[cursor] = {
        origIdx,
        t0,
        t1,
        pts,
        cumLens,
        totalLen,
        endPos,
        pivot,
        blastX: bx * blastMag,
        blastY: by * blastMag,
        blastZ: bz * blastMag,
        isEmber,
      };

      cursor++;
    }

    groups.push({
      def: defs[d],
      baseOffset,
      instCount: indices.length,
      vao: null,
    });
  }

  return {
    totalInst,
    transforms,
    pivotSeeds,
    shifts,
    worldCenters,
    orderedMotions,
    groups,
  };
}

function sampleRoute(m, s, out, offset) {
  if (s <= 0) {
    out[offset] = 0;
    out[offset + 1] = 0;
    out[offset + 2] = 0;
    return;
  }
  if (s >= 1 || m.totalLen <= 1e-6) {
    out[offset] = m.endPos[0];
    out[offset + 1] = m.endPos[1];
    out[offset + 2] = m.endPos[2];
    return;
  }

  const targetDist = s * m.totalLen;
  const pts = m.pts;
  const cum = m.cumLens;

  for (let i = 1; i < pts.length; i++) {
    if (targetDist <= cum[i] || i === pts.length - 1) {
      const segStart = cum[i - 1];
      const segLen = Math.max(1e-6, cum[i] - segStart);
      const localT = clamp((targetDist - segStart) / segLen, 0, 1);
      const a = pts[i - 1];
      const b = pts[i];
      out[offset] = a[0] + (b[0] - a[0]) * localT;
      out[offset + 1] = a[1] + (b[1] - a[1]) * localT;
      out[offset + 2] = a[2] + (b[2] - a[2]) * localT;
      return;
    }
  }
}

function mapProgress(curP) {
  const p = clamp(curP, 0, 1);
  let f = 0;
  if (p <= 0.05) {
    f = 0;
  } else if (p <= 0.66) {
    f = ((p - 0.05) / 0.61) * 0.855;
  } else {
    f = Math.min(1.0, 0.855 + ((p - 0.66) / 0.34) * 0.145);
  }
  const burst = clamp((f - 0.86) / 0.14, 0, 1);
  const force = burst * burst * (0.68 + 0.52 * burst);
  const spin = burst * burst * 1.35;
  return { p, f, burst, force, spin };
}

export function initRk60Explode() {
  const runway = document.getElementById('rk60-explode');
  if (!runway) return;

  const sticky = runway.querySelector('.explode-sticky');
  const glCanvas = document.getElementById('explodeGl');
  const trailsCanvas = document.getElementById('explodeTrails');
  const watermark = document.getElementById('explodeWatermark');
  const pctEl = document.getElementById('explodePct');
  const phaseEl = document.getElementById('explodePhase');
  const barFillEl = document.getElementById('explodeBarFill');
  const replayBtn = document.getElementById('explodeReplayBtn');
  const resetCamBtn = document.getElementById('explodeResetCamBtn');
  const captureBtn = document.getElementById('captureOpen');
  const captureDialog = document.getElementById('captureDialog');

  if (!sticky || !glCanvas) return;

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let fallbackShown = false;
  function showFallback() {
    if (fallbackShown) return;
    fallbackShown = true;
    if (captureDialog?.open) captureDialog.close();
    const rect = runway.getBoundingClientRect();
    runway.classList.add('is-static');
    if (watermark) watermark.style.opacity = '1';
    if (rect.top < 0 && rect.bottom > innerHeight) runway.scrollIntoView({ behavior: 'instant' });
  }

  const gl = glCanvas.getContext('webgl2', {
    antialias: true,
    alpha: true,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
  });

  if (!gl) {
    showFallback();
    return;
  }

  const trailsCtx = trailsCanvas ? trailsCanvas.getContext('2d') : null;
  const program = createProgram(gl, VERT_SRC, FRAG_SRC);
  if (!program) {
    showFallback();
    return;
  }

  // Uniform locations
  const uLoc = {
    spin: gl.getUniformLocation(program, 'spin'),
    low: gl.getUniformLocation(program, 'low'),
    dim: gl.getUniformLocation(program, 'dim'),
    mid: gl.getUniformLocation(program, 'mid'),
    right: gl.getUniformLocation(program, 'right'),
    up: gl.getUniformLocation(program, 'up'),
    eye: gl.getUniformLocation(program, 'eye'),
    extent: gl.getUniformLocation(program, 'extent'),
    aspect: gl.getUniformLocation(program, 'aspect'),
    uColor: gl.getUniformLocation(program, 'uColor'),
    uBurst: gl.getUniformLocation(program, 'uBurst'),
  };

  // Interactive & animation state
  const MID = [0, 0, 189.7];
  const BASE_EXTENT = 920;

  let cache = null;
  let shiftBuf = null;
  let ready = false;
  let capturing = false;

  let cssW = 1;
  let cssH = 1;
  let dpr = 1;

  let targetP = 0;
  let curP = 0;
  let userAz = 0;
  let userEl = 0;
  let autoBlast = false;
  let isDragging = false;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let lastDecoupledCount = 0;
  let lastPhaseF = 0;

  let rafId = 0;
  let lastTickTime = 0;
  let dirty = true;

  function readScrollProgress() {
    const rect = runway.getBoundingClientRect();
    const maxScroll = Math.max(1, runway.offsetHeight - window.innerHeight);
    return clamp(-rect.top / maxScroll, 0, 1);
  }

  function isNearViewport() {
    const rect = runway.getBoundingClientRect();
    return rect.bottom > -240 && rect.top < window.innerHeight + 240;
  }

  function updateReplayButtonLabel() {
    if (!replayBtn) return;
    replayBtn.textContent = autoBlast ? t('rk60.expStop') : t('rk60.expBlast');
    replayBtn.setAttribute('aria-pressed', autoBlast ? 'true' : 'false');
  }

  function updateHUD(p, f, decoupledCount) {
    lastPhaseF = f;
    lastDecoupledCount = decoupledCount;

    if (pctEl) {
      pctEl.textContent = `${Math.round(p * 100)}%`;
    }
    if (barFillEl) {
      barFillEl.style.width = `${(p * 100).toFixed(1)}%`;
    }
    if (watermark) {
      watermark.style.opacity = String(Math.max(0.08, 1 - p * 3.2).toFixed(3));
    }
    if (phaseEl) {
      if (f === 0) {
        phaseEl.textContent = t('rk60.expPhase0');
      } else if (f < 0.855) {
        phaseEl.textContent = `${t('rk60.expPhaseDecouple')} · ${decoupledCount} / 588`;
      } else if (f <= 0.865) {
        phaseEl.textContent = t('rk60.expPhaseDone');
      } else if (f < 0.99) {
        phaseEl.textContent = t('rk60.expPhaseBlast');
      } else {
        phaseEl.textContent = t('rk60.expPhaseGone');
      }
    }
  }

  function drawTrails(burst, eye, right, up, extent, aspect) {
    if (!trailsCtx || !trailsCanvas || !cache) return;
    const cw = trailsCanvas.width;
    const ch = trailsCanvas.height;
    trailsCtx.clearRect(0, 0, cw, ch);

    if (burst <= 0.005) return;

    const cx = cw * 0.5;
    const cy = ch * 0.5;
    const maxDim = Math.max(cw, ch);

    trailsCtx.save();
    trailsCtx.globalCompositeOperation = 'lighter';

    // 1. Bomb Core Flash & Dual Shockwave Rings
    if (burst > 0.01 && burst < 0.58) {
      const rp = clamp((burst - 0.01) / 0.54, 0, 1);
      const fade = 1 - rp;

      // Brief warm ember core bloom at detonation onset
      if (burst < 0.30) {
        const flashT = 1 - clamp((burst - 0.01) / 0.29, 0, 1);
        const flashR = maxDim * (0.09 + (1 - flashT) * 0.34);
        const grad = trailsCtx.createRadialGradient(cx, cy, 0, cx, cy, flashR);
        grad.addColorStop(0, `rgba(255, 224, 178, ${(flashT * 0.52).toFixed(3)})`);
        grad.addColorStop(0.28, `rgba(255, 106, 42, ${(flashT * 0.34).toFixed(3)})`);
        grad.addColorStop(0.68, `rgba(89, 227, 255, ${(flashT * 0.14).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        trailsCtx.fillStyle = grad;
        trailsCtx.beginPath();
        trailsCtx.arc(cx, cy, flashR, 0, Math.PI * 2);
        trailsCtx.fill();
      }

      // Primary molten ember-gold shockwave ring
      const r1 = maxDim * (0.045 + Math.pow(rp, 0.78) * 0.86);
      trailsCtx.strokeStyle = `rgba(255, 106, 42, ${(fade * fade * 0.85).toFixed(3)})`;
      trailsCtx.lineWidth = Math.max(1.5, (1 - rp * 0.6) * 4.2 * dpr);
      trailsCtx.beginPath();
      trailsCtx.arc(cx, cy, r1, 0, Math.PI * 2);
      trailsCtx.stroke();

      // Soft ember outer halo
      trailsCtx.strokeStyle = `rgba(255, 170, 92, ${(fade * fade * 0.26).toFixed(3)})`;
      trailsCtx.lineWidth = Math.max(3, (1 - rp * 0.5) * 14.0 * dpr);
      trailsCtx.beginPath();
      trailsCtx.arc(cx, cy, r1 * 0.99, 0, Math.PI * 2);
      trailsCtx.stroke();

      // Secondary trailing electric cyan shockwave ring
      if (burst > 0.03) {
        const rp2 = clamp((burst - 0.03) / 0.54, 0, 1);
        const fade2 = 1 - rp2;
        const r2 = maxDim * (0.03 + Math.pow(rp2, 0.82) * 0.78);
        trailsCtx.strokeStyle = `rgba(89, 227, 255, ${(fade2 * fade2 * 0.74).toFixed(3)})`;
        trailsCtx.lineWidth = Math.max(1.2, (1 - rp2 * 0.6) * 3.0 * dpr);
        trailsCtx.beginPath();
        trailsCtx.arc(cx, cy, r2, 0, Math.PI * 2);
        trailsCtx.stroke();
      }
    }

    // 2. 588 Radial Shrapnel Streak Trails
    const motions = cache.orderedMotions;
    const centers = cache.worldCenters;
    const invX = 1 / (extent * aspect);
    const invY = 1 / extent;
    const trailScale = burst * (0.10 + 0.24 * burst);
    const trailAlpha = clamp(Math.sin(burst * Math.PI) * 1.15, 0, 0.82);

    if (trailAlpha > 0.015) {
      const rx = right[0];
      const ry = right[1];
      const rz = right[2];
      const ux = up[0];
      const uy = up[1];
      const uz = up[2];

      trailsCtx.lineCap = 'round';

      // Batch into two color passes (cyan & molten ember) for crisp 60 FPS rendering
      for (let pass = 0; pass < 2; pass++) {
        const wantEmber = pass === 1;
        trailsCtx.strokeStyle = wantEmber
          ? `rgba(255, 106, 42, ${(trailAlpha * 0.76).toFixed(3)})`
          : `rgba(89, 227, 255, ${(trailAlpha * 0.72).toFixed(3)})`;
        trailsCtx.lineWidth = (wantEmber ? 1.45 : 1.15) * dpr;
        trailsCtx.beginPath();

        for (let i = 0; i < motions.length; i++) {
          const m = motions[i];
          if (m.isEmber !== wantEmber) continue;

          const cIdx = i * 3;
          const wx = centers[cIdx] - MID[0];
          const wy = centers[cIdx + 1] - MID[1];
          const wz = centers[cIdx + 2] - MID[2];

          const sx = (0.5 + 0.5 * ((wx * rx + wy * ry + wz * rz) * invX)) * cw;
          const sy = (0.5 - 0.5 * ((wx * ux + wy * uy + wz * uz) * invY)) * ch;

          const txW = wx - m.blastX * trailScale;
          const tyW = wy - m.blastY * trailScale;
          const tzW = wz - m.blastZ * trailScale;

          const tx = (0.5 + 0.5 * ((txW * rx + tyW * ry + tzW * rz) * invX)) * cw;
          const ty = (0.5 - 0.5 * ((txW * ux + tyW * uy + tzW * uz) * invY)) * ch;

          // Skip lines completely outside canvas margin
          const pad = 80 * dpr;
          if (
            (sx < -pad && tx < -pad) ||
            (sx > cw + pad && tx > cw + pad) ||
            (sy < -pad && ty < -pad) ||
            (sy > ch + pad && ty > ch + pad)
          ) {
            continue;
          }

          trailsCtx.moveTo(tx, ty);
          trailsCtx.lineTo(sx, sy);
        }

        trailsCtx.stroke();
      }
    }

    trailsCtx.restore();
  }

  function renderFrame(position = curP) {
    if (!ready || !cache) return;
    dirty = false;

    const { p, f, burst, force, spin } = mapProgress(position);
    const motions = cache.orderedMotions;
    const shifts = cache.shifts;
    const centers = cache.worldCenters;
    let decoupledCount = 0;

    for (let i = 0; i < motions.length; i++) {
      const m = motions[i];
      const off = i * 3;

      if (f <= 0) {
        shifts[off] = 0;
        shifts[off + 1] = 0;
        shifts[off + 2] = 0;
      } else if (burst > 0) {
        decoupledCount++;
        shifts[off] = m.endPos[0] + m.blastX * force;
        shifts[off + 1] = m.endPos[1] + m.blastY * force;
        shifts[off + 2] = m.endPos[2] + m.blastZ * force;
      } else if (f <= m.t0) {
        shifts[off] = 0;
        shifts[off + 1] = 0;
        shifts[off + 2] = 0;
      } else if (f >= m.t1) {
        decoupledCount++;
        shifts[off] = m.endPos[0];
        shifts[off + 1] = m.endPos[1];
        shifts[off + 2] = m.endPos[2];
      } else {
        const u = (f - m.t0) / Math.max(1e-6, m.t1 - m.t0);
        const s = u * u * (3 - 2 * u);
        sampleRoute(m, s, shifts, off);
      }

      centers[off] = m.pivot[0] + shifts[off];
      centers[off + 1] = m.pivot[1] + shifts[off + 1];
      centers[off + 2] = m.pivot[2] + shifts[off + 2];
    }

    // Upload dynamic per-instance shifts in one call
    gl.bindBuffer(gl.ARRAY_BUFFER, shiftBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, shifts);

    // Subtle scroll-coupled 3D camera orbit & zoom pull-in
    const az = 0.56 + userAz + p * 0.62;
    const el = clamp(0.37 + userEl + Math.sin(p * Math.PI) * 0.10, -1.35, 1.35);
    const zoom = 1.06 - p * 0.08;
    const aspect = Math.max(0.25, glCanvas.width / Math.max(1, glCanvas.height));
    // Start close on the assembly. Pull back as the separation paths fan out.
    const travel = clamp((p - 0.07) / 0.25, 0, 1);
    const ease = travel * travel * (3 - 2 * travel);
    const near = Math.max(0.57, 0.64 / aspect);
    const far = Math.max(1.04, 1.12 / aspect);
    const extent = BASE_EXTENT * zoom * (near + (far - near) * ease);

    const { eye, right, up } = computeCameraBasis(az, el);

    gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(program);
    gl.uniform1f(uLoc.spin, spin);
    gl.uniform3fv(uLoc.mid, MID);
    gl.uniform3fv(uLoc.right, right);
    gl.uniform3fv(uLoc.up, up);
    gl.uniform3fv(uLoc.eye, eye);
    gl.uniform1f(uLoc.extent, extent);
    gl.uniform1f(uLoc.aspect, aspect);
    gl.uniform1f(uLoc.uBurst, burst);

    const groups = cache.groups;
    for (let g = 0; g < groups.length; g++) {
      const grp = groups[g];
      const def = grp.def;
      gl.bindVertexArray(grp.vao);
      gl.uniform3fv(uLoc.low, def.lo);
      gl.uniform3fv(uLoc.dim, def.dim);
      gl.uniform3fv(uLoc.uColor, def.color);
      gl.drawArraysInstanced(gl.TRIANGLES, def.start, def.count, grp.instCount);
    }
    gl.bindVertexArray(null);

    drawTrails(burst, eye, right, up, extent, aspect);
    if (!capturing) updateHUD(p, f, decoupledCount);
  }

  function scheduleLoop() {
    if (rafId || document.hidden || !ready || capturing) return;
    lastTickTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function tick(now) {
    rafId = 0;
    if (document.hidden || !ready || capturing) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTickTime) / 1000));
    lastTickTime = now;

    let keepGoing = false;

    if (autoBlast) {
      curP = Math.min(1, curP + dt / 4.5);
      const travel = Math.max(1, runway.offsetHeight - innerHeight);
      const top = window.scrollY + runway.getBoundingClientRect().top;
      window.scrollTo({ top: top + curP * travel, behavior: 'instant' });
      reelScrollY = window.scrollY;
      targetP = curP;
      dirty = true;
      if (curP >= 1) {
        autoBlast = false;
        updateReplayButtonLabel();
      } else {
        keepGoing = true;
      }
    } else {
      const diff = targetP - curP;
      if (reducedMotion) {
        if (Math.abs(diff) > 1e-4) {
          curP = targetP;
          dirty = true;
        }
      } else if (Math.abs(diff) >= 0.00035) {
        curP += diff * 0.14;
        dirty = true;
        keepGoing = true;
      } else if (Math.abs(diff) > 0) {
        curP = targetP;
        dirty = true;
      }
    }

    if (dirty || isDragging) {
      renderFrame();
    }

    if (keepGoing || isDragging || autoBlast) {
      rafId = requestAnimationFrame(tick);
    }
  }

  // Safe parent-box ResizeObserver debounced via rAF
  let resizeRaf = 0;
  function applyCanvasSize() {
    resizeRaf = 0;
    if (capturing || fallbackShown) return;
    const rect = sticky.getBoundingClientRect();
    const nextW = Math.max(1, Math.round(rect.width));
    const nextH = Math.max(1, Math.round(rect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 1.75);

    const bw = Math.max(1, Math.round(nextW * nextDpr));
    const bh = Math.max(1, Math.round(nextH * nextDpr));

    if (
      nextW === cssW &&
      nextH === cssH &&
      nextDpr === dpr &&
      glCanvas.width === bw &&
      glCanvas.height === bh
    ) {
      return;
    }

    cssW = nextW;
    cssH = nextH;
    dpr = nextDpr;

    glCanvas.width = bw;
    glCanvas.height = bh;
    if (trailsCanvas) {
      trailsCanvas.width = bw;
      trailsCanvas.height = bh;
    }

    dirty = true;
    scheduleLoop();
  }

  function queueResize() {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(applyCanvasSize);
  }

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(queueResize);
    ro.observe(sticky);
  } else {
    window.addEventListener('resize', queueResize, { passive: true });
  }

  // Passive scroll listener (NEVER traps wheel scroll)
  let reelScrollY = null;
  function onScroll() {
    if (capturing || fallbackShown) return;
    if (autoBlast && Math.abs(window.scrollY - reelScrollY) < 1) return;
    reelScrollY = null;
    if (autoBlast) {
      autoBlast = false;
      updateReplayButtonLabel();
    }
    const nextP = readScrollProgress();
    if (Math.abs(nextP - targetP) > 1e-4 || Math.abs(nextP - curP) >= 0.00035) {
      targetP = nextP;
      if (isNearViewport() || Math.abs(targetP - curP) >= 0.00035) {
        dirty = true;
        scheduleLoop();
      }
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  function interruptPlayback() {
    if (!autoBlast) return;
    autoBlast = false;
    targetP = readScrollProgress();
    updateReplayButtonLabel();
    dirty = true;
    scheduleLoop();
  }
  window.addEventListener('wheel', interruptPlayback, { passive: true });
  window.addEventListener('touchmove', interruptPlayback, { passive: true });
  window.addEventListener('keydown', event => {
    if (['PageDown','PageUp','ArrowDown','ArrowUp','Home','End',' '].includes(event.key)) interruptPlayback();
  });

  // Mouse-only pointer drag orbit so mobile touch vertical scroll stays 100% native
  glCanvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    isDragging = true;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    try {
      glCanvas.setPointerCapture(e.pointerId);
    } catch (_) {
      // Ignore if pointer capture is unavailable
    }
    scheduleLoop();
  });

  glCanvas.addEventListener('pointermove', (e) => {
    if (!isDragging || e.pointerType !== 'mouse') return;
    const dx = typeof e.movementX === 'number' ? e.movementX : e.clientX - lastPtrX;
    const dy = typeof e.movementY === 'number' ? e.movementY : e.clientY - lastPtrY;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    userAz -= dx * 0.007;
    userEl = clamp(userEl + dy * 0.007, -1.2, 1.2);
    dirty = true;
    scheduleLoop();
  });

  function stopDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    try {
      if (e && e.pointerId != null) glCanvas.releasePointerCapture(e.pointerId);
    } catch (_) {
      // Ignore release errors
    }
  }

  glCanvas.addEventListener('pointerup', stopDrag);
  glCanvas.addEventListener('pointercancel', stopDrag);
  glCanvas.addEventListener('lostpointercapture', stopDrag);

  // 1-click Auto-Blast toggle
  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      autoBlast = !autoBlast;
      if (autoBlast && curP >= 0.96) {
        curP = 0;
        targetP = 0;
      }
      updateReplayButtonLabel();
      dirty = true;
      scheduleLoop();
    });
  }

  document.getElementById('watchReel')?.addEventListener('click', (event) => {
    if (fallbackShown || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== '#rk60-explode') history.pushState(null, '', '#rk60-explode');
    runway.scrollIntoView({ block: 'start', behavior: 'instant' });
    reelScrollY = window.scrollY;
    replayBtn?.focus({ preventScroll: true });
    curP = 0;
    targetP = 0;
    autoBlast = true;
    updateReplayButtonLabel();
    dirty = true;
    scheduleLoop();
  });

  // Camera reset
  if (resetCamBtn) {
    resetCamBtn.addEventListener('click', () => {
      userAz = 0;
      userEl = 0;
      dirty = true;
      scheduleLoop();
    });
  }

  // Sync bilingual HUD immediately on language change
  window.addEventListener('portfolio:langchange', () => {
    if (fallbackShown) return;
    if (!ready) {
      phaseEl.textContent = t('rk60.loading');
      return;
    }
    updateReplayButtonLabel();
    updateHUD(curP, lastPhaseF, lastDecoupledCount);
  });

  // Pause when tab hidden, resume cleanly when visible
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else if (ready) {
      targetP = readScrollProgress();
      dirty = true;
      scheduleLoop();
    }
  });

  // Handle WebGL context loss gracefully
  glCanvas.addEventListener('webglcontextlost', () => {
    ready = false;
    showFallback();
  });

  updateReplayButtonLabel();
  phaseEl.textContent = t('rk60.loading');

  // Reuse this GL context at the output resolution. Copy its pixels in the
  // same frame, since preserveDrawingBuffer is deliberately disabled.
  function enableCapture() {
    if (!captureBtn || !captureDialog?.showModal || !trailsCtx) return;
    import('./reel-capture.js').then(({ initCapture }) => {
      if (!ready) return;
      initCapture(captureBtn, captureDialog, {
        begin() {
          interruptPlayback();
          capturing = true;
          return curP;
        },
        draw(position, ctx) {
          const { width, height } = ctx.canvas;
          if (glCanvas.width !== width || glCanvas.height !== height) {
            glCanvas.width = trailsCanvas.width = width;
            glCanvas.height = trailsCanvas.height = height;
          }
          dpr = 1.5;
          renderFrame(position);
          ctx.drawImage(glCanvas, 0, 0);
          ctx.drawImage(trailsCanvas, 0, 0);
        },
        end() {
          capturing = false;
          if (!ready) return;
          cssW = 0;
          targetP = curP = readScrollProgress();
          applyCanvasSize();
        },
      });
    }).catch((err) => console.warn('Reel capture unavailable', err));
  }

  // Fetch & initialize GPU buffers
  loadExplodedAssets()
    .then(({ meta, geomBuf }) => {
      if (fallbackShown) return;
      cache = buildMotionCache(meta, MID);

      const posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Uint16Array(geomBuf), gl.STATIC_DRAW);

      const matBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, matBuf);
      gl.bufferData(gl.ARRAY_BUFFER, cache.transforms, gl.STATIC_DRAW);

      shiftBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, shiftBuf);
      gl.bufferData(gl.ARRAY_BUFFER, cache.shifts, gl.DYNAMIC_DRAW);

      const pivotBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, pivotBuf);
      gl.bufferData(gl.ARRAY_BUFFER, cache.pivotSeeds, gl.STATIC_DRAW);

      // Build one lightweight VAO per CAD part type (69 total)
      for (let g = 0; g < cache.groups.length; g++) {
        const grp = cache.groups[g];
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);

        // location 0: normalized uint16 vertex positions
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 6, 0);

        // locations 1..4: per-instance mat4 transform
        gl.bindBuffer(gl.ARRAY_BUFFER, matBuf);
        const matByteOff = grp.baseOffset * 64;
        for (let col = 0; col < 4; col++) {
          const loc = 1 + col;
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 64, matByteOff + col * 16);
          gl.vertexAttribDivisor(loc, 1);
        }

        // location 5: dynamic per-instance shift
        gl.bindBuffer(gl.ARRAY_BUFFER, shiftBuf);
        gl.enableVertexAttribArray(5);
        gl.vertexAttribPointer(5, 3, gl.FLOAT, false, 12, grp.baseOffset * 12);
        gl.vertexAttribDivisor(5, 1);

        // location 6: per-instance pivot + deterministic seed
        gl.bindBuffer(gl.ARRAY_BUFFER, pivotBuf);
        gl.enableVertexAttribArray(6);
        gl.vertexAttribPointer(6, 4, gl.FLOAT, false, 16, grp.baseOffset * 16);
        gl.vertexAttribDivisor(6, 1);

        gl.bindVertexArray(null);
        grp.vao = vao;
      }

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);

      ready = true;
      replayBtn.disabled = resetCamBtn.disabled = false;
      targetP = readScrollProgress();
      curP = targetP;
      applyCanvasSize();
      renderFrame();
      enableCapture();
      if (autoBlast) scheduleLoop();
    })
    .catch((err) => {
      console.warn('Using static RK-60 preview', err);
      showFallback();
    });
}
