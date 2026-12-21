// Live 12-joint angle trace, synced to the RK-60 3D digital twin.
//
// The full gait cycle is drawn once into an offscreen canvas per mode. Each
// animation frame only blits that cached bitmap and draws a playhead line,
// so the chart adds almost no per-frame cost.

import { t } from './i18n.js';

export const LEG_ORDER = ['FL', 'FR', 'RL', 'RR'];

// One colour per leg, with J1/J2/J3 sharing the hue but differing in opacity.
const LEG_COLORS = {
  FL: [94, 214, 178],
  FR: [96, 176, 240],
  RL: [224, 155, 67],
  RR: [214, 122, 148],
};

const JOINT_ALPHA = [1, 0.62, 0.34];
const PAD = { top: 12, right: 8, bottom: 16, left: 30 };

export function createJointChart(canvas, legendEl, onResize) {
  if (!canvas) return null;

  const ctx = canvas.getContext('2d');
  const offscreen = document.createElement('canvas');
  const offCtx = offscreen.getContext('2d');

  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let modeData = null;
  let duration = 1;
  let bounds = { min: -180, max: 180 };
  let dirty = true;

  function rgba(leg, jointIdx, extra = 1) {
    const c = LEG_COLORS[leg] || [200, 200, 200];
    return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${(JOINT_ALPHA[jointIdx] ?? 1) * extra})`;
  }

  function buildLegend() {
    if (!legendEl) return;
    legendEl.innerHTML = LEG_ORDER.map(
      (leg) =>
        `<span class="jcl-item"><i style="background:${rgba(leg, 0)}"></i>${leg}</span>`
    ).join('');
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(120, Math.round(rect.width || 260));
    const h = Math.max(90, Math.round(rect.height || 118));
    const nextDpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === cssW && h === cssH && dpr === nextDpr) return;
    dpr = nextDpr;
    cssW = w;
    cssH = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    offscreen.width = canvas.width;
    offscreen.height = canvas.height;
    dirty = true;
    onResize?.();
  }

  function computeBounds(frames) {
    let min = Infinity;
    let max = -Infinity;
    for (const f of frames) {
      for (let i = 0; i < 12; i++) {
        const v = f.q[i];
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: -180, max: 180 };
    const span = Math.max(10, max - min);
    return { min: min - span * 0.08, max: max + span * 0.08 };
  }

  function plotX(timeSec) {
    return PAD.left + (timeSec / duration) * (cssW - PAD.left - PAD.right);
  }

  function plotY(deg) {
    const inner = cssH - PAD.top - PAD.bottom;
    return PAD.top + (1 - (deg - bounds.min) / (bounds.max - bounds.min)) * inner;
  }

  function drawStatic() {
    if (!offCtx || !modeData || !cssW) return;
    offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    offCtx.clearRect(0, 0, cssW, cssH);

    // Subtle grid + zero line
    offCtx.strokeStyle = 'rgba(255,255,255,0.07)';
    offCtx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = PAD.top + (i / 4) * (cssH - PAD.top - PAD.bottom);
      offCtx.beginPath();
      offCtx.moveTo(PAD.left, y);
      offCtx.lineTo(cssW - PAD.right, y);
      offCtx.stroke();
    }
    if (bounds.min < 0 && bounds.max > 0) {
      offCtx.strokeStyle = 'rgba(255,255,255,0.22)';
      offCtx.setLineDash([3, 3]);
      offCtx.beginPath();
      offCtx.moveTo(PAD.left, plotY(0));
      offCtx.lineTo(cssW - PAD.right, plotY(0));
      offCtx.stroke();
      offCtx.setLineDash([]);
    }

    // Axis labels
    offCtx.fillStyle = 'rgba(245,242,235,0.45)';
    offCtx.font = '9px ui-monospace, SFMono-Regular, Menlo, monospace';
    offCtx.textAlign = 'right';
    offCtx.fillText(`${Math.round(bounds.max)}°`, PAD.left - 4, PAD.top + 8);
    offCtx.fillText(`${Math.round(bounds.min)}°`, PAD.left - 4, cssH - PAD.bottom);
    offCtx.textAlign = 'center';
    offCtx.fillText('0s', PAD.left, cssH - 4);
    offCtx.fillText(`${duration.toFixed(1)}s`, cssW - PAD.right, cssH - 4);

    const frames = modeData.frames || [];
    // 12 traces: 4 legs x 3 joints
    for (let legIdx = 0; legIdx < 4; legIdx++) {
      const leg = LEG_ORDER[legIdx];
      for (let j = 0; j < 3; j++) {
        offCtx.beginPath();
        for (let k = 0; k < frames.length; k++) {
          const f = frames[k];
          const v = f.q[legIdx * 3 + j];
          const x = plotX(f.t);
          const y = plotY(v);
          if (k === 0) offCtx.moveTo(x, y);
          else offCtx.lineTo(x, y);
        }
        offCtx.strokeStyle = rgba(leg, j, 0.9);
        offCtx.lineWidth = j === 0 ? 1.6 : 1.1;
        offCtx.stroke();
      }
    }
    dirty = false;
  }

  function setMode(nextMode) {
    modeData = nextMode;
    duration = nextMode?.duration || 1;
    bounds = computeBounds(nextMode?.frames || []);
    dirty = true;
  }

  function render(playTimeSec, frame, opts = {}) {
    if (!ctx || !cssW) return;
    if (dirty) drawStatic();

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(offscreen, 0, 0);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const x = plotX(Math.max(0, Math.min(duration, playTimeSec)));

    // Playhead
    ctx.strokeStyle = 'rgba(245,242,235,0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, PAD.top);
    ctx.lineTo(x, cssH - PAD.bottom);
    ctx.stroke();

    // Current value dots for the primary joint of each leg
    if (frame && frame.q) {
      for (let legIdx = 0; legIdx < 4; legIdx++) {
        const leg = LEG_ORDER[legIdx];
        ctx.fillStyle = rgba(leg, 0);
        ctx.beginPath();
        ctx.arc(x, plotY(frame.q[legIdx * 3]), 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Wall-mode marker: the switch to 90deg is a distinct visual event
    if (opts.wallFactor > 0.5) {
      ctx.fillStyle = 'rgba(224,155,67,0.9)';
      ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(t('rk60.chartWall', '90° WALL'), Math.min(x + 5, cssW - 62), PAD.top + 9);
    }
  }

  function refreshLang() {
    // Static chart has no translated strings; legend is language-neutral.
    buildLegend();
  }

  const ro =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          resize();
        })
      : null;
  if (ro) ro.observe(canvas);
  window.addEventListener('resize', resize);
  window.addEventListener('portfolio:langchange', refreshLang);

  buildLegend();
  resize();

  return { setMode, render, resize, refreshLang };
}
