// RK-60 Wall-Climbing Quadruped Digital Twin & Benchmarks Explorer
// Zero-dependency ES Module using exact Z-X-X FK matching V5_ROS2_flat_gait/planner/revolute_leg.py

import {
  OrbitCamera,
  Scene3D,
  drawGrid,
  v3Add,
  v3Sub,
  v3Scale,
  v3Norm,
  rx,
  rz,
  mulMat3,
  mulMat3Vec3,
} from './engine3d.js';
import { t } from './i18n.js';
import { createRenderGate } from './render-loop.js';
import { createJointChart } from './joint-chart.js';

const DEG = Math.PI / 180;
const LEG_ORDER = ['FL', 'FR', 'RL', 'RR'];
const SPEEDS = [0.5, 1, 2];

function applyPivot(R, p, x) {
  return v3Add(mulMat3Vec3(R, v3Sub(x, p)), p);
}

// Exact Z-X-X RK-60 Forward Kinematics for one leg in body frame, then world frame
function solveLegFK(meta, legName, q0Deg, q1Deg, q2Deg, bodyPose) {
  const L = meta.legs[legName];
  const hip = L.hip;
  const ankle = L.ankle;
  const sole = L.sole;
  const shoulder = [hip[0], hip[1], hip[2] + meta.shoulderOffsetZ];
  const ball = [sole[0], sole[1], sole[2] + meta.ballAboveSole];

  const q0 = q0Deg * DEG;
  const q1 = q1Deg * DEG;
  const q2 = q2Deg * DEG;

  const Rz0 = rz(q0);
  const Rx1 = rx(q1);
  const Rx2 = rx(q2);

  // M_yaw: rotate Z by q0 pivoted at hip
  // M_upper: M_yaw then rotate X by q1 pivoted at shoulder (local kinematic chain)
  // M_foot: M_upper then rotate X by q2 pivoted at ankle
  const pHipLoc = hip;
  const pShoulderLoc = applyPivot(Rz0, hip, shoulder);
  const pAnkleLoc = applyPivot(Rz0, hip, applyPivot(Rx1, shoulder, ankle));
  const pBallLoc = applyPivot(Rz0, hip, applyPivot(Rx1, shoulder, applyPivot(Rx2, ankle, ball)));
  const pSoleLoc = applyPivot(Rz0, hip, applyPivot(Rx1, shoulder, applyPivot(Rx2, ankle, sole)));

  // Joint axis directions in body frame (for orienting cylindrical WHJ60 hubs & foot sole)
  const hipAxisLoc = [0, 0, 1];
  const shAxisLoc = mulMat3Vec3(Rz0, [1, 0, 0]);
  const ankAxisLoc = shAxisLoc;
  const footRotLoc = mulMat3(Rz0, mulMat3(Rx1, Rx2));
  const soleNormalLoc = mulMat3Vec3(footRotLoc, [0, 0, 1]);

  // Body-to-world transform: world = Rz(byaw) * local + [bx, by, bz]
  const [bx, by, bz, byawDeg] = bodyPose;
  const Rb = rz(byawDeg * DEG);
  const bPos = [bx, by, bz];
  const toWorld = (p) => v3Add(mulMat3Vec3(Rb, p), bPos);
  const rotWorld = (v) => mulMat3Vec3(Rb, v);

  return {
    hip: toWorld(pHipLoc),
    shoulder: toWorld(pShoulderLoc),
    ankle: toWorld(pAnkleLoc),
    ball: toWorld(pBallLoc),
    sole: toWorld(pSoleLoc),
    hipAxis: rotWorld(hipAxisLoc),
    shAxis: rotWorld(shAxisLoc),
    ankAxis: rotWorld(ankAxisLoc),
    soleNormal: rotWorld(soleNormalLoc),
  };
}

function sampleModeFrame(modeData, timeSec) {
  const frames = modeData.frames;
  if (!frames || frames.length === 0) return null;
  if (frames.length === 1 || timeSec <= frames[0].t) return frames[0];
  const last = frames[frames.length - 1];
  if (timeSec >= last.t) return last;

  // Binary search for surrounding keyframes
  let lo = 0;
  let hi = frames.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= timeSec) lo = mid;
    else hi = mid;
  }

  const f0 = frames[lo];
  const f1 = frames[hi];
  const span = Math.max(1e-6, f1.t - f0.t);
  const alpha = Math.max(0, Math.min(1, (timeSec - f0.t) / span));

  const b = [
    f0.b[0] + (f1.b[0] - f0.b[0]) * alpha,
    f0.b[1] + (f1.b[1] - f0.b[1]) * alpha,
    f0.b[2] + (f1.b[2] - f0.b[2]) * alpha,
    f0.b[3] + (f1.b[3] - f0.b[3]) * alpha,
  ];
  const q = new Array(12);
  for (let i = 0; i < 12; i++) {
    q[i] = f0.q[i] + (f1.q[i] - f0.q[i]) * alpha;
  }

  return {
    t: timeSec,
    p: f0.p,
    b,
    q,
    s: f0.s,
  };
}

function ensureBenchmarkStyles() {
  if (document.getElementById('rk60-bench-inline-styles')) return;
  const style = document.createElement('style');
  style.id = 'rk60-bench-inline-styles';
  style.textContent = `
    .rk60-tel-tbl { width: 100%; border-collapse: collapse; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.45; }
    .rk60-tel-tbl th { text-align: right; font-weight: 600; opacity: 0.65; padding: 3px 6px; border-bottom: 1px solid rgba(215,176,122,0.2); font-size: 10px; letter-spacing: .06em; text-transform: uppercase; }
    .rk60-tel-tbl th:first-child, .rk60-tel-tbl td:first-child { text-align: left; }
    .rk60-tel-tbl td { text-align: right; padding: 4px 6px; border-bottom: 1px solid rgba(215,176,122,0.08); font-variant-numeric: tabular-nums; }
    .rk60-tel-tbl tr:last-child td { border-bottom: 0; }
    .rk60-tel-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; margin-right: 6px; vertical-align: middle; }

    .rk60-b-wrap { display: flex; flex-direction: column; gap: 16px; }
    .rk60-b-chips { display: flex; flex-wrap: wrap; gap: 8px; }
    .rk60-b-chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 999px; font-size: 11.5px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background: rgba(46, 166, 122, 0.12); border: 1px solid rgba(46, 166, 122, 0.32); color: inherit; }
    .rk60-b-chip strong { color: #2ea67a; font-weight: 700; }
    .rk60-b-chip.gold { background: rgba(196, 132, 58, 0.12); border-color: rgba(196, 132, 58, 0.35); }
    .rk60-b-chip.gold strong { color: #c4843a; }

    .rk60-b-grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
    .rk60-b-card { padding: 14px 16px; border-radius: 12px; background: rgba(28, 20, 12, 0.045); border: 1px solid rgba(28, 20, 12, 0.12); }
    .rk60-b-card-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 10px; }
    .rk60-b-card-title { font-size: 13px; font-weight: 700; letter-spacing: .01em; }
    .rk60-b-card-sub { font-size: 11px; opacity: 0.72; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }

    .rk60-bar-list { display: flex; flex-direction: column; gap: 10px; }
    .rk60-bar-item { display: flex; flex-direction: column; gap: 4px; }
    .rk60-bar-row-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 12px; }
    .rk60-bar-name { font-weight: 600; }
    .rk60-bar-meta { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; opacity: 0.78; }
    .rk60-bar-pair { display: flex; flex-direction: column; gap: 3px; }
    .rk60-bar-track { position: relative; height: 15px; border-radius: 4px; background: rgba(28, 20, 12, 0.08); overflow: hidden; display: flex; align-items: center; }
    .rk60-bar-fill { height: 100%; border-radius: 4px; transition: width 0.35s cubic-bezier(.22,.8,.36,1); }
    .rk60-bar-fill.direct { background: linear-gradient(90deg, #8a7d6b, #a89984); }
    .rk60-bar-fill.infeasible { background: repeating-linear-gradient(45deg, rgba(196,69,54,0.28), rgba(196,69,54,0.28) 5px, rgba(196,69,54,0.12) 5px, rgba(196,69,54,0.12) 10px); width: 100% !important; }
    .rk60-bar-fill.vepm { background: linear-gradient(90deg, #258d66, #2ea67a); }
    .rk60-bar-fill.gold { background: linear-gradient(90deg, #b8742a, #e2a95b); }
    .rk60-bar-fill.warn { background: linear-gradient(90deg, #c44536, #e07a5f); }
    .rk60-bar-lbl { position: absolute; left: 7px; font-size: 10px; font-weight: 600; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,0.45); white-space: nowrap; }
    .rk60-bar-lbl.dark { color: #9a2f24; text-shadow: none; }
    .rk60-bar-lbl.right { left: auto; right: 7px; color: inherit; text-shadow: none; opacity: 0.85; }

    .rk60-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr)); gap: 10px; }
    .rk60-kpi { padding: 10px 12px; border-radius: 10px; background: rgba(28, 20, 12, 0.04); border: 1px solid rgba(28, 20, 12, 0.11); }
    .rk60-kpi-val { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 17px; font-weight: 700; color: #2ea67a; line-height: 1.2; }
    .rk60-kpi-val.gold { color: #c4843a; }
    .rk60-kpi-lbl { font-size: 11px; opacity: 0.72; margin-top: 3px; line-height: 1.3; }

    .rk60-ood-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 12px; }
    .rk60-ood-card { padding: 13px 14px; border-radius: 12px; background: rgba(28, 20, 12, 0.04); border: 1px solid rgba(28, 20, 12, 0.12); display: flex; flex-direction: column; gap: 9px; }
    .rk60-ood-card.best { background: rgba(46, 166, 122, 0.08); border-color: rgba(46, 166, 122, 0.42); }
    .rk60-ood-name { display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 13.5px; }
    .rk60-ood-badge { font-size: 10px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; padding: 2px 7px; border-radius: 999px; background: rgba(46, 166, 122, 0.18); color: #1e7c59; font-weight: 700; }
    .rk60-ood-metric { display: flex; flex-direction: column; gap: 3px; }
    .rk60-ood-mrow { display: flex; justify-content: space-between; font-size: 11.5px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .rk60-ood-bar { height: 7px; border-radius: 99px; background: rgba(28, 20, 12, 0.09); overflow: hidden; }
    .rk60-ood-bar > span { display: block; height: 100%; border-radius: 99px; transition: width 0.3s ease; }
  `;
  document.head.appendChild(style);
}

const unavailable = () => t('rk60.unavailable', 'Unavailable');
const rowsOf = (value) => Array.isArray(value) ? value.filter(Boolean) : [];
const metric = (value, digits = 0, unit = '') =>
  Number.isFinite(value) ? value.toFixed(digits) + unit : unavailable();
const scientific = (value) => Number.isFinite(value) ? value.toExponential(2) : unavailable();
const missingRow = (label) => `<div class="rk60-bar-item">${label ? label + ' · ' : ''}${unavailable()}</div>`;

function renderVepmBenchmarks(container, vepm) {
  if (!container) return;
  if (!vepm) {
    container.textContent = unavailable();
    return;
  }
  const sc = vepm.solver_checks || {};
  const e4Cases = rowsOf(vepm.e4_stepping).filter((c) =>
    ['side_reach_mid', 'side_reach_far', 'holdout_diag_1', 'holdout_diag_2'].includes(c.case)
  );
  const maxLambda = 0.85;
  const e3List = rowsOf(vepm.e3_tool);
  const maxErrMm = 70;
  const errorRange = (field) => {
    const values = e3List.map((row) => row[field]);
    if (!values.length || !values.every(Number.isFinite)) return unavailable();
    return `${Math.min(...values).toFixed(2)}–${Math.max(...values).toFixed(2)} mm`;
  };

  const e4Html = e4Cases
    .map((c) => {
      if (typeof c.direct_feasible !== 'boolean' || !Number.isFinite(c.vepm_lambda) ||
          (c.direct_feasible && !Number.isFinite(c.direct_lambda))) return missingRow(c.label);
      const shiftX = metric(c.vepm_shift_mm?.[0], 0, ' mm');
      const directW = c.direct_feasible ? Math.min(100, (c.direct_lambda / maxLambda) * 100) : 100;
      const vepmW = Math.min(100, (c.vepm_lambda / maxLambda) * 100);
      return `
        <div class="rk60-bar-item">
          <div class="rk60-bar-row-top">
            <span class="rk60-bar-name">${c.label || unavailable()}</span>
            <span class="rk60-bar-meta">${shiftX} ${t('rk60.vepmShift', 'shift')} · ${metric(c.vepm_extra_time_s, 2, 's')}</span>
          </div>
          <div class="rk60-bar-pair">
            <div class="rk60-bar-track">
              <div class="rk60-bar-fill ${c.direct_feasible ? 'direct' : 'infeasible'}" style="width:${directW.toFixed(1)}%"></div>
              <span class="rk60-bar-lbl ${c.direct_feasible ? '' : 'dark'}">${t('rk60.vepmDirect', 'Direct')}: ${c.direct_feasible ? c.direct_lambda.toFixed(3) : t('rk60.vepmInfeasible', 'Infeasible')}</span>
            </div>
            <div class="rk60-bar-track">
              <div class="rk60-bar-fill vepm" style="width:${vepmW.toFixed(1)}%"></div>
              <span class="rk60-bar-lbl">VEPM λ*: ${c.vepm_lambda.toFixed(3)}</span>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  const e3Html = e3List
    .map((item) => {
      if (![item.nominal_pos_err_mm, item.vepm_pos_err_mm,
            item.nominal_ang_err_deg, item.vepm_ang_err_deg].every(Number.isFinite)) {
        return missingRow(item.target);
      }
      const nomW = Math.min(100, (item.nominal_pos_err_mm / maxErrMm) * 100);
      const vepmW = Math.max(4, Math.min(100, (item.vepm_pos_err_mm / maxErrMm) * 100));
      return `
        <div class="rk60-bar-item">
          <div class="rk60-bar-row-top">
            <span class="rk60-bar-name">${item.target || unavailable()}</span>
            <span class="rk60-bar-meta">${item.nominal_ang_err_deg.toFixed(1)}° → ${item.vepm_ang_err_deg.toFixed(2)}°</span>
          </div>
          <div class="rk60-bar-pair">
            <div class="rk60-bar-track">
              <div class="rk60-bar-fill direct" style="width:${nomW.toFixed(1)}%"></div>
              <span class="rk60-bar-lbl">${t('rk60.vepmNominal', 'Nominal')}: ${item.nominal_pos_err_mm.toFixed(2)} mm</span>
            </div>
            <div class="rk60-bar-track">
              <div class="rk60-bar-fill vepm" style="width:${vepmW.toFixed(1)}%"></div>
              <span class="rk60-bar-lbl right">VEPM: <strong>${item.vepm_pos_err_mm.toFixed(2)} mm</strong></span>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="rk60-b-wrap">
      <div class="rk60-b-chips">
        <span class="rk60-b-chip">Jacobian FD: <strong>${scientific(sc.max_jacobian_fd_error)}</strong></span>
        <span class="rk60-b-chip">${t('rk60.vepmDuality', 'Duality')}: <strong>${metric(sc.max_duality_error, 1)}</strong></span>
        <span class="rk60-b-chip">${t('rk60.vepmStiffness', 'Stiffness Res')}: <strong>${scientific(sc.max_stiffness_residual)}</strong></span>
        <span class="rk60-b-chip gold"><strong>${metric(sc.num_nullspace_cases)}</strong> ${t('rk60.vepmNullspace', 'Nullspace QPs')}</span>
      </div>
      <div class="rk60-b-grid2">
        <div class="rk60-b-card">
          <div class="rk60-b-card-head">
            <span class="rk60-b-card-title">${t('rk60.vepmE4Title', 'E4 · Locked-Arm Step Recovery (Margin λ*)')}</span>
            <span class="rk60-b-card-sub">${t('rk60.vepmE4Sub', 'Direct vs VEPM Shift')}</span>
          </div>
          <div class="rk60-bar-list">${e4Html || unavailable()}</div>
        </div>
        <div class="rk60-b-card">
          <div class="rk60-b-card-head">
            <span class="rk60-b-card-title">${t('rk60.vepmE3Title', 'E3 · Wall Tool Positioning Error (T1–T4)')}</span>
            <span class="rk60-b-card-sub">${errorRange('nominal_pos_err_mm')} → ${errorRange('vepm_pos_err_mm')}</span>
          </div>
          <div class="rk60-bar-list">${e3Html || unavailable()}</div>
        </div>
      </div>
    </div>
  `;
}

function renderHw1Benchmarks(container, hw1) {
  if (!container) return;
  if (!hw1) {
    container.textContent = unavailable();
    return;
  }
  const ctrls = rowsOf(hw1.controllers);
  const hw = hw1.hardware_readback || {};
  const hardwareSummary = [hw.total_motors, hw.supply_v].every(Number.isFinite)
    ? `${hw.total_motors} @ ${hw.supply_v.toFixed(1)} V`
    : unavailable();

  const barGroup = (title, unit, getter, maxVal, fmt, clsPicker) => {
    const rows = ctrls
      .map((c) => {
        const val = getter(c);
        if (!Number.isFinite(val)) return missingRow(c.name);
        const pct = val <= 0 ? 2 : Math.max(3, Math.min(100, (val / maxVal) * 100));
        const cls = clsPicker(c);
        return `
          <div class="rk60-bar-item">
            <div class="rk60-bar-row-top">
              <span class="rk60-bar-name">${c.name || unavailable()}</span>
              <span class="rk60-bar-meta">${fmt(val)} ${unit}</span>
            </div>
            <div class="rk60-bar-track">
              <div class="rk60-bar-fill ${cls}" style="width:${pct.toFixed(1)}%"></div>
            </div>
          </div>
        `;
      })
      .join('');
    return `
      <div class="rk60-b-card">
        <div class="rk60-b-card-head">
          <span class="rk60-b-card-title">${title}</span>
          <span class="rk60-b-card-sub">${t('rk60.lowerBetter', 'Lower is better')}</span>
        </div>
        <div class="rk60-bar-list">${rows || unavailable()}</div>
      </div>
    `;
  };

  const clsFor = (c) =>
    c.key === 'quintic_pd_ff' ? 'vepm' : c.key === 'linear_ramp_pd' ? 'gold' : 'warn';

  container.innerHTML = `
    <div class="rk60-b-wrap">
      <div class="rk60-b-grid2">
        ${barGroup(t('rk60.hw1Rms', 'RMS Tracking Error'), '°', (c) => c.rms_deg, 9.5, (v) => (v < 0.5 ? v.toFixed(3) : v.toFixed(2)), clsFor)}
        ${barGroup(t('rk60.hw1Torque', 'Peak Joint Torque'), 'N·m', (c) => c.peak_torque_nm, 62, (v) => v.toFixed(2), clsFor)}
        ${barGroup(t('rk60.hw1Viol', 'Safety Guard Violations'), t('rk60.hw1Events', 'events'), (c) => c.violations, 30, (v) => String(v), clsFor)}
      </div>
      <div class="rk60-kpis">
        <div class="rk60-kpi">
          <div class="rk60-kpi-val">${metric(hw1.sync_max_diff_deg, 4, '°')}</div>
          <div class="rk60-kpi-lbl">${t('rk60.hw1Sync', '4-Leg Sync Max Diff')}</div>
        </div>
        <div class="rk60-kpi">
          <div class="rk60-kpi-val">${metric(hw1.fault_halt_ms, 1, ' ms')}</div>
          <div class="rk60-kpi-lbl">${t('rk60.hw1Halt', 'CAN Fault-Halt Latency')}</div>
        </div>
        <div class="rk60-kpi">
          <div class="rk60-kpi-val gold">${metric(hw1.clamp_from_deg, 1, '°')} → ${metric(hw1.clamp_to_deg, 1, '°')}</div>
          <div class="rk60-kpi-lbl">${t('rk60.hw1Clamp', 'Hard-Stop Angle Clamp')}</div>
        </div>
        <div class="rk60-kpi">
          <div class="rk60-kpi-val">${hardwareSummary}</div>
          <div class="rk60-kpi-lbl">${t('rk60.hw1Bus', 'WHJ60 motors')} · ${metric(hw.errors_count)} ${t('rk60.hw1Errors', 'Errors')}</div>
        </div>
      </div>
    </div>
  `;
}

function renderHw2Benchmarks(container, hw2, levelIndex, valueLabelEl) {
  if (!container) return;
  const noiseMm = hw2?.ood_levels_mm?.[levelIndex];
  if (!Number.isFinite(noiseMm)) {
    if (valueLabelEl) valueLabelEl.textContent = unavailable();
    container.textContent = unavailable();
    return;
  }
  if (valueLabelEl) valueLabelEl.textContent = `${noiseMm} mm`;

  const policies = ['BC-MLP', 'DAgger', 'ACT-Lite'];
  const nominal = rowsOf(hw2.nominal);
  const inference = (name) => metric(nominal.find((p) => p.name === name)?.inference_ms, 2, ' ms');
  // Match by perturbation so an omitted row cannot silently shift the remaining results.
  const result = (name) => rowsOf(hw2.ood?.[name]).find((row) => row.noise_mm === noiseMm);

  const cardsHtml = policies
    .map((name) => {
      const row = result(name);
      if (!row || ![row.success_pct, row.mean_err_mm, row.p95_err_mm, row.collision_pct].every(Number.isFinite)) {
        return `<div class="rk60-ood-card">${missingRow(name)}</div>`;
      }
      const isAct = name === 'ACT-Lite';
      const succ = row.success_pct;
      const meanErr = row.mean_err_mm;
      const p95Err = row.p95_err_mm;
      const coll = row.collision_pct;

      const meanPct = Math.min(100, (meanErr / 14) * 100);
      const p95Pct = Math.min(100, (Math.min(p95Err, 60) / 60) * 100);
      const collPct = coll > 0 ? Math.max(12, Math.min(100, (coll / 6) * 100)) : 0;

      const barColor = isAct ? '#2ea67a' : name === 'DAgger' ? '#c4843a' : '#8a7d6b';
      const errColor = isAct ? '#2ea67a' : meanErr > 7 ? '#c44536' : '#c4843a';

      return `
        <div class="rk60-ood-card ${isAct ? 'best' : ''}">
          <div class="rk60-ood-name">
            <span>${name}</span>
              <span class="${isAct ? 'rk60-ood-badge' : 'rk60-b-card-sub'}">${inference(name)}</span>
          </div>
          <div class="rk60-ood-metric">
            <div class="rk60-ood-mrow"><span>${t('rk60.hw2Succ', 'Success Rate')}</span><strong>${succ.toFixed(1)}%</strong></div>
            <div class="rk60-ood-bar"><span style="width:${succ.toFixed(1)}%;background:${barColor}"></span></div>
          </div>
          <div class="rk60-ood-metric">
            <div class="rk60-ood-mrow"><span>${t('rk60.hw2MeanErr', 'Mean Landing Err')}</span><strong>${meanErr.toFixed(2)} mm</strong></div>
            <div class="rk60-ood-bar"><span style="width:${meanPct.toFixed(1)}%;background:${errColor}"></span></div>
          </div>
          <div class="rk60-ood-metric">
            <div class="rk60-ood-mrow"><span>${t('rk60.hw2P95Err', 'p95 Landing Err')}</span><strong>${p95Err.toFixed(2)} mm</strong></div>
            <div class="rk60-ood-bar"><span style="width:${p95Pct.toFixed(1)}%;background:${p95Err > 20 ? '#c44536' : barColor}"></span></div>
          </div>
          <div class="rk60-ood-metric">
            <div class="rk60-ood-mrow"><span>${t('rk60.hw2Coll', 'Collision Rate')}</span><strong style="color:${coll === 0 ? '#2ea67a' : '#c44536'}">${coll.toFixed(1)}%</strong></div>
            <div class="rk60-ood-bar"><span style="width:${collPct.toFixed(1)}%;background:#c44536"></span></div>
          </div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="rk60-b-wrap">
      <div class="rk60-b-chips">
        <span class="rk60-b-chip">ACT-Lite · ${t('rk60.hw2Coll', 'Collision Rate')}: <strong>${metric(result('ACT-Lite')?.collision_pct, 1, '%')}</strong></span>
        <span class="rk60-b-chip">${t('rk60.hw2CpuInf', 'CPU Inference')}: <strong>${inference('ACT-Lite')}</strong></span>
        <span class="rk60-b-chip gold">${t('rk60.hw2Dataset', 'Dataset')}: <strong>${metric(hw2.num_expert_demos)}</strong> ${t('rk60.hw2Demos', 'Demos')} · <strong>${metric(hw2.num_test_episodes)}</strong> ${t('rk60.hw2TestEps', 'Test Eps')}</span>
        <span class="rk60-b-chip gold">${t('rk60.hw2Perturb', 'Perturbation')}: <strong>±${noiseMm} mm</strong></span>
      </div>
      <div class="rk60-ood-grid">${cardsHtml}</div>
    </div>
  `;
}

async function loadDataset(path) {
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn('[rk60-twin] Dataset unavailable:', path, err);
    return null;
  }
}

export async function initRk60Workbench() {
  ensureBenchmarkStyles();
  await Promise.all([
    loadDataset('./data/rk60-gait.json').then(initPlayback),
    loadDataset('./data/rk60-benchmarks.json').then(initBenchmarks),
  ]);
}

function initBenchmarks(benchmarks) {
  const benchTabs = Array.from(document.querySelectorAll('.bench-tab[data-bench]'));
  const benchPanels = Array.from(document.querySelectorAll('.bench-panel[data-bench-panel]'));
  const usesHiddenAttr = benchPanels.some((p) => p.hasAttribute('hidden'));

  const activateBench = (key) => {
    benchTabs.forEach((tab) => {
      const on = tab.dataset.bench === key;
      tab.classList.toggle('active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    benchPanels.forEach((panel) => {
      const on = panel.dataset.benchPanel === key;
      panel.classList.toggle('active', on);
      if (usesHiddenAttr) panel.hidden = !on;
    });
  };

  benchTabs.forEach((tab) => {
    tab.addEventListener('click', () => activateBench(tab.dataset.bench));
  });

  const hw2ChartEl = document.getElementById('hw2Chart');
  const oodSlider = document.getElementById('hw2OodSlider');
  const oodValueEl = document.getElementById('hw2OodValue');
  const levels = benchmarks?.hw2?.ood_levels_mm;
  if (oodSlider) {
    oodSlider.disabled = !Array.isArray(levels) || !levels.length;
    if (!oodSlider.disabled) oodSlider.max = String(levels.length - 1);
  }

  const renderAllBenchmarks = () => {
    // The overview and the drawer must agree, even when a dataset is incomplete.
    const act = rowsOf(benchmarks?.hw2?.nominal).find((row) => row.name === 'ACT-Lite');
    const headlineValues = {
      m2v: metric(benchmarks?.hw1?.sync_max_diff_deg, 4, '°'),
      m3v: metric(benchmarks?.hw1?.fault_halt_ms, 0, ' ms'),
      m4v: [act?.success_pct, act?.collision_pct].every(Number.isFinite)
        ? `${act.success_pct}% / ${act.collision_pct}%` : unavailable(),
    };
    for (const [key, value] of Object.entries(headlineValues)) {
      const el = document.querySelector(`[data-i18n="rk60.${key}"]`);
      if (el) el.textContent = value;
    }
    renderVepmBenchmarks(document.getElementById('vepmChart'), benchmarks?.vepm);
    renderHw1Benchmarks(document.getElementById('hw1Chart'), benchmarks?.hw1);
    const oodIdx = oodSlider ? Number(oodSlider.value) || 0 : 0;
    renderHw2Benchmarks(hw2ChartEl, benchmarks?.hw2, oodIdx, oodValueEl);
  };

  renderAllBenchmarks();

  if (oodSlider) {
    oodSlider.addEventListener('input', () => {
      renderHw2Benchmarks(hw2ChartEl, benchmarks?.hw2, Number(oodSlider.value) || 0, oodValueEl);
    });
  }

  window.addEventListener('portfolio:langchange', renderAllBenchmarks);
}

function validGait(gait) {
  const vector = (v, length) => Array.isArray(v) && v.length === length && v.every(Number.isFinite);
  const meta = gait?.meta;
  if (meta?.angleUnit !== 'deg' || !Number.isFinite(meta.shoulderOffsetZ) ||
      !Number.isFinite(meta.ballAboveSole)) return false;
  if (!LEG_ORDER.every((leg) => ['hip', 'ankle', 'sole'].every((k) => vector(meta.legs?.[leg]?.[k], 3)))) {
    return false;
  }
  return ['Q', 'W', 'E', 'A', 'S', 'D'].every((key) => {
    const mode = gait.modes?.[key];
    return Number.isFinite(mode?.duration) && mode.duration > 0 &&
      Array.isArray(mode.frames) && mode.frames.length > 0 &&
      mode.frames.every((f, i, frames) => Number.isFinite(f?.t) && (!i || f.t >= frames[i - 1].t) &&
        typeof f.p === 'string' && vector(f.q, 12) && vector(f.b, 4) &&
        vector(f.s, 4) && f.s.every((s) => s === 0 || s === 1));
  });
}

function initPlayback(gait) {
  const canvas = document.getElementById('rk60Canvas');
  if (!canvas) return;
  if (!validGait(gait)) {
    const workbench = canvas.closest('.stage-grid');
    if (workbench) {
      const message = document.createElement('p');
      message.className = 'hud-chip';
      message.dataset.i18n = 'rk60.unavailable';
      message.textContent = unavailable();
      workbench.replaceChildren(message);
    }
    return;
  }

  const cam = new OrbitCamera({
    theta: -0.82,
    phi: 0.48,
    dist: 1.62,
    target: [0, 0, 0.22],
    fov: 40,
    minDist: 0.8,
    maxDist: 3.4,
  });
  cam.attach(canvas);

  // On narrow screens the plot and table sit a full viewport below the robot.
  // Keep one clock for the workbench but skip projection when the robot is hidden.
  const renderGate = createRenderGate({
    target: canvas.closest('.stage-grid') || canvas,
    fpsCap: window.innerWidth < 768 ? 30 : 0,
  });
  const scene = new Scene3D(canvas, { onResize: renderGate.wake });
  const chartCanvas = document.getElementById('rk60JointChart');
  let stageVisible = true;
  let chartVisible = true;
  let readoutDirty = true;
  function refreshReadout() {
    readoutDirty = true;
    renderGate.wake();
  }
  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === canvas) stageVisible = entry.isIntersecting;
        if (entry.target === chartCanvas) chartVisible = entry.isIntersecting;
      }
      refreshReadout();
    });
    visibility.observe(canvas);
    if (chartCanvas) visibility.observe(chartCanvas);
  }

  // OrbitCamera updates its targets on input. Wake a paused view to ease to them.
  canvas.addEventListener('pointermove', () => {
    if (cam.isDragging) renderGate.wake();
  });
  canvas.addEventListener('wheel', (event) => {
    if (event.ctrlKey || event.shiftKey) renderGate.wake();
  }, { passive: true });
  canvas.addEventListener('dblclick', renderGate.wake);

  // Playback & visual state
  let activeCmd = 'W';
  let playTime = 0;
  let isPlaying = !renderGate.isStatic();
  let speedIdx = 1; // 1x default
  let wallTarget = 0; // 0 = floor, Math.PI/2 = vertical 90 deg steel wall
  let wallAngle = 0;
  let camPreset = 'iso';

  // DOM bindings
  const cmdBtns = Array.from(document.querySelectorAll('.rk60-cmd-btn[data-cmd]'));
  const camBtns = Array.from(document.querySelectorAll('.rk60-cam-btn[data-cam]'));
  const playBtn = document.getElementById('rk60PlayBtn');
  const speedBtn = document.getElementById('rk60SpeedBtn');
  const scrubEl = document.getElementById('rk60Scrub');
  const wallToggleBtn = document.getElementById('rk60WallToggle');

  const phaseEl = document.getElementById('rk60Phase');
  const timeEl = document.getElementById('rk60Time');
  const interlockEl = document.getElementById('rk60Interlock');
  const telemetryEl = document.getElementById('rk60Telemetry');
  const jointChart = createJointChart(
    chartCanvas,
    document.getElementById('rk60JointLegend'),
    refreshReadout
  );
  if (jointChart) jointChart.setMode(gait.modes[activeCmd]);
  const magPills = {};
  document.querySelectorAll('.mag-pill[data-leg]').forEach((el) => {
    magPills[el.dataset.leg] = el;
  });

  // Pre-build telemetry table DOM once for zero-thrash live updates
  const telCells = {};
  let telThLeg = null;
  let telThYaw = null;
  if (telemetryEl) {
    telemetryEl.innerHTML = `
      <table class="rk60-tel-tbl">
        <thead>
          <tr><th data-tel-th="leg">${t('rk60.thLeg', 'Leg')}</th><th data-tel-th="yaw">${t('rk60.thYaw', 'Yaw')}</th><th>J1</th><th>J2</th></tr>
        </thead>
        <tbody>
          ${LEG_ORDER.map(
            (leg) => `
            <tr>
              <td><span class="rk60-tel-dot" data-tel-dot="${leg}"></span>${leg}</td>
              <td data-tel="${leg}-0">—</td>
              <td data-tel="${leg}-1">—</td>
              <td data-tel="${leg}-2">—</td>
            </tr>`
          ).join('')}
        </tbody>
      </table>
    `;
    telThLeg = telemetryEl.querySelector('[data-tel-th="leg"]');
    telThYaw = telemetryEl.querySelector('[data-tel-th="yaw"]');
    LEG_ORDER.forEach((leg) => {
      telCells[leg] = {
        dot: telemetryEl.querySelector(`[data-tel-dot="${leg}"]`),
        q0: telemetryEl.querySelector(`[data-tel="${leg}-0"]`),
        q1: telemetryEl.querySelector(`[data-tel="${leg}-1"]`),
        q2: telemetryEl.querySelector(`[data-tel="${leg}-2"]`),
      };
    });
  }

  const getCamPresetParams = (presetName, isWall) => {
    if (isWall) {
      if (presetName === 'side') return { theta: 0.08, phi: 0.12, dist: 1.68 };
      if (presetName === 'top') return { theta: -Math.PI / 2, phi: 0.04, dist: 1.72 };
      return { theta: -0.92, phi: 0.34, dist: 1.66 }; // iso facing steel wall
    }
    if (presetName === 'side') return { theta: 0.0, phi: 0.16, dist: 1.68 };
    if (presetName === 'top') return { theta: -Math.PI / 2, phi: 1.38, dist: 1.68 };
    return { theta: -0.82, phi: 0.48, dist: 1.62 };
  };

  const applyCamPreset = (name) => {
    camPreset = name;
    camBtns.forEach((b) => b.classList.toggle('active', b.dataset.cam === name));
    const p = getCamPresetParams(name, wallTarget > 0.5);
    cam.setPreset(p, false);
    cam.defaultPreset = { ...cam.defaultPreset, ...p };
    renderGate.wake();
  };

  const updatePlayBtnUI = () => {
    if (!playBtn) return;
    playBtn.textContent = isPlaying ? t('rk60.pause', 'Pause') : t('rk60.play', 'Play');
    playBtn.setAttribute('aria-pressed', String(isPlaying));
    playBtn.classList.toggle('active', isPlaying);
  };

  const setMode = (cmd) => {
    if (!gait.modes[cmd]) return;
    activeCmd = cmd;
    playTime = 0;
    cmdBtns.forEach((b) => b.classList.toggle('active', b.dataset.cmd === cmd));
    if (scrubEl) scrubEl.value = '0';
    if (jointChart) jointChart.setMode(gait.modes[cmd]);
    refreshReadout();
  };

  // Wire controls
  cmdBtns.forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.cmd));
  });

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      isPlaying = !isPlaying;
      updatePlayBtnUI();
      renderGate.wake();
    });
    updatePlayBtnUI();
  }

  if (speedBtn) {
    speedBtn.textContent = `${SPEEDS[speedIdx]}×`;
    speedBtn.addEventListener('click', () => {
      speedIdx = (speedIdx + 1) % SPEEDS.length;
      speedBtn.textContent = `${SPEEDS[speedIdx]}×`;
    });
  }

  let isScrubbing = false;
  if (scrubEl) {
    scrubEl.addEventListener('pointerdown', () => {
      isScrubbing = true;
    });
    const finishScrub = () => {
      isScrubbing = false;
      renderGate.wake();
    };
    scrubEl.addEventListener('pointerup', finishScrub);
    scrubEl.addEventListener('pointercancel', finishScrub);
    scrubEl.addEventListener('lostpointercapture', finishScrub);
    scrubEl.addEventListener('input', () => {
      const modeData = gait.modes[activeCmd];
      const dur = modeData.duration || 1;
      playTime = (Number(scrubEl.value) / 100) * dur;
      refreshReadout();
    });
  }

  const syncWallBtn = () => {
    if (!wallToggleBtn) return;
    const isWall = wallTarget > 0.5;
    wallToggleBtn.classList.toggle('active', isWall);
    wallToggleBtn.setAttribute('aria-pressed', isWall ? 'true' : 'false');
    wallToggleBtn.textContent = isWall
      ? t('rk60.wall90', '90° Steel Wall → 0° Floor')
      : t('rk60.wall0', '0° Flat Floor → 90° Wall');
  };

  if (wallToggleBtn) {
    syncWallBtn();
    wallToggleBtn.addEventListener('click', () => {
      wallTarget = wallTarget > 0.5 ? 0 : Math.PI / 2;
      syncWallBtn();
      const p = getCamPresetParams(camPreset, wallTarget > 0.5);
      cam.setPreset(p, false);
      renderGate.wake();
    });
  }

  // Subtle desktop keyboard gait switching (W/S/A/D/Q/E) when pointer is inside #shanghai-port
  const sectionEl = document.getElementById('shanghai-port') || canvas.closest('section');
  let pointerInSection = false;
  if (sectionEl) {
    sectionEl.addEventListener('pointerenter', () => {
      pointerInSection = true;
    });
    sectionEl.addEventListener('pointerleave', () => {
      pointerInSection = false;
    });
  }
  window.addEventListener('keydown', (e) => {
    if (!pointerInSection || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      (e.target && e.target.isContentEditable)
    ) {
      return;
    }
    const cmd = String(e.key || '').toUpperCase();
    if (cmd.length === 1 && gait.modes && gait.modes[cmd]) {
      setMode(cmd);
    }
  });

  camBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyCamPreset(btn.dataset.cam));
  });

  function renderPose(frame, dt, wallFactor) {
    // Wall rotation matrix around X (+PI/2 maps +Y forward -> +Z straight up, +Z normal -> -Y facing viewer)
    const Rwall = rx(wallAngle);
    const toDisplay = (p) => mulMat3Vec3(Rwall, p);
    const rotDisplay = (v) => mulMat3Vec3(Rwall, v);

    // Keep camera smoothly centered on robot torso through floor <-> wall transition
    const [bx, by, bz, byawDeg] = frame.b;
    const torsoFocus = toDisplay([bx, by, bz * 0.68]);
    cam.tTarget[0] = torsoFocus[0];
    cam.tTarget[1] = torsoFocus[1];
    cam.tTarget[2] = torsoFocus[2];
    if (renderGate.isStatic()) cam.setPreset({}, true);
    else cam.update(dt);

    // Clear viewport with deep espresso-charcoal studio gradient
    scene.clear({ bgTop: '#1c1610', bgBot: '#100c08' });

    // Draw floor / vertical steel hull grid
    drawGrid(scene.ctx, cam, {
      width: scene.width,
      height: scene.height,
      extent: 0.9,
      step: 0.15,
      transform: toDisplay,
      wallFactor,
      showTriad: true,
    });

    scene.begin(cam);

    // Subtle gravity vector arrow in 90 deg steel wall mode
    if (wallFactor > 0.25) {
      const gTop = [0.66, -0.26, 0.56];
      const gBot = [0.66, -0.26, 0.24];
      scene.addSeg(gTop, gBot, {
        stroke: `rgba(226, 169, 91, ${(0.55 * wallFactor).toFixed(2)})`,
        lineWidth: 2,
      });
      scene.addDot(gBot, 3.2, {
        fill: `rgba(226, 169, 91, ${(0.7 * wallFactor).toFixed(2)})`,
      });
    }

    // Solve FK for all 4 legs
    const legStates = LEG_ORDER.map((legName, idx) => {
      const q0 = frame.q[idx * 3];
      const q1 = frame.q[idx * 3 + 1];
      const q2 = frame.q[idx * 3 + 2];
      const support = frame.s[idx] === 1;
      const fk = solveLegFK(gait.meta, legName, q0, q1, q2, frame.b);
      return {
        name: legName,
        support,
        hip: toDisplay(fk.hip),
        shoulder: toDisplay(fk.shoulder),
        ankle: toDisplay(fk.ankle),
        ball: toDisplay(fk.ball),
        sole: toDisplay(fk.sole),
        soleRaw: fk.sole,
        hipAxis: rotDisplay(fk.hipAxis),
        shAxis: rotDisplay(fk.shAxis),
        ankAxis: rotDisplay(fk.ankAxis),
        soleNormal: rotDisplay(fk.soleNormal),
      };
    });

    // --- Support Polygon (connecting grounded feet, sorted CCW in robot surface XY) ---
    const grounded = legStates.filter((l) => l.support);
    if (grounded.length >= 3) {
      let cx = 0;
      let cy = 0;
      grounded.forEach((l) => {
        cx += l.soleRaw[0];
        cy += l.soleRaw[1];
      });
      cx /= grounded.length;
      cy /= grounded.length;
      const ordered = [...grounded].sort(
        (a, b) =>
          Math.atan2(a.soleRaw[1] - cy, a.soleRaw[0] - cx) -
          Math.atan2(b.soleRaw[1] - cy, b.soleRaw[0] - cx)
      );
      const polyPts = ordered.map((l) => toDisplay([l.soleRaw[0], l.soleRaw[1], 0.0025]));
      scene.addPoly(polyPts, {
        fill: 'rgba(46, 166, 122, 0.16)',
        stroke: 'rgba(46, 166, 122, 0.78)',
        lineWidth: 1.75,
        depthBias: 0.04,
      });
    }

    // --- Projected Center of Mass dot inside support polygon + plumb line ---
    const comBody = toDisplay([bx, by, bz]);
    const comProj = toDisplay([bx, by, 0.004]);
    scene.addSeg(comBody, comProj, {
      stroke: 'rgba(226, 169, 91, 0.52)',
      lineWidth: 1.25,
      dash: [4, 4],
    });
    scene.addDisc(comProj, rotDisplay([0, 0, 1]), 0.024, {
      fill: 'rgba(226, 169, 91, 0.28)',
      stroke: 'rgba(226, 169, 91, 0.92)',
      lineWidth: 1.4,
      depthBias: 0.02,
    });
    scene.addDot(comProj, 4.2, {
      fill: '#f4c77b',
      stroke: '#14100b',
      lineWidth: 1.2,
      glow: 'rgba(226, 169, 91, 0.85)',
      glowBlur: 10,
      depthBias: -0.01,
    });

    // --- CNC Dark-Anodized Chassis Deck (±0.1325 x ±0.18 m) + Amber Forward Arrow (+Y nose) ---
    const Rb = rz(byawDeg * DEG);
    const RbodyDisp = mulMat3(Rwall, Rb);
    const chassisCenter = toDisplay([bx, by, bz + 0.014]);
    // Main anodized aluminum chassis block
    scene.addBox(chassisCenter, [0.1325, 0.18, 0.019], RbodyDisp, {
      rgb: [46, 42, 38],
      topRgb: [62, 56, 50],
      stroke: 'rgba(215, 176, 122, 0.34)',
      lineWidth: 0.85,
      specular: 0.35,
      shininess: 32,
    });
    // Inner avionics / battery bay raised deck
    const deckTop = toDisplay([bx, by, bz + 0.041]);
    scene.addBox(deckTop, [0.092, 0.125, 0.01], RbodyDisp, {
      rgb: [32, 30, 28],
      topRgb: [44, 41, 38],
      stroke: 'rgba(226, 169, 91, 0.45)',
      lineWidth: 0.75,
      specular: 0.4,
    });

    // Amber forward nose chevron (+Y direction on top plate)
    const bodyPt = (lx, ly, lz) =>
      toDisplay(v3Add(mulMat3Vec3(Rb, [lx, ly, lz]), [bx, by, bz]));
    const arrowZ = 0.0535;
    scene.addPoly(
      [
        bodyPt(0, 0.155, arrowZ),
        bodyPt(0.048, 0.082, arrowZ),
        bodyPt(0.018, 0.095, arrowZ),
        bodyPt(0.018, 0.032, arrowZ),
        bodyPt(-0.018, 0.032, arrowZ),
        bodyPt(-0.018, 0.095, arrowZ),
        bodyPt(-0.048, 0.082, arrowZ),
      ],
      {
        fill: '#e2a95b',
        stroke: '#fff2d8',
        lineWidth: 0.9,
        depthBias: -0.02,
      }
    );

    // --- 4 Articulated Legs: WHJ60 Silver Hubs + Carbon-Fiber Tubes + Ø80 mm Magnetic Foot Pads ---
    const hubStyle = {
      rgb: [192, 198, 206],
      stroke: 'rgba(255,255,255,0.22)',
      lineWidth: 0.55,
      specular: 0.52,
      shininess: 40,
      caps: true,
    };

    const drawHub = (center, axis, radius, halfLen) => {
      const a = v3Norm(axis);
      const p0 = v3Add(center, v3Scale(a, -halfLen));
      const p1 = v3Add(center, v3Scale(a, halfLen));
      scene.addCylinder(p0, p1, radius, 10, hubStyle);
    };

    const drawCarbonLink = (a, b, radius) => {
      // Shaded dark carbon outer tube
      scene.addSeg(a, b, {
        stroke: '#2a2724',
        worldWidth: radius * 2.1,
        minWidth: 3.5,
        maxWidth: 16,
      });
      // Subtle specular graphite highlight strip
      scene.addSeg(a, b, {
        stroke: 'rgba(205, 194, 178, 0.34)',
        worldWidth: radius * 0.65,
        minWidth: 1.2,
        maxWidth: 5,
        depthBias: -0.004,
      });
    };

    for (let i = 0; i < legStates.length; i++) {
      const leg = legStates[i];

      // Carbon-fiber structural links
      drawCarbonLink(leg.hip, leg.shoulder, 0.014);
      drawCarbonLink(leg.shoulder, leg.ankle, 0.0145);
      drawCarbonLink(leg.ankle, leg.ball, 0.0125);
      drawCarbonLink(leg.ball, leg.sole, 0.011);

      // Machined silver WHJ60 harmonic-drive joint hubs
      drawHub(leg.hip, leg.hipAxis, 0.032, 0.022);
      drawHub(leg.shoulder, leg.shAxis, 0.03, 0.026);
      drawHub(leg.ankle, leg.ankAxis, 0.027, 0.024);

      // Passive ball-joint / ankle gimbal coupler
      scene.addDot(leg.ball, 4.5, {
        worldRadius: 0.015,
        fill: '#b9c0c8',
        stroke: '#24201c',
        lineWidth: 1,
      });

      // Ø80 mm magnetic foot pad (radius = 0.04 m)
      const footRadius = 0.04;
      const padTop = v3Add(leg.sole, v3Scale(leg.soleNormal, 0.016));

      if (leg.support) {
        // Glowing emerald outer magnetic flux halo on steel surface
        scene.addDisc(
          v3Add(leg.sole, v3Scale(leg.soleNormal, 0.002)),
          leg.soleNormal,
          footRadius * 1.48,
          {
            fill: 'rgba(46, 166, 122, 0.22)',
            stroke: 'rgba(46, 166, 122, 0.72)',
            lineWidth: 1.4,
            segments: 20,
            depthBias: 0.03,
          }
        );
        // Solid magnetic housing cylinder
        scene.addCylinder(leg.sole, padTop, footRadius, 14, {
          rgb: [46, 166, 122],
          stroke: 'rgba(182, 245, 219, 0.45)',
          lineWidth: 0.65,
          specular: 0.4,
          caps: true,
        });
      } else {
        // Lifted / swinging foot: warm amber housing + drop shadow projection onto surface
        const shadowPos = toDisplay([leg.soleRaw[0], leg.soleRaw[1], 0.002]);
        scene.addSeg(leg.sole, shadowPos, {
          stroke: 'rgba(226, 169, 91, 0.5)',
          lineWidth: 1.15,
          dash: [3, 3],
        });
        scene.addDisc(shadowPos, rotDisplay([0, 0, 1]), footRadius * 0.92, {
          fill: 'rgba(226, 169, 91, 0.14)',
          stroke: 'rgba(226, 169, 91, 0.52)',
          lineWidth: 1.1,
          segments: 16,
          depthBias: 0.03,
        });
        scene.addCylinder(leg.sole, padTop, footRadius, 14, {
          rgb: [226, 169, 91],
          stroke: 'rgba(255, 236, 198, 0.55)',
          lineWidth: 0.7,
          specular: 0.45,
          caps: true,
        });
      }
    }

    // Painter's-algorithm sorted render
    scene.render('solid');

    // This is a rotated trajectory, not a measured wall trial.
    if (wallFactor > 0.5) {
      const ctx = scene.ctx;
      ctx.save();
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = 'rgba(226, 169, 91, 0.82)';
      ctx.fillText(t('rk60.wallStudy', '90° wall · kinematic view'), 14, 56);
      ctx.restore();
    }
  }

  function setText(el, value) {
    if (el && el.textContent !== value) el.textContent = value;
  }
  const fmtDeg = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}°`;

  function renderReadout(frame, wallFactor) {
    setText(phaseEl, `${t('rk60.phasePrefix', 'PHASE:')} ${frame.p}`);
    setText(timeEl, `${playTime.toFixed(2)}s`);
    const nGrounded = frame.s.filter((s) => s === 1).length;
    if (interlockEl) {
      if (nGrounded === 4) {
        setText(interlockEl, t('rk60.lockAll', '4/4 SUPPORTS'));
      } else if (nGrounded >= 3) {
        setText(interlockEl, t('rk60.lockSafe', '3/4 SUPPORTS'));
      } else {
        setText(interlockEl, `${t('rk60.lockWarn', 'INTERLOCK WARNING')} (${nGrounded}/4)`);
      }
      const state = nGrounded >= 3 ? 'safe' : 'warn';
      if (interlockEl.dataset.state !== state) interlockEl.dataset.state = state;
    }

    for (let i = 0; i < LEG_ORDER.length; i++) {
      const name = LEG_ORDER[i];
      const support = frame.s[i] === 1;
      const pill = magPills[name];
      if (pill) {
        pill.classList.toggle('mag-on', support);
        pill.classList.toggle('mag-off', !support);
      }
      const row = telCells[name];
      if (row) {
        if (row.dot) row.dot.style.background = support ? '#2ea67a' : '#e2a95b';
        setText(row.q0, fmtDeg(frame.q[i * 3]));
        setText(row.q1, fmtDeg(frame.q[i * 3 + 1]));
        setText(row.q2, fmtDeg(frame.q[i * 3 + 2]));
      }
    }
    if (chartVisible) jointChart?.render(playTime, frame, { wallFactor });
  }

  // Refresh dynamic HUD strings immediately on EN/ZH language toggle
  window.addEventListener('portfolio:langchange', () => {
    updatePlayBtnUI();
    syncWallBtn();
    if (telThLeg) telThLeg.textContent = t('rk60.thLeg', 'Leg');
    if (telThYaw) telThYaw.textContent = t('rk60.thYaw', 'Yaw');
    refreshReadout();
  });

  function cameraMoving() {
    // OrbitCamera uses shortest-path damping, so compare equivalent full turns.
    const delta = cam.tTheta - cam.theta;
    return Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) > 1e-4 ||
      Math.abs(cam.tPhi - cam.phi) > 1e-4 || Math.abs(cam.tDist - cam.dist) > 1e-4 ||
      cam.target.some((v, i) => Math.abs(v - cam.tTarget[i]) > 1e-5);
  }

  function tick(_ts, elapsedMs) {
    // The gate resets elapsed time on wake. Slow devices still follow the gait clock.
    const dt = elapsedMs / 1000;
    const mode = gait.modes[activeCmd];
    const advancing = isPlaying && !isScrubbing;
    if (advancing) {
      playTime = (playTime + dt * SPEEDS[speedIdx]) % mode.duration;
      if (scrubEl) scrubEl.value = String(((playTime / mode.duration) * 100).toFixed(1));
    }
    if (wallAngle !== wallTarget) {
      const wasWall = wallAngle > Math.PI / 4;
      wallAngle += (wallTarget - wallAngle) * (1 - Math.exp(-7.5 * dt));
      if (Math.abs(wallTarget - wallAngle) < 1e-4 || renderGate.isStatic()) wallAngle = wallTarget;
      if (wasWall !== (wallAngle > Math.PI / 4)) readoutDirty = true;
    }
    const wallFactor = wallAngle / (Math.PI / 2);
    const frame = sampleModeFrame(mode, playTime);
    if (!frame) return;
    if (stageVisible) renderPose(frame, dt, wallFactor);
    if (advancing || readoutDirty) {
      renderReadout(frame, wallFactor);
      readoutDirty = false;
    }
    if (advancing || wallAngle !== wallTarget || (stageVisible && cameraMoving())) {
      renderGate.schedule(tick);
    }
  }
  renderGate.start(tick);
}
